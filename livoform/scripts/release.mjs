#!/usr/bin/env node
/**
 * Cuts a release by hand: the only thing that changes Livoform's version.
 *
 *   npm run release -- patch  --change "Fixed the date picker on phones"
 *   npm run release -- update --change "Quizzes" --change "AI insights"
 *   npm run release -- major  --change "…" --date 2026-11-02 --dry-run
 *
 * Works out the next version from the newest release (src/lib/version), then
 * writes it to src/content/releases.json, package.json and package-lock.json.
 * Refuses a version that already exists or is lower than the newest, and
 * refuses to run when those files disagree. Commit the result yourself, with
 * the matching entries in src/content/changelog.ts.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { RELEASE_TYPES, compareVersions, isVersion, nextVersion } from "../src/lib/version.ts";

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const FILES = { releases: root("src/content/releases.json"), pkg: root("package.json"), lock: root("package-lock.json") };

function fail(message) {
  console.error(`release: ${message}`);
  process.exit(1);
}

function args(argv) {
  const out = { type: null, changes: [], date: null, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--change") out.changes.push(argv[++i] ?? "");
    else if (a === "--date") out.date = argv[++i] ?? "";
    else if (a === "--dry-run") out.dryRun = true;
    else if (!a.startsWith("-") && !out.type) out.type = a;
    else fail(`unknown argument "${a}"`);
  }
  return out;
}

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const write = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);

const opts = args(process.argv.slice(2));
if (!RELEASE_TYPES.includes(opts.type)) fail(`choose a release type: ${RELEASE_TYPES.join(", ")}`);
const changes = opts.changes.map((c) => c.trim()).filter(Boolean);
if (!changes.length) fail('say what changed: --change "…" (once per change)');

const releases = read(FILES.releases);
const pkg = read(FILES.pkg);
const lock = read(FILES.lock);
const current = releases[0]?.version;
if (!isVersion(current)) fail(`the newest release in releases.json has no valid version (${current})`);
if (pkg.version !== current || lock.version !== current || lock.packages?.[""]?.version !== current) {
  fail(`package.json (${pkg.version}) and package-lock.json must both say ${current}, the newest release`);
}

const version = nextVersion(current, opts.type);
if (releases.some((r) => r.version === version)) fail(`${version} has already been released`);
if (compareVersions(version, current) <= 0) fail(`${version} is not newer than ${current}`);

const date = opts.date ?? new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) fail(`"${date}" is not a YYYY-MM-DD date`);
if (date < releases[0].date) fail(`${date} is before the newest release (${releases[0].date})`);

const release = { version, date, type: opts.type, changes };
console.log(`${current} → ${version} (${opts.type}, ${date})`);
for (const c of changes) console.log(`  - ${c}`);
if (opts.dryRun) {
  console.log("Dry run: nothing written.");
  process.exit(0);
}

write(FILES.releases, [release, ...releases]);
write(FILES.pkg, { ...pkg, version });
write(FILES.lock, { ...lock, version, packages: { ...lock.packages, "": { ...lock.packages[""], version } } });
console.log(`Wrote ${version}. Add its entries to src/content/changelog.ts, then commit.`);
