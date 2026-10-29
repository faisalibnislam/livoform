/**
 * Livoform's public version: MAJOR.UPDATE.PATCH, always written `#.#.##`
 * (1.0.00, 1.4.07, 2.0.00). UPDATE is one digit, PATCH exactly two.
 *
 * - major: the next major, starting again at .0.00
 * - update: the next update, PATCH back to 00; after 9 comes the next major
 * - patch: the next patch; after 99 comes the next update (and so on)
 *
 * Pure and deterministic: no clock, no I/O. scripts/release.mjs runs these
 * same functions (Node strips the types), so keep the syntax erasable.
 */

export type Version = { major: number; update: number; patch: number };
export type ReleaseType = "major" | "update" | "patch";

export const RELEASE_TYPES: readonly ReleaseType[] = ["major", "update", "patch"];

const PATTERN = /^(0|[1-9]\d*)\.(\d)\.(\d{2})$/;
const MAX_UPDATE = 9;
const MAX_PATCH = 99;

function isPart(n: number, max: number) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

/** True for a well-formed version, such as 1.0.00; false for 1.0.1, 1.0.001 or 1.10.00. */
export function isVersion(raw: unknown): raw is string {
  return typeof raw === "string" && PATTERN.test(raw);
}

/** Reads `#.#.##`; null for anything else. */
export function parseVersion(raw: string): Version | null {
  const m = PATTERN.exec(raw);
  if (!m) return null;
  const v = { major: Number(m[1]), update: Number(m[2]), patch: Number(m[3]) };
  return isPart(v.major, Number.MAX_SAFE_INTEGER) ? v : null;
}

/** Like parseVersion, but throws on a malformed version. */
export function toVersion(raw: string): Version {
  const v = parseVersion(raw);
  if (!v) throw new Error(`"${raw}" is not a version: expected MAJOR.UPDATE.PATCH such as 1.0.00`);
  return v;
}

/** Writes a version as `#.#.##`; throws when a part is out of range. */
export function formatVersion(v: Version): string {
  if (!isPart(v.major, Number.MAX_SAFE_INTEGER) || !isPart(v.update, MAX_UPDATE) || !isPart(v.patch, MAX_PATCH)) {
    throw new Error(`Version out of range: ${v.major}.${v.update}.${v.patch}`);
  }
  return `${v.major}.${v.update}.${String(v.patch).padStart(2, "0")}`;
}

/** The version after `current` for a release of the given type, rolling over as above. */
export function nextVersion(current: string, type: ReleaseType): string {
  const { major, update, patch } = toVersion(current);
  if (type === "major") return formatVersion({ major: major + 1, update: 0, patch: 0 });
  if (type === "update") {
    return update < MAX_UPDATE
      ? formatVersion({ major, update: update + 1, patch: 0 })
      : formatVersion({ major: major + 1, update: 0, patch: 0 });
  }
  if (type === "patch") {
    return patch < MAX_PATCH ? formatVersion({ major, update, patch: patch + 1 }) : nextVersion(current, "update");
  }
  throw new Error(`Unknown release type "${String(type)}": expected major, update or patch`);
}

/** Negative when a is older than b, positive when newer, 0 when the same. */
export function compareVersions(a: string, b: string): number {
  const x = toVersion(a);
  const y = toVersion(b);
  return x.major - y.major || x.update - y.update || x.patch - y.patch;
}
