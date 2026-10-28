/**
 * A `next` address to send someone on to after signing in: only ever a path
 * on this site. Anything a browser could read as another origin is refused,
 * including "//evil.com", "/\\evil.com", control characters and schemes.
 */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || next.length > 2000) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  // Browsers drop tabs and newlines and treat backslashes as slashes in URLs.
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return null;
  try {
    const url = new URL(next, "https://livoform.invalid");
    if (url.origin !== "https://livoform.invalid") return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}
