/**
 * Livoform's public version: MAJOR.UPDATE.PATCH, such as 1.0.00, 1.10.100
 * or 10.250.1500.
 *
 * - No part has a ceiling, and nothing rolls over into the next part.
 * - PATCH is written with at least two digits (00 to 09), and in full from 10
 *   on. No other leading zeros: 1.0.1, 1.0.001 and 1.01.00 are not versions.
 * - A big update (UPDATE + 1) and a small update (PATCH + 1) change only that
 *   part. A major release (MAJOR + 1, then .0.00) needs an authorization that
 *   names the exact version it makes; see authorizeMajorRelease.
 *
 * Parts are bigints, so no size overflows, and versions compare by number,
 * never as strings. Pure and deterministic: no clock, no I/O, no guessing.
 * scripts/release.mjs runs this file directly (Node strips the types), so
 * keep its syntax erasable.
 */

export type Version = { major: bigint; update: bigint; patch: bigint };
export type ReleaseType = "major" | "update" | "patch";
type Part = bigint | number;

export const RELEASE_TYPES: readonly ReleaseType[] = ["major", "update", "patch"];

/** How each release type is named to people. */
export const RELEASE_LABELS: Record<ReleaseType, string> = {
  major: "Major release",
  update: "Big update",
  patch: "Small update",
};

/** The one written form: no leading zeros, PATCH at least two digits. */
const CANONICAL = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0\d|[1-9]\d+)$/;
/** Also accepted by normalizeVersion: a one-digit PATCH, as in 1.0.9. */
const LOOSE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0\d|\d|[1-9]\d+)$/;

function toPart(n: Part, name: string): bigint {
  if (typeof n === "bigint") {
    if (n < BigInt(0)) throw new Error(`${name} cannot be negative (${n})`);
    return n;
  }
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0) {
    throw new Error(`${name} must be a whole number of 0 or more (${String(n)})`);
  }
  // A larger number may already have lost digits; pass a bigint instead.
  if (!Number.isSafeInteger(n)) throw new Error(`${name} is too large to be exact as a number; pass a bigint`);
  return BigInt(n);
}

/** Writes a version from its parts: formatVersion(1, 0, 9) is "1.0.09". */
export function formatVersion(major: Part, update: Part, patch: Part): string {
  const p = toPart(patch, "PATCH").toString();
  return `${toPart(major, "MAJOR")}.${toPart(update, "UPDATE")}.${p.length < 2 ? `0${p}` : p}`;
}

function format(v: Version) {
  return formatVersion(v.major, v.update, v.patch);
}

/** True only for a version in its one written form. */
export function validateVersion(raw: unknown): raw is string {
  return typeof raw === "string" && CANONICAL.test(raw);
}

/** The parts of a well-formed version, or null. */
export function parseVersion(raw: string): Version | null {
  const m = typeof raw === "string" ? CANONICAL.exec(raw) : null;
  return m ? { major: BigInt(m[1]!), update: BigInt(m[2]!), patch: BigInt(m[3]!) } : null;
}

/** Like parseVersion, but throws on anything else. */
export function toVersion(raw: string): Version {
  const v = parseVersion(raw);
  if (!v) {
    throw new Error(`"${String(raw)}" is not a version: expected MAJOR.UPDATE.PATCH such as 1.0.00 or 1.10.100`);
  }
  return v;
}

/** Puts a version written with a one-digit PATCH (1.0.9) in its written form (1.0.09). */
export function normalizeVersion(raw: string): string {
  const m = typeof raw === "string" ? LOOSE.exec(raw) : null;
  if (!m) throw new Error(`"${String(raw)}" is not a version`);
  return formatVersion(BigInt(m[1]!), BigInt(m[2]!), BigInt(m[3]!));
}

/** -1 when a is older than b, 1 when newer, 0 when the same. By number, part by part. */
export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  const x = toVersion(a);
  const y = toVersion(b);
  for (const k of ["major", "update", "patch"] as const) {
    if (x[k] !== y[k]) return x[k] < y[k] ? -1 : 1;
  }
  return 0;
}

/** A big update: UPDATE + 1, MAJOR and PATCH kept. 1.9.99 → 1.10.99. */
export function incrementUpdate(version: string): string {
  const v = toVersion(version);
  return format({ ...v, update: v.update + BigInt(1) });
}

/** A small update: PATCH + 1, MAJOR and UPDATE kept. 1.0.99 → 1.0.100. */
export function incrementPatch(version: string): string {
  const v = toVersion(version);
  return format({ ...v, patch: v.patch + BigInt(1) });
}

declare const authorized: unique symbol;
/** Proof that a person asked for this one major release. Only authorizeMajorRelease makes one. */
export type MajorReleaseAuthorization = { readonly from: string; readonly to: string; readonly [authorized]: true };

function majorAfter(version: string) {
  return formatVersion(toVersion(version).major + BigInt(1), 0, 0);
}

/**
 * Authorizes one major release. The person asking must name the version it
 * makes (`confirmed`), so a major release can't happen by accident or by
 * inference: anything but the exact next major is refused.
 */
export function authorizeMajorRelease(current: string, confirmed: string): MajorReleaseAuthorization {
  const to = majorAfter(current);
  if (confirmed !== to) {
    throw new Error(`A major release from ${current} makes ${to}; confirm it by naming ${to} exactly`);
  }
  return Object.freeze({ from: current, to }) as MajorReleaseAuthorization;
}

/** A major release: MAJOR + 1, then .0.00. Needs authorizeMajorRelease for this exact version. */
export function incrementMajor(version: string, authorization: MajorReleaseAuthorization): string {
  if (!authorization || !Object.isFrozen(authorization) || authorization.from !== version) {
    throw new Error(`A major release from ${version} has not been authorized`);
  }
  const to = majorAfter(version);
  if (authorization.to !== to) throw new Error(`The authorization is for ${authorization.to}, not ${to}`);
  return to;
}
