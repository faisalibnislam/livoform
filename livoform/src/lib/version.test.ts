import { describe, expect, test } from "vitest";
import { compareVersions, formatVersion, isVersion, nextVersion, parseVersion, toVersion } from "./version";

describe("format", () => {
  test("always #.#.##", () => {
    expect(formatVersion({ major: 1, update: 0, patch: 0 })).toBe("1.0.00");
    expect(formatVersion({ major: 1, update: 0, patch: 9 })).toBe("1.0.09");
    expect(formatVersion({ major: 1, update: 4, patch: 25 })).toBe("1.4.25");
    expect(formatVersion({ major: 12, update: 9, patch: 99 })).toBe("12.9.99");
    expect(formatVersion({ major: 0, update: 1, patch: 0 })).toBe("0.1.00");
  });

  test("refuses parts out of range", () => {
    for (const v of [
      { major: 1, update: 10, patch: 0 },
      { major: 1, update: 0, patch: 100 },
      { major: -1, update: 0, patch: 0 },
      { major: 1, update: -1, patch: 0 },
      { major: 1.5, update: 0, patch: 0 },
      { major: 1, update: 0, patch: Number.NaN },
    ]) {
      expect(() => formatVersion(v), JSON.stringify(v)).toThrow();
    }
  });
});

describe("parse and validate", () => {
  test("reads well-formed versions", () => {
    expect(parseVersion("1.0.00")).toEqual({ major: 1, update: 0, patch: 0 });
    expect(parseVersion("2.9.99")).toEqual({ major: 2, update: 9, patch: 99 });
    expect(parseVersion("10.3.07")).toEqual({ major: 10, update: 3, patch: 7 });
    expect(isVersion("0.0.00")).toBe(true);
  });

  test("rejects anything else", () => {
    for (const bad of [
      "1.0.1",
      "1.0.001",
      "1.10.00",
      "01.0.00",
      "1.0",
      "1.0.00.0",
      "v1.0.00",
      " 1.0.00",
      "1.0.00 ",
      "1.0.0a",
      "1.a.00",
      "-1.0.00",
      "",
    ]) {
      expect(isVersion(bad), bad).toBe(false);
      expect(parseVersion(bad), bad).toBeNull();
      expect(() => toVersion(bad), bad).toThrow();
    }
    expect(isVersion(100)).toBe(false);
    expect(isVersion(null)).toBe(false);
  });

  test("format and parse round-trip", () => {
    for (const s of ["1.0.00", "1.0.09", "3.7.42", "9.9.99"]) expect(formatVersion(toVersion(s))).toBe(s);
  });
});

describe("increment", () => {
  test("the examples", () => {
    expect(nextVersion("1.0.09", "patch")).toBe("1.0.10");
    expect(nextVersion("1.0.25", "update")).toBe("1.1.00");
    expect(nextVersion("1.1.99", "patch")).toBe("1.2.00");
    expect(nextVersion("1.9.99", "patch")).toBe("2.0.00");
    expect(nextVersion("1.5.20", "major")).toBe("2.0.00");
  });

  test("patch", () => {
    expect(nextVersion("1.0.00", "patch")).toBe("1.0.01");
    expect(nextVersion("1.0.98", "patch")).toBe("1.0.99");
  });

  test("update resets the patch and rolls over after 9", () => {
    expect(nextVersion("1.0.00", "update")).toBe("1.1.00");
    expect(nextVersion("1.8.50", "update")).toBe("1.9.00");
    expect(nextVersion("1.9.00", "update")).toBe("2.0.00");
    expect(nextVersion("1.9.37", "update")).toBe("2.0.00");
  });

  test("major resets everything", () => {
    expect(nextVersion("1.0.00", "major")).toBe("2.0.00");
    expect(nextVersion("2.9.99", "major")).toBe("3.0.00");
    expect(nextVersion("0.3.05", "major")).toBe("1.0.00");
  });

  test("every step is newer and well-formed", () => {
    let v = "1.0.00";
    for (let i = 0; i < 1200; i++) {
      const next = nextVersion(v, "patch");
      expect(isVersion(next)).toBe(true);
      expect(compareVersions(next, v)).toBeGreaterThan(0);
      v = next;
    }
    // 1,200 patches from 1.0.00: 12 full updates (each 100 patches) past it.
    expect(v).toBe("2.2.00");
  });

  test("refuses a malformed version or type", () => {
    expect(() => nextVersion("1.0.1", "patch")).toThrow();
    expect(() => nextVersion("1.0.00", "minor" as never)).toThrow();
  });
});

describe("compare", () => {
  test("orders by major, then update, then patch", () => {
    expect(compareVersions("1.0.00", "1.0.00")).toBe(0);
    expect(compareVersions("1.0.09", "1.0.10")).toBeLessThan(0);
    expect(compareVersions("1.1.00", "1.0.99")).toBeGreaterThan(0);
    expect(compareVersions("2.0.00", "1.9.99")).toBeGreaterThan(0);
    expect(compareVersions("10.0.00", "9.9.99")).toBeGreaterThan(0);
    expect(["1.2.00", "1.0.10", "2.0.00", "1.0.09"].sort(compareVersions)).toEqual([
      "1.0.09",
      "1.0.10",
      "1.2.00",
      "2.0.00",
    ]);
  });

  test("refuses malformed versions", () => {
    expect(() => compareVersions("1.0.1", "1.0.00")).toThrow();
  });
});
