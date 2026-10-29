import type { ReleaseType } from "@/lib/version";
import releases from "./releases.json";

/**
 * Every release of Livoform, newest first: the one record of its version.
 * `npm run release` (scripts/release.mjs) is the only thing that adds to it,
 * and copies the new version into package.json; ordinary commits never do.
 */

export type Release = {
  /** MAJOR.UPDATE.PATCH, as lib/version writes it. */
  version: string;
  /** The day it shipped, YYYY-MM-DD. */
  date: string;
  type: ReleaseType;
  /** One line per change; the full story is in content/changelog.ts. */
  changes: string[];
};

export const RELEASES = releases as Release[];

/** The version people see: Settings, the changelog, Sentry's release. */
export const APP_VERSION = RELEASES[0]!.version;

/**
 * The build behind it, kept apart from the version: the commit it was built
 * from (set in next.config.ts), or "dev" on a local build.
 */
export const APP_BUILD = process.env.LF_BUILD || "dev";

/** Sentry's name for this release, so errors group by version. */
export const SENTRY_RELEASE = `livoform@${APP_VERSION}`;
