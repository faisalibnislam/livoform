import { expect, test } from "vitest";
import { compareVersions, isVersion, nextVersion, RELEASE_TYPES } from "@/lib/version";
import pkg from "../../package.json";
import lock from "../../package-lock.json";
import { CHANGELOG } from "./changelog";
import { APP_VERSION, RELEASES } from "./releases";

test("every release is well-formed", () => {
  for (const r of RELEASES) {
    expect(isVersion(r.version), r.version).toBe(true);
    expect(RELEASE_TYPES, r.version).toContain(r.type);
    expect(r.date, r.version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(r.changes.length, r.version).toBeGreaterThan(0);
  }
});

test("each release is the one its type leads to from the release before", () => {
  const oldestFirst = [...RELEASES].reverse();
  for (let i = 1; i < oldestFirst.length; i++) {
    const [prev, r] = [oldestFirst[i - 1]!, oldestFirst[i]!];
    expect(nextVersion(prev.version, r.type), r.version).toBe(r.version);
    expect(compareVersions(r.version, prev.version)).toBeGreaterThan(0);
    expect(r.date >= prev.date, r.version).toBe(true);
  }
  expect(new Set(RELEASES.map((r) => r.version)).size).toBe(RELEASES.length);
});

test("package.json and its lockfile carry the newest release", () => {
  expect(APP_VERSION).toBe(RELEASES[0]!.version);
  expect(pkg.version).toBe(APP_VERSION);
  expect(lock.version).toBe(APP_VERSION);
  expect(lock.packages[""].version).toBe(APP_VERSION);
});

test("every changelog entry belongs to a release on its own date", () => {
  const byVersion = new Map(RELEASES.map((r) => [r.version, r]));
  for (const e of CHANGELOG) {
    const r = byVersion.get(e.version);
    expect(r, `${e.title}: ${e.version}`).toBeDefined();
    expect(e.date, e.title).toBe(r!.date);
  }
});
