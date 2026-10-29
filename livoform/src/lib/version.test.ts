import { describe, expect, test } from "vitest";
import {
  authorizeMajorRelease,
  compareVersions,
  formatVersion,
  incrementMajor,
  incrementPatch,
  incrementUpdate,
  normalizeVersion,
  parseVersion,
  toVersion,
  validateVersion,
  type MajorReleaseAuthorization,
} from "./version";

const major = (v: string) => incrementMajor(v, authorizeMajorRelease(v, formatVersion(toVersion(v).major + BigInt(1), 0, 0)));

describe("format", () => {
  test("PATCH has at least two digits, and no part is cut short", () => {
    expect(formatVersion(1, 0, 0)).toBe("1.0.00");
    expect(formatVersion(1, 0, 9)).toBe("1.0.09");
    expect(formatVersion(1, 0, 10)).toBe("1.0.10");
    expect(formatVersion(1, 10, 100)).toBe("1.10.100");
    expect(formatVersion(1, 100, 1000)).toBe("1.100.1000");
    expect(formatVersion(10, 1000, 10000)).toBe("10.1000.10000");
  });

  test("normalizes a one-digit PATCH", () => {
    expect(normalizeVersion("1.0.0")).toBe("1.0.00");
    expect(normalizeVersion("1.0.9")).toBe("1.0.09");
    expect(normalizeVersion("1.0.10")).toBe("1.0.10");
    expect(normalizeVersion("1.10.100")).toBe("1.10.100");
    expect(normalizeVersion("1.100.1000")).toBe("1.100.1000");
    expect(() => normalizeVersion("1.0.001")).toThrow();
    expect(() => normalizeVersion("1.01.0")).toThrow();
  });

  test("refuses negative, fractional and inexact parts", () => {
    expect(() => formatVersion(-1, 0, 0)).toThrow();
    expect(() => formatVersion(1, -1, 0)).toThrow();
    expect(() => formatVersion(1, 0, BigInt(-1))).toThrow();
    expect(() => formatVersion(1.5, 0, 0)).toThrow();
    expect(() => formatVersion(1, 0, Number.NaN)).toThrow();
    expect(() => formatVersion(1, 0, Number.POSITIVE_INFINITY)).toThrow();
    expect(() => formatVersion(Number.MAX_SAFE_INTEGER + 2, 0, 0)).toThrow();
  });

  test("huge parts stay exact as bigints", () => {
    const big = BigInt("123456789012345678901234567890");
    const v = formatVersion(big, big, big);
    expect(v).toBe("123456789012345678901234567890.123456789012345678901234567890.123456789012345678901234567890");
    expect(toVersion(v)).toEqual({ major: big, update: big, patch: big });
    expect(incrementPatch(v)).toBe(
      "123456789012345678901234567890.123456789012345678901234567890.123456789012345678901234567891",
    );
  });
});

describe("parse and validate", () => {
  test("accepts the written form at any size", () => {
    for (const v of ["1.0.00", "1.0.01", "1.0.09", "1.0.10", "1.10.100", "1.100.1000", "10.1000.10000", "0.0.00"]) {
      expect(validateVersion(v), v).toBe(true);
    }
    expect(parseVersion("10.250.1500")).toEqual({ major: BigInt(10), update: BigInt(250), patch: BigInt(1500) });
  });

  test("rejects everything else", () => {
    for (const bad of [
      "1.0.1",
      "1.0.001",
      "1.0.010",
      "1.01.00",
      "01.0.00",
      "1.0",
      "1.0.00.0",
      "v1.0.00",
      " 1.0.00",
      "1.0.00 ",
      "1.0.0a",
      "-1.0.00",
      "1.-1.00",
      "1.0.-1",
      "1.5.0.5",
      "1.0.1e2",
      "",
    ]) {
      expect(validateVersion(bad), bad).toBe(false);
      expect(parseVersion(bad), bad).toBeNull();
      expect(() => toVersion(bad), bad).toThrow();
    }
    expect(validateVersion(100)).toBe(false);
    expect(validateVersion(null)).toBe(false);
  });

  test("format and parse round-trip", () => {
    for (const s of ["1.0.00", "1.0.09", "3.7.42", "1.10.100", "9.999.9999"]) {
      const v = toVersion(s);
      expect(formatVersion(v.major, v.update, v.patch)).toBe(s);
    }
  });
});

