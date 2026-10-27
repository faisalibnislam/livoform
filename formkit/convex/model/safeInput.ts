/**
 * Small checks on what form owners type, made on the server so every way in
 * (the editor, the API, an AI assistant) gets them.
 */

/** A web address a respondent may be sent to: http or https only, never javascript: or data:. */
export function webUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString().slice(0, 2000) : undefined;
  } catch {
    return undefined;
  }
}

/** The thank-you settings with their links checked. */
export function cleanThanks<T>(thanks: T): T {
  if (!thanks || typeof thanks !== "object") return thanks;
  const t = { ...(thanks as Record<string, unknown>) };
  for (const key of ["buttonUrl", "redirect"]) if (key in t) t[key] = webUrl(t[key]);
  return t as T;
}

/**
 * A pattern that can take exponential time on a crafted answer: a quantified
 * group that itself contains a quantifier ("(a+)+", "(\w*)*", "(.+)+$"), or a
 * back-reference. Refused when saved; skipped if one was saved before.
 */
export function riskyPattern(pattern: string) {
  const nested = /\((?:[^()\\]|\\.)*(?:[+*]|\{\d+,\d*\})(?:[^()\\]|\\.)*\)\s*(?:[+*]|\{\d+,\d*\})/.test(pattern);
  const backref = /\\[1-9]/.test(pattern);
  return nested || backref;
}

/** The keys a form's security settings may have (model/security.ts), apart from the password, set on its own. */
export const SECURITY_KEYS = ["multiple", "editAfter", "spam", "rateLimit", "requireEmail"] as const;
