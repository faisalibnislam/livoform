/**
 * The two logo reveals, as plain timelines.
 *
 * Livoform's symbol looks like a form question: a dot and a line of text above
 * a field with an answer in it. Both reveals fill that question in from left
 * to right. `frameAt` turns a time into what each piece should look like, and
 * LogoReveal.tsx puts that on the artwork. The paths never change, and at the
 * end nothing is applied to them at all.
 */

export type RevealKind = "signature" | "short";
type Bezier = readonly [number, number, number, number];

/* The site's own curves: --ease-out and --ease-in-out in styles/tokens/motion.css. */
const OUT: Bezier = [0.22, 0.8, 0.24, 1];
const IN_OUT: Bezier = [0.5, 0, 0.2, 1];

export type Part = "dot" | "line" | "field" | "answer" | "word";
export type Track = { part: Part; label: string; start: number; end: number; ease: Bezier };

export const REVEALS: Record<RevealKind, { duration: number; tracks: Track[] }> = {
  signature: {
    duration: 2000,
    tracks: [
      { part: "dot", label: "Dot", start: 0, end: 280, ease: OUT },
      { part: "line", label: "Line", start: 140, end: 620, ease: OUT },
      { part: "field", label: "Field", start: 380, end: 1180, ease: IN_OUT },
      { part: "answer", label: "Answer", start: 960, end: 1480, ease: IN_OUT },
      { part: "word", label: "Wordmark", start: 1240, end: 1940, ease: OUT },
    ],
  },
  short: {
    duration: 600,
    tracks: [
      { part: "line", label: "Line", start: 0, end: 260, ease: OUT },
      { part: "answer", label: "Answer", start: 180, end: 600, ease: OUT },
    ],
  },
};

/** How far each letter of the wordmark starts after the one before it, in ms. */
const LETTER_STEP = 60;
const LETTERS = 8;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** y of a CSS cubic-bezier at x, by bisection: exact enough at 24 steps and never unstable. */
export function bezier([x1, y1, x2, y2]: Bezier, x: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (at(x1, x2, mid) < x) lo = mid;
    else hi = mid;
  }
  return at(y1, y2, (lo + hi) / 2);
}

export type Frame = {
  dot: number;
  line: number;
  field: number;
  answer: number;
  /** One value per letter, L to m. */
  word: number[];
};

/** Each piece from 0 (not there yet) to 1 (the finished logo). Null means finished: draw the plain artwork. */
export function frameAt(kind: RevealKind, ms: number): Frame | null {
  const { duration, tracks } = REVEALS[kind];
  if (ms >= duration) return null;
  // A piece with no track of its own is in place from the start.
  const frame: Frame = { dot: 1, line: 1, field: 1, answer: 1, word: Array(LETTERS).fill(1) };
  for (const t of tracks) {
    if (t.part === "word") {
      const each = t.end - t.start - LETTER_STEP * (LETTERS - 1);
      frame.word = frame.word.map((_, i) => bezier(t.ease, clamp((ms - t.start - i * LETTER_STEP) / each)));
    } else {
      frame[t.part] = bezier(t.ease, clamp((ms - t.start) / (t.end - t.start)));
    }
  }
  return frame;
}
