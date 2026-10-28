/**
 * Whether a password is in a known data breach, from Have I Been Pwned's
 * range API. Only the first five characters of the password's SHA-1 leave
 * Livoform (k-anonymity), and the reply is padded so its size says nothing.
 * When the service can't be reached the password is allowed: a slow or
 * missing answer never stops anyone signing up.
 */
export async function breached(password: string): Promise<boolean> {
  try {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password)));
    const hex = Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const res = await fetch(`https://api.pwnedpasswords.com/range/${hex.slice(0, 5)}`, {
      headers: { "Add-Padding": "true" },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return false;
    const rest = hex.slice(5);
    return (await res.text()).split("\n").some((line) => {
      const [suffix, count] = line.trim().split(":");
      return suffix === rest && Number(count) > 0;
    });
  } catch {
    return false;
  }
}

export const BREACHED_MESSAGE = "That password has appeared in a data breach elsewhere, so it is easy to guess. Choose a different one.";
