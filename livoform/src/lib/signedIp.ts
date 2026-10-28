/**
 * The caller's address for a request passed on to Convex, signed so Convex
 * can trust it (convex/model/callerIp.ts). Vercel sets x-real-ip and
 * x-forwarded-for itself, so the address here is the one it saw.
 */
export async function signedIpHeaders(request: Request): Promise<Record<string, string>> {
  const ip = (request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim().slice(0, 64);
  if (!ip) return {};
  const secret = process.env.LIVOFORM_PROXY_SECRET;
  if (!secret) return { "x-livoform-ip": ip };
  const at = String(Date.now());
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${at}:${ip}`)));
  return { "x-livoform-ip": ip, "x-livoform-ip-sig": `${at}.${Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("")}` };
}
