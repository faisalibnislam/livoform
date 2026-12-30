/**
 * The colours the guide shows. The values are the design tokens in
 * styles/tokens/colors.css; palette.test.ts fails if the two ever differ.
 */
export type Swatch = { token: string; hex: string };

const ramp = (name: string, steps: Record<number, string>): Swatch[] =>
  Object.entries(steps).map(([step, hex]) => ({ token: `--${name}-${step}`, hex }));

export const NEUTRALS = ramp("neutral", {
  0: "#ffffff",
  50: "#fafafa",
  100: "#f4f4f4",
  150: "#ededee",
  200: "#e0e2e4",
  300: "#c9ced2",
  400: "#a9b0b6",
  500: "#6a7177",
  600: "#5f666c",
  700: "#4d5358",
  800: "#3a3f44",
  900: "#21282E",
});
export const BLUES = ramp("blue", {
  50: "#eaf3fb",
  100: "#d8e9f7",
  200: "#bcd9f0",
  300: "#a3c8e7",
  400: "#86b2dc",
  500: "#5f9bd4",
  600: "#2e78bb",
  700: "#1a5b95",
});
export const GREENS = ramp("green", {
  100: "#edf8e9",
  200: "#d2ecca",
  300: "#a0d098",
  400: "#7ec973",
  500: "#56b04c",
  600: "#337c38",
});
export const YELLOWS = ramp("yellow", {
  100: "#fdf7e0",
  200: "#f8e9b4",
  300: "#edd36e",
  400: "#e5c34a",
  500: "#bd9a24",
  600: "#846a11",
});
export const REDS = ramp("red", {
  100: "#fdeeed",
  200: "#fad5d3",
  300: "#f6abaa",
  400: "#f09090",
  500: "#e0615c",
  600: "#b33e3a",
});

/** The Night Sky's six stops, top to bottom (--gradient-hero). */
export const NIGHT_SKY = [
  ["#062a52", 0],
  ["#0a3d6f", 20],
  ["#115791", 42],
  ["#1c74b0", 64],
  ["#3693ca", 84],
  ["#59acd9", 100],
] as const;

const channels = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

export const rgbOf = (hex: string) => `rgb(${channels(hex).join(", ")})`;

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG 2 contrast ratio between two opaque colours. */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
