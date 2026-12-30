import { expect, test } from "vitest";
import { MARK, WORD } from "@/components/brand/logo-paths";
import { REVEALS, bezier, frameAt, type RevealKind } from "./revealTimeline";

const KINDS = Object.keys(REVEALS) as RevealKind[];

test.each(KINDS)("the %s reveal ends on the untouched logo", (kind) => {
  const { duration, tracks } = REVEALS[kind];
  expect(frameAt(kind, duration)).toBeNull();
  expect(Math.max(...tracks.map((t) => t.end))).toBeLessThanOrEqual(duration);
  // The last drawn frame is already the finished logo, so nothing jumps when it stops.
  const last = frameAt(kind, duration - 0.01)!;
  for (const v of [last.dot, last.line, last.field, last.answer, ...last.word]) expect(v).toBeCloseTo(1, 3);
});

test.each(KINDS)("the %s reveal only ever moves forward", (kind) => {
  let before = frameAt(kind, 0)!;
  for (let ms = 10; ms < REVEALS[kind].duration; ms += 10) {
    const now = frameAt(kind, ms)!;
    for (const part of ["dot", "line", "field", "answer"] as const) expect(now[part]).toBeGreaterThanOrEqual(before[part] - 1e-6);
    now.word.forEach((v, i) => expect(v).toBeGreaterThanOrEqual(before.word[i]! - 1e-6));
    before = now;
  }
});

test("the reveal has a letter for every path in the wordmark, and four pieces in the symbol", () => {
  expect(frameAt("signature", 0)!.word).toHaveLength(WORD.length);
  expect(MARK).toHaveLength(4);
});

test("bezier matches the ends and the middle of a straight line", () => {
  expect(bezier([0.22, 0.8, 0.24, 1], 0)).toBe(0);
  expect(bezier([0.22, 0.8, 0.24, 1], 1)).toBe(1);
  expect(bezier([1 / 3, 1 / 3, 2 / 3, 2 / 3], 0.4)).toBeCloseTo(0.4, 4);
});
