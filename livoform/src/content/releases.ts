import type { Release } from "@/lib/release";
import releases from "./releases.json";

/**
 * Every release of Livoform, newest first: the one record of its version.
 * `npm run release` (scripts/release.mjs) is the only thing that adds to it,
 * and copies the new version into package.json; ordinary commits never do.
 */
const RELEASES = releases as Release[];

/** The version people see: Settings, the changelog, error pages, Sentry's release. */
export const APP_VERSION = RELEASES[0]!.version;

export function getCurrentVersion() {
  return APP_VERSION;
}

/** Every release, newest first. A copy: the record itself is never changed here. */
export function getReleaseHistory(): Release[] {
  return RELEASES.map((r) => ({ ...r }));
}

/**
 * The build behind it, kept apart from the version: the commit it was built
 * from (set in next.config.ts), or "dev" on a local build.
 */
export const APP_BUILD = process.env.LF_BUILD || "dev";

/** Sentry's name for this release, so errors group by version. */
export const SENTRY_RELEASE = `livoform@${APP_VERSION}`;
