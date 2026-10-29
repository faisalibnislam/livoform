import { expect, test } from "vitest";
import { compareVersions, incrementPatch, incrementUpdate, RELEASE_TYPES, validateVersion } from "@/lib/version";
import { tagFor } from "@/lib/release";
import pkg from "../../package.json";
import lock from "../../package-lock.json";
import { CHANGELOG } from "./changelog";
import { APP_VERSION, getCurrentVersion, getReleaseHistory } from "./releases";

const history = getReleaseHistory();

test("starts at 1.0.00 and every release is well formed", () => {
  expect(history.at(-1)!.version).toBe("1.0.00");
  for (const r of history) {
    expect(validateVersion(r.version), r.version).toBe(true);
    expect(RELEASE_TYPES, r.version).toContain(r.type);
    expect(new Date(r.releasedAt).toISOString(), r.version).toBe(r.releasedAt);
    expect(r.summary.trim(), r.version).not.toBe("");
    expect([...r.added, ...r.improved, ...r.fixed, ...r.breaking].length, r.version).toBeGreaterThan(0);
    expect(r.tag).toBe(tagFor(r.version));
  }
});

test("each release follows from the one before by its own type, never skipping or going back", () => {
  const oldestFirst = [...history].reverse();
  for (let i = 1; i < oldestFirst.length; i++) {
    const [prev, r] = [oldestFirst[i - 1]!, oldestFirst[i]!];
    const expected =
      r.type === "patch" ? incrementPatch(prev.version) : r.type === "update" ? incrementUpdate(prev.version) : null;
    if (expected) expect(r.version, r.version).toBe(expected);
    else expect(r.version, r.version).toBe(`${BigInt(prev.version.split(".")[0]!) + BigInt(1)}.0.00`);
    expect(compareVersions(r.version, prev.version)).toBe(1);
    expect(r.releasedAt >= prev.releasedAt, r.version).toBe(true);
  }
  expect(new Set(history.map((r) => r.version)).size).toBe(history.length);
});

test("one version everywhere: the record, package.json and its lockfile", () => {
  expect(getCurrentVersion()).toBe(history[0]!.version);
  expect(APP_VERSION).toBe(history[0]!.version);
  expect(pkg.version).toBe(APP_VERSION);
  expect(lock.version).toBe(APP_VERSION);
  expect(lock.packages[""].version).toBe(APP_VERSION);
});

test("the history handed out is a copy", () => {
  getReleaseHistory()[0]!.version = "9.9.99";
  expect(getCurrentVersion()).toBe(history[0]!.version);
  expect(getReleaseHistory()[0]!.version).toBe(history[0]!.version);
});

test("changelog entries name a real release on their own day; earlier ones keep their history", () => {
  const byVersion = new Map(history.map((r) => [r.version, r]));
  for (const e of CHANGELOG.filter((e) => e.version)) {
    const r = byVersion.get(e.version!);
    expect(r, `${e.title}: ${e.version}`).toBeDefined();
    expect(e.date, e.title).toBe(r!.releasedAt.slice(0, 10));
  }
  // Everything from before version numbers is still there.
  expect(CHANGELOG.filter((e) => !e.version).length).toBeGreaterThanOrEqual(25);
  expect(CHANGELOG.at(-1)!.title).toBe("Livoform opens");
});

test("only `npm run release` changes the version: nothing runs it on install, build or commit", () => {
  const scripts = pkg.scripts as Record<string, string>;
  for (const [name, cmd] of Object.entries(scripts)) {
    if (name !== "release") expect(cmd, name).not.toMatch(/release\.mjs/);
  }
  for (const hook of ["preinstall", "postinstall", "prepare", "prebuild", "postbuild", "preversion", "version", "postversion"]) {
    expect(scripts[hook], hook).toBeUndefined();
  }
});
