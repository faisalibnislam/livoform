import {
  RELEASE_TYPES,
  authorizeMajorRelease,
  compareVersions,
  incrementMajor,
  incrementPatch,
  incrementUpdate,
  validateVersion,
  type ReleaseType,
} from "./version.ts";

/**
 * Cutting a release, as pure steps scripts/release.mjs puts together: read
 * the request, work out the release, and write its files all or nothing.
 * Nothing here runs on its own; only `npm run release` calls it.
 */

export type Release = {
  /** MAJOR.UPDATE.PATCH, as lib/version writes it. */
  version: string;
  /** When it was released, ISO 8601 in UTC. */
  releasedAt: string;
  type: ReleaseType;
  summary: string;
  added: string[];
  improved: string[];
  fixed: string[];
  breaking: string[];
  /** The commit released, when there is one. */
  commit: string | null;
  /** Its git tag: v + the version. */
  tag: string;
};

export type ReleaseNotes = Pick<Release, "summary" | "added" | "improved" | "fixed" | "breaking">;

export type ReleaseRequest = {
  type: ReleaseType;
  /** A major release only: the exact version it makes, typed by the person asking for it. */
  confirmMajor: string | null;
  notes: ReleaseNotes;
  /** YYYY-MM-DD or a full ISO time; defaults to now. */
  at: string | null;
  dryRun: boolean;
  /** Commit the release files and tag it, locally. Nothing is pushed. */
  commit: boolean;
};

const TYPE_ALIASES: Record<string, ReleaseType> = {
  major: "major",
  update: "update",
  big: "update",
  patch: "patch",
  small: "patch",
};

export const tagFor = (version: string) => `v${version}`;

/** Reads `npm run release -- <type> …`. The type is always the person's own choice. */
export function parseReleaseArgs(argv: string[]): ReleaseRequest {
  let type: ReleaseType | null = null;
  const req: ReleaseRequest = {
    type: "patch",
    confirmMajor: null,
    notes: { summary: "", added: [], improved: [], fixed: [], breaking: [] },
    at: null,
    dryRun: false,
    commit: false,
  };
  const value = (i: number, flag: string) => {
    const v = argv[i];
    if (v === undefined || v.startsWith("--")) throw new Error(`${flag} needs a value`);
    return v;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--summary") req.notes.summary = value(++i, a);
    else if (a === "--added" || a === "--improved" || a === "--fixed" || a === "--breaking") {
      req.notes[a.slice(2) as "added" | "improved" | "fixed" | "breaking"].push(value(++i, a));
    } else if (a === "--confirm-major") req.confirmMajor = value(++i, a);
    else if (a === "--date") req.at = value(++i, a);
    else if (a === "--dry-run") req.dryRun = true;
    else if (a === "--commit") req.commit = true;
    else if (!a.startsWith("-") && type === null && a in TYPE_ALIASES) type = TYPE_ALIASES[a]!;
    else throw new Error(`Unknown argument "${a}"`);
  }
  if (type === null) throw new Error("Say which release this is: major, update (big) or patch (small)");
  return { ...req, type };
}

function toInstant(at: string) {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(at) ? `${at}T00:00:00.000Z` : at;
  const t = Date.parse(iso);
  if (!/^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2}))?$/.test(at) || Number.isNaN(t)) {
    throw new Error(`"${at}" is not a date (YYYY-MM-DD) or ISO time`);
  }
  return new Date(t).toISOString();
}

export type ReleaseState = {
  /** releases.json, newest first. */
  history: Release[];
  /** Every other place the version is written (package.json, its lockfile), by name. */
  written: Record<string, string | undefined>;
  /** Git tags that already exist. */
  tags: string[];
  /** The commit being released, if known. */
  commit: string | null;
  /** The current time, ISO. */
  now: string;
};

/** Works out the next release, or says why it can't be made. Changes nothing. */
export function planRelease(state: ReleaseState, req: ReleaseRequest): Release {
  const latest = state.history[0];
  if (!latest || !validateVersion(latest.version)) throw new Error("releases.json has no valid newest release");
  const current = latest.version;
  for (const [where, v] of Object.entries(state.written)) {
    if (v !== current) throw new Error(`${where} says ${String(v)}, but the newest release is ${current}; fix that first`);
  }
  if (!RELEASE_TYPES.includes(req.type)) throw new Error(`Unknown release type "${String(req.type)}"`);

  let version: string;
  if (req.type === "major") {
    if (!req.confirmMajor) {
      throw new Error("A major release needs explicit authorization: add --confirm-major with the version it makes");
    }
    version = incrementMajor(current, authorizeMajorRelease(current, req.confirmMajor));
  } else {
    if (req.confirmMajor) throw new Error("--confirm-major is only for a major release");
    version = req.type === "update" ? incrementUpdate(current) : incrementPatch(current);
  }

  if (state.history.some((r) => r.version === version)) throw new Error(`${version} has already been released`);
  if (state.history.some((r) => compareVersions(r.version, version) >= 0)) {
    throw new Error(`${version} is not newer than every release so far`);
  }
  const tag = tagFor(version);
  if (state.tags.includes(tag) || state.history.some((r) => r.tag === tag)) throw new Error(`The tag ${tag} already exists`);

  const releasedAt = toInstant(req.at ?? state.now);
  if (releasedAt < latest.releasedAt) throw new Error(`${releasedAt} is before the newest release (${latest.releasedAt})`);

  const clean = (xs: string[]) => xs.map((x) => x.trim()).filter(Boolean);
  const notes = {
    summary: req.notes.summary.trim(),
    added: clean(req.notes.added),
    improved: clean(req.notes.improved),
    fixed: clean(req.notes.fixed),
    breaking: clean(req.notes.breaking),
  };
  if (!notes.summary) throw new Error('Describe the release: --summary "…"');
  if (!notes.added.length && !notes.improved.length && !notes.fixed.length && !notes.breaking.length) {
    throw new Error("List at least one change: --added, --improved, --fixed or --breaking");
  }

  return { version, releasedAt, type: req.type, ...notes, commit: state.commit, tag };
}

/** The file operations writeAll needs, so it can be tested without a disk. */
export type FileIO = {
  read(path: string): string;
  write(path: string, text: string): void;
  rename(from: string, to: string): void;
  remove(path: string): void;
};

/**
 * Writes every file or none: each new text goes to a temporary file first,
 * and they replace the originals only once all are written. If replacing
 * fails partway, the files already replaced get their old text back.
 */
export function writeAll(files: { path: string; text: string }[], io: FileIO) {
  const originals = files.map((f) => io.read(f.path));
  const temp = (p: string) => `${p}.release-tmp`;
  const cleanup = () => {
    for (const f of files) {
      try {
        io.remove(temp(f.path));
      } catch {
        // Already gone.
      }
    }
  };
  try {
    for (const f of files) io.write(temp(f.path), f.text);
  } catch (e) {
    cleanup();
    throw e;
  }
  let done = 0;
  try {
    for (const f of files) {
      io.rename(temp(f.path), f.path);
      done++;
    }
  } catch (e) {
    for (let i = 0; i < done; i++) io.write(files[i]!.path, originals[i]!);
    cleanup();
    throw e;
  }
}
