#!/usr/bin/env node
/**
 * Cuts a release by hand: the only thing that changes Livoform's version.
 *
 *   npm run release -- small --summary "Phone fixes" --fixed "The date picker on phones"
 *   npm run release -- big --summary "Quizzes" --added "Quizzes and exams" --improved "Logic"
 *   npm run release -- major --confirm-major 2.0.00 --summary "…" --breaking "…"
 *
 * Types: major, update (or big), patch (or small). A major release must name
 * the version it makes with --confirm-major. Changes are listed with --added,
 * --improved, --fixed and --breaking, each as often as needed. --date sets
 * when it was released (now by default), --dry-run writes nothing, and
 * --commit commits the release files and tags them v<version>, locally only.
 * Nothing is ever pushed, published or deployed from here.
 *
 * The rules are src/lib/version.ts and src/lib/release.ts; this file only
 * reads and writes. Every check runs before anything is written, and the
 * files are replaced all together or not at all.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { RELEASE_LABELS } from "../src/lib/version.ts";
import { parseReleaseArgs, planRelease, writeAll } from "../src/lib/release.ts";

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const FILES = { releases: at("src/content/releases.json"), pkg: at("package.json"), lock: at("package-lock.json") };
const json = (data) => `${JSON.stringify(data, null, 2)}\n`;
const git = (...args) => execFileSync("git", args, { cwd: at("."), encoding: "utf8" }).trim();

try {
  const req = parseReleaseArgs(process.argv.slice(2));
  const history = JSON.parse(readFileSync(FILES.releases, "utf8"));
  const pkg = JSON.parse(readFileSync(FILES.pkg, "utf8"));
  const lock = JSON.parse(readFileSync(FILES.lock, "utf8"));

  if (req.commit && git("status", "--porcelain", "--", FILES.releases, FILES.pkg, FILES.lock)) {
    throw new Error("releases.json, package.json or package-lock.json has uncommitted changes; commit or undo them first");
  }

  const release = planRelease(
    {
      history,
      written: {
        "package.json": pkg.version,
        "package-lock.json": lock.version,
        "package-lock.json (root package)": lock.packages?.[""]?.version,
      },
      tags: git("tag", "--list").split("\n").filter(Boolean),
      commit: git("rev-parse", "HEAD"),
      now: new Date().toISOString(),
    },
    req,
  );

  console.log(`${history[0].version} → ${release.version}: ${RELEASE_LABELS[release.type]}, ${release.releasedAt}`);
  console.log(`  ${release.summary}`);
  for (const k of ["added", "improved", "fixed", "breaking"]) {
    for (const line of release[k]) console.log(`  ${k}: ${line}`);
  }
  if (req.dryRun) {
    console.log("Dry run: nothing written.");
    process.exit(0);
  }

  const { version } = release;
  writeAll(
    [
      { path: FILES.releases, text: json([release, ...history]) },
      { path: FILES.pkg, text: json({ ...pkg, version }) },
      { path: FILES.lock, text: json({ ...lock, version, packages: { ...lock.packages, "": { ...lock.packages[""], version } } }) },
    ],
    {
      read: (p) => readFileSync(p, "utf8"),
      write: (p, text) => writeFileSync(p, text),
      rename: (from, to) => renameSync(from, to),
      remove: (p) => rmSync(p, { force: true }),
    },
  );
  console.log(`Wrote ${version}.`);

  if (req.commit) {
    git("commit", "-m", `Release ${version}`, "--", FILES.releases, FILES.pkg, FILES.lock);
    git("tag", "-a", release.tag, "-m", `Livoform ${version}: ${release.summary}`);
    console.log(`Committed and tagged ${release.tag} locally. Push it when the release is approved:`);
    console.log(`  git push origin HEAD ${release.tag}`);
  } else {
    console.log(`Add any public entries to src/content/changelog.ts, commit, then tag that commit ${release.tag}.`);
  }
} catch (e) {
  console.error(`release: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}
