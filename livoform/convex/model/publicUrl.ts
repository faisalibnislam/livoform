/**
 * Addresses Livoform fetches on someone's behalf (webhooks, an app's sign-in
 * document, a browser's push endpoint) must be public: never this machine,
 * a private network, or a cloud's metadata address. The address is checked
 * when it is saved (publicHttps) and again, after a DNS lookup, just before
 * each request (resolvesPublic), since a name can be pointed anywhere later.
 */

function v4(ip: string): number[] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const n = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : NaN));
  return n.every((x) => x >= 0 && x <= 255) ? n : null;
}

function privateV4([a, b, c]: number[]) {
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b! >= 64 && b! <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local, cloud metadata
    (a === 172 && b! >= 16 && b! <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a! >= 224 // multicast and reserved
  );
}

/** Expands an IPv6 address to its eight 16-bit groups, or null. */
function v6(ip: string): number[] | null {
  let s = ip.toLowerCase().replace(/^\[|\]$/g, "").split("%")[0]!;
  // A dotted IPv4 tail (::ffff:1.2.3.4) becomes two groups.
  const tail = /(\d+\.\d+\.\d+\.\d+)$/.exec(s);
  if (tail) {
    const q = v4(tail[1]!);
    if (!q) return null;
    s = s.slice(0, -tail[1]!.length) + `${((q[0]! << 8) | q[1]!).toString(16)}:${((q[2]! << 8) | q[3]!).toString(16)}`;
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = halves.length === 2 ? 8 - head.length - rest.length : 0;
  const groups = [...head, ...Array(Math.max(0, fill)).fill("0"), ...rest];
  if (groups.length !== 8 || !groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.map((g) => parseInt(g, 16));
}

/** True for any address that is not on the public internet. Unparseable counts as private. */
export function privateAddress(ip: string): boolean {
  const four = v4(ip);
  if (four) return privateV4(four);
  const g = v6(ip);
  if (!g) return true;
  const embedded = [g[6]! >> 8, g[6]! & 255, g[7]! >> 8, g[7]! & 255];
  if (g.slice(0, 5).every((x) => x === 0) && (g[5] === 0xffff || g[5] === 0)) {
    // ::ffff:a.b.c.d (mapped), ::a.b.c.d (compatible), ::1 and ::
    return g[5] === 0 && g[6] === 0 ? true : privateV4(embedded);
  }
  if (g[0] === 0x64 && g[1] === 0xff9b) return privateV4(embedded); // NAT64
  if (g[0] === 0x2002) return privateV4([g[1]! >> 8, g[1]! & 255, g[2]! >> 8, g[2]! & 255]); // 6to4 wraps an IPv4 address
  return (
    (g[0] === 0x2001 && g[1] === 0) || // Teredo tunnels to an IPv4 address it hides

    (g[0]! & 0xfe00) === 0xfc00 || // unique local
    (g[0]! & 0xffc0) === 0xfe80 || // link-local
    (g[0]! & 0xff00) === 0xff00 || // multicast
    (g[0] === 0x2001 && g[1] === 0x0db8) // documentation
  );
}

const isLiteral = (host: string) => !!v4(host) || host.startsWith("[");

/** Only public https addresses: no local or private network targets. Normalised, or null. */
export function publicHttps(raw: string) {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password) return null;
  // The URL parser has already turned 2130706433, 0x7f.1 and the like into dotted form.
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal") || h.endsWith(".local") || (!h.includes(".") && !h.startsWith("["))) {
    return null;
  }
  if (isLiteral(h) && privateAddress(h)) return null;
  return u.toString();
}

type DnsAnswer = { Answer?: { type: number; data: string }[] };

async function dohLookup(host: string, type: "A" | "AAAA"): Promise<string[]> {
  const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`, {
    headers: { Accept: "application/dns-json" },
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error("lookup");
  const out = (await res.json()) as DnsAnswer;
  // Type 1 is A, 28 is AAAA; CNAMEs along the way are skipped.
  return (out.Answer ?? []).filter((a) => a.type === (type === "A" ? 1 : 28)).map((a) => a.data);
}

/** How names are looked up: DNS over HTTPS. Tests put a stand-in here (vitest.setup.ts). */
export const resolver = { lookup: dohLookup };

/**
 * Whether a URL is safe to fetch right now: public https, and every address
 * its name points to is public. False when the name does not resolve, or the
 * lookup fails (the delivery is then retried like any other failure).
 */
export async function resolvesPublic(url: string): Promise<boolean> {
  const clean = publicHttps(url);
  if (!clean) return false;
  const host = new URL(clean).hostname;
  if (isLiteral(host)) return true;
  try {
    const [a, aaaa] = await Promise.all([resolver.lookup(host, "A"), resolver.lookup(host, "AAAA")]);
    const all = [...a, ...aaaa];
    return all.length > 0 && !all.some(privateAddress);
  } catch {
    return false;
  }
}

/** Said in a delivery log when resolvesPublic refuses an address. */
export const NOT_PUBLIC = "Not sent: that address does not point to the public internet.";