describe("small update", () => {
  test("PATCH + 1, MAJOR and UPDATE kept, no rollover", () => {
    expect(incrementPatch("1.0.00")).toBe("1.0.01");
    expect(incrementPatch("1.0.09")).toBe("1.0.10");
    expect(incrementPatch("1.0.99")).toBe("1.0.100");
    expect(incrementPatch("1.9.99")).toBe("1.9.100");
    expect(incrementPatch("1.10.100")).toBe("1.10.101");
    expect(incrementPatch("1.100.999")).toBe("1.100.1000");
  });

  test("never touches MAJOR or UPDATE, however far it goes", () => {
    let v = "1.9.00";
    for (let i = 0; i < 1500; i++) {
      const next = incrementPatch(v);
      expect(compareVersions(next, v)).toBe(1);
      v = next;
    }
    expect(v).toBe("1.9.1500");
  });
});

describe("big update", () => {
  test("UPDATE + 1, MAJOR and PATCH kept, no rollover", () => {
    expect(incrementUpdate("1.0.00")).toBe("1.1.00");
    expect(incrementUpdate("1.0.05")).toBe("1.1.05");
    expect(incrementUpdate("1.9.99")).toBe("1.10.99");
    expect(incrementUpdate("1.10.100")).toBe("1.11.100");
    expect(incrementUpdate("1.99.999")).toBe("1.100.999");
    expect(incrementUpdate("2.100.1000")).toBe("2.101.1000");
  });
});

describe("major release", () => {
  test("MAJOR + 1, UPDATE and PATCH reset", () => {
    expect(major("1.0.00")).toBe("2.0.00");
    expect(major("1.5.25")).toBe("2.0.00");
    expect(major("1.9.99")).toBe("2.0.00");
    expect(major("1.100.1000")).toBe("2.0.00");
    expect(major("9.999.9999")).toBe("10.0.00");
  });

  test("needs an authorization naming exactly the version it makes", () => {
    expect(() => authorizeMajorRelease("1.4.20", "1.5.00")).toThrow();
    expect(() => authorizeMajorRelease("1.4.20", "3.0.00")).toThrow();
    expect(() => authorizeMajorRelease("1.4.20", "2.0.0")).toThrow();
    expect(() => authorizeMajorRelease("1.4.20", "")).toThrow();
    expect(authorizeMajorRelease("1.4.20", "2.0.00").to).toBe("2.0.00");
  });

  test("an authorization works for its own version only, and can't be forged", () => {
    const auth = authorizeMajorRelease("1.4.20", "2.0.00");
    expect(incrementMajor("1.4.20", auth)).toBe("2.0.00");
    expect(() => incrementMajor("1.4.21", auth)).toThrow();
    expect(() => incrementMajor("2.0.00", auth)).toThrow();
    expect(() => incrementMajor("1.4.20", { from: "1.4.20", to: "2.0.00" } as unknown as MajorReleaseAuthorization)).toThrow();
    expect(() => incrementMajor("1.4.20", undefined as unknown as MajorReleaseAuthorization)).toThrow();
  });

  test("small and big updates never change MAJOR", () => {
    for (const v of ["1.0.00", "1.9.99", "1.99.99", "1.999.9999"]) {
      expect(toVersion(incrementPatch(v)).major).toBe(toVersion(v).major);
      expect(toVersion(incrementUpdate(v)).major).toBe(toVersion(v).major);
    }
  });
});

describe("compare", () => {
  test("by number across different lengths, not as strings", () => {
    expect(compareVersions("1.0.00", "1.0.00")).toBe(0);
    expect(compareVersions("1.0.09", "1.0.10")).toBe(-1);
    expect(compareVersions("1.0.99", "1.0.100")).toBe(-1);
    expect(compareVersions("1.9.100", "1.10.00")).toBe(-1);
    expect(compareVersions("1.100.00", "1.99.999")).toBe(1);
    expect(compareVersions("10.0.00", "9.999.9999")).toBe(1);
    expect(compareVersions("2.0.00", "10.0.00")).toBe(-1);
  });

  test("sorts where string sorting would not", () => {
    const versions = ["1.10.00", "1.0.100", "10.0.00", "1.9.99", "2.0.00", "1.0.99"];
    expect([...versions].sort()).not.toEqual([...versions].sort(compareVersions));
    expect([...versions].sort(compareVersions)).toEqual(["1.0.99", "1.0.100", "1.9.99", "1.10.00", "2.0.00", "10.0.00"]);
  });

  test("handles parts past the safe number range", () => {
    expect(compareVersions("9007199254740993.0.00", "9007199254740992.0.00")).toBe(1);
    expect(compareVersions("1.0.9007199254740993", "1.0.9007199254740992")).toBe(1);
  });

  test("refuses malformed versions", () => {
    expect(() => compareVersions("1.0.1", "1.0.00")).toThrow();
  });
});
