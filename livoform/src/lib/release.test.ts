import { describe, expect, test } from "vitest";
import { parseReleaseArgs, planRelease, writeAll, type FileIO, type Release, type ReleaseState } from "./release";

const first: Release = {
  version: "1.4.20",
  releasedAt: "2026-10-29T10:00:00.000Z",
  type: "update",
  summary: "Before",
  added: ["Something"],
  improved: [],
  fixed: [],
  breaking: [],
  commit: null,
  tag: "v1.4.20",
};

const state = (over: Partial<ReleaseState> = {}): ReleaseState => ({
  history: [first],
  written: { "package.json": "1.4.20" },
  tags: ["v1.4.20"],
  commit: "abc123",
  now: "2026-11-01T09:30:00.000Z",
  ...over,
});

const plan = (args: string, over?: Partial<ReleaseState>) =>
  planRelease(state(over), parseReleaseArgs([...args.split(" "), "--summary", "Notes", "--fixed", "A fix"]));

describe("reading the request", () => {
  test("the type is required and only ever the one asked for", () => {
    expect(() => parseReleaseArgs(["--summary", "x"])).toThrow(/which release/);
    expect(parseReleaseArgs(["small"]).type).toBe("patch");
    expect(parseReleaseArgs(["patch"]).type).toBe("patch");
    expect(parseReleaseArgs(["big"]).type).toBe("update");
    expect(parseReleaseArgs(["update"]).type).toBe("update");
    expect(parseReleaseArgs(["major"]).type).toBe("major");
    expect(() => parseReleaseArgs(["minor"])).toThrow();
    expect(() => parseReleaseArgs(["patch", "update"])).toThrow();
  });

  test("collects the notes", () => {
    const r = parseReleaseArgs(["big", "--summary", "S", "--added", "A", "--added", "B", "--fixed", "C", "--dry-run"]);
    expect(r.notes).toEqual({ summary: "S", added: ["A", "B"], improved: [], fixed: ["C"], breaking: [] });
    expect(r.dryRun).toBe(true);
    expect(r.commit).toBe(false);
    expect(() => parseReleaseArgs(["big", "--added"])).toThrow(/needs a value/);
    expect(() => parseReleaseArgs(["big", "--added", "--fixed", "x"])).toThrow(/needs a value/);
  });
});

describe("planning a release", () => {
  test("small and big updates follow the rules and keep MAJOR", () => {
    expect(plan("small").version).toBe("1.4.21");
    expect(plan("big").version).toBe("1.5.20");
  });

  test("records the type, time, notes, commit and tag", () => {
    expect(plan("small")).toEqual({
      version: "1.4.21",
      releasedAt: "2026-11-01T09:30:00.000Z",
      type: "patch",
      summary: "Notes",
      added: [],
      improved: [],
      fixed: ["A fix"],
      breaking: [],
      commit: "abc123",
      tag: "v1.4.21",
    });
    expect(plan("small --date 2026-11-02").releasedAt).toBe("2026-11-02T00:00:00.000Z");
  });

  test("a major release only with --confirm-major naming its exact version", () => {
    expect(() => plan("major")).toThrow(/explicit authorization/);
    expect(() => plan("major --confirm-major 1.5.00")).toThrow();
    expect(() => plan("major --confirm-major 3.0.00")).toThrow();
    expect(plan("major --confirm-major 2.0.00").version).toBe("2.0.00");
    expect(() => plan("small --confirm-major 2.0.00")).toThrow(/only for a major/);
    expect(() => plan("big --confirm-major 2.0.00")).toThrow(/only for a major/);
  });

  test("refuses duplicates and downgrades", () => {
    const later = { ...first, version: "1.4.21", tag: "v1.4.21" };
    // A history whose newest entry somehow isn't its highest.
    expect(() => plan("small", { history: [first, later] })).toThrow(/already been released/);
    const higher = { ...first, version: "1.9.00", tag: "v1.9.00" };
    expect(() => plan("big", { history: [first, higher] })).toThrow(/not newer/);
    expect(() => plan("small", { tags: ["v1.4.20", "v1.4.21"] })).toThrow(/tag v1.4.21 already exists/);
  });

  test("refuses when the version is written differently somewhere", () => {
    expect(() => plan("small", { written: { "package.json": "1.4.19" } })).toThrow(/package.json says 1.4.19/);
    expect(() => plan("small", { written: { "package-lock.json": undefined } })).toThrow(/package-lock.json/);
  });

  test("refuses a release dated before the newest, a bad date, or no notes", () => {
    expect(() => plan("small --date 2026-10-28")).toThrow(/before the newest/);
    expect(() => plan("small --date 2026-13-45")).toThrow(/not a date/);
    expect(() => plan("small --date yesterday")).toThrow(/not a date/);
    expect(() => planRelease(state(), parseReleaseArgs(["small", "--fixed", "x"]))).toThrow(/--summary/);
    expect(() => planRelease(state(), parseReleaseArgs(["small", "--summary", "x"]))).toThrow(/at least one change/);
    expect(() => planRelease(state(), parseReleaseArgs(["small", "--summary", " ", "--fixed", "x"]))).toThrow(/--summary/);
  });

  test("changes nothing it is given", () => {
    const s = state();
    const before = JSON.stringify(s);
    plan("big");
    planRelease(s, parseReleaseArgs(["big", "--summary", "x", "--added", "y"]));
    expect(JSON.stringify(s)).toBe(before);
  });
});

function memoryIO(files: Record<string, string>, failOn?: { op: "write" | "rename"; path: string }): FileIO {
  return {
    read: (p) => files[p]!,
    write: (p, text) => {
      if (failOn?.op === "write" && p === failOn.path) throw new Error("disk full");
      files[p] = text;
    },
    rename: (from, to) => {
      if (failOn?.op === "rename" && to === failOn.path) throw new Error("rename failed");
      files[to] = files[from]!;
      delete files[from];
    },
    remove: (p) => {
      delete files[p];
    },
  };
}

describe("writing a release", () => {
  const update = [
    { path: "a", text: "A2" },
    { path: "b", text: "B2" },
    { path: "c", text: "C2" },
  ];

  test("writes every file", () => {
    const files = { a: "A1", b: "B1", c: "C1" };
    writeAll(update, memoryIO(files));
    expect(files).toEqual({ a: "A2", b: "B2", c: "C2" });
  });

  test("a failed write leaves every file as it was", () => {
    const files = { a: "A1", b: "B1", c: "C1" };
    expect(() => writeAll(update, memoryIO(files, { op: "write", path: "c.release-tmp" }))).toThrow("disk full");
    expect(files).toEqual({ a: "A1", b: "B1", c: "C1" });
  });

  test("a failed replace puts back the files already replaced", () => {
    const files = { a: "A1", b: "B1", c: "C1" };
    expect(() => writeAll(update, memoryIO(files, { op: "rename", path: "c" }))).toThrow("rename failed");
    expect(files).toEqual({ a: "A1", b: "B1", c: "C1" });
  });
});
