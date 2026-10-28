/**
 * The caller's address on an HTTP route, for rate limits. Requests come
 * through livoform.com's own proxies (src/lib/signedIp.ts), which put the
 * address Vercel saw in `x-livoform-ip` and sign it with LIVOFORM_PROXY_SECRET,
 * a value both deployments hold. An address that is not signed is not
 * trusted: those callers share one bucket.
 *
 * Until the secret is set on both sides the old headers are read as before,
 * so nothing breaks in the meantime.
 */

export const UNSIGNED = "unsigned";

async function hmac(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compares two strings in time that does not depend on where they differ. */
export function sameText(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export async function callerIp(req: Request): Promise<string> {
  const secret = process.env.LIVOFORM_PROXY_SECRET;
  const ip = (req.headers.get("x-livoform-ip") ?? "").trim().slice(0, 64);
  if (!secret) {
    return (ip || (req.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "-").slice(0, 64);
  }
  const sig = req.headers.get("x-livoform-ip-sig") ?? "";
  // Signed with the time, so a captured pair cannot be replayed for long.
  const [at, mac] = sig.split(".");
  const when = Number(at);
  if (!ip || !mac || !Number.isFinite(when) || Math.abs(Date.now() - when) > 5 * 60_000) return UNSIGNED;
  return sameText(mac, await hmac(secret, `${at}:${ip}`)) ? ip : UNSIGNED;
}

