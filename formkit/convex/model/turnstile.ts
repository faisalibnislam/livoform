/**
 * Cloudflare Turnstile's verdict on a token from the browser. Off (always
 * passes) on a deployment without TURNSTILE_SECRET_KEY, such as development.
 * If Cloudflare can't be reached the check passes too: an outage there must
 * not stop people signing in, and the per-account limits still hold.
 */
export async function humanChecked(token: unknown): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (typeof token !== "string" || !token) return false;
  let res: Response;
  try {
    res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token.slice(0, 2048) }).toString(),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return true;
  }
  if (!res.ok) return true;
  return ((await res.json().catch(() => ({}))) as { success?: boolean }).success === true;
}
