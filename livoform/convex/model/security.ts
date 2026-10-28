/**
 * Who may answer a form, and how often. Stored on `forms.security`; the
 * settings screen writes it and `publicForm` enforces it.
 */
export type Security = {
  /** One person may answer more than once. */
  multiple: boolean;
  /** A respondent gets a link to change what they sent. */
  editAfter: boolean;
  /** Respondents need a password to open the form. */
  password: boolean;
  passwordHash?: string;
  passwordSalt?: string;
  /** A quiet check on every submit; only suspicious ones are asked to prove it. */
  spam: boolean;
  /** One submission a minute from any one device. */
  rateLimit: boolean;
  /** No anonymous responses: an email answer is needed to submit. */
  requireEmail: boolean;
};

export const SECURITY_DEFAULTS: Security = {
  multiple: true,
  editAfter: false,
  password: false,
  spam: true,
  rateLimit: true,
  requireEmail: false,
};

export function securityOf(stored: unknown): Security {
  return { ...SECURITY_DEFAULTS, ...((stored ?? {}) as Partial<Security>) };
}

/**
 * Form passwords are stored as PBKDF2-SHA256, PBKDF2_ROUNDS rounds, salted:
 * "pbkdf2$<rounds>$<hex>". Hashing and checking run in actions
 * (forms.setPassword, publicForm.unlock), where 600,000 rounds (OWASP's
 * figure) don't press on a mutation's time limit. A hash made with fewer
 * rounds still opens the form, and is made again at full strength on the
 * next right guess. Hashes from before PBKDF2 (one round of SHA-256) open
 * nothing; the owner sets the password again.
 */
export const PBKDF2_ROUNDS = 600_000;
const PREFIX = "pbkdf2$";

/** A password stored the old, fast way: it opens nothing until the owner sets it again. */
export function legacyPassword(stored: unknown) {
  const s = securityOf(stored);
  return s.password && !!s.passwordHash && !s.passwordHash.startsWith(PREFIX);
}

/** What the owner's screen may see: never the hash or its salt. */
export function publicSecurity(stored: unknown) {
  const { passwordHash, passwordSalt, ...rest } = securityOf(stored);
  const reset = legacyPassword(stored);
  return { ...rest, passwordSet: !!passwordHash && !!passwordSalt && !reset, passwordReset: reset };
}

function hex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function newSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return hex(bytes.buffer);
}

async function pbkdf2(password: string, salt: string, rounds: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: rounds }, key, 256);
  return hex(bits);
}

export async function hashPassword(password: string, salt: string) {
  return `${PREFIX}${PBKDF2_ROUNDS}$${await pbkdf2(password, salt, PBKDF2_ROUNDS)}`;
}

/** Compares two strings in time that does not depend on where they differ. */
function same(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/** Whether a stored hash was made with fewer rounds than today's, so it is made again on the next right guess. */
export function weakHash(stored: unknown) {
  const s = securityOf(stored);
  if (!s.passwordHash?.startsWith(PREFIX)) return false;
  return Number(s.passwordHash.split("$")[1]) < PBKDF2_ROUNDS;
}

/** Whether the form needs no password, or `attempt` is it. Old-style hashes never match. */
export async function passwordMatches(stored: unknown, attempt: string | undefined) {
  const s = securityOf(stored);
  if (!s.password || !s.passwordHash || !s.passwordSalt) return true;
  if (!attempt || legacyPassword(stored)) return false;
  const [, rounds, want] = s.passwordHash.split("$");
  return same(await pbkdf2(attempt, s.passwordSalt, Number(rounds)), want ?? "");
}
