import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { BLUES, GREENS, NEUTRALS, NIGHT_SKY, REDS, YELLOWS, contrast, rgbOf } from "./palette";

const css = readFileSync("src/styles/tokens/colors.css", "utf8");

test.each([...NEUTRALS, ...BLUES, ...GREENS, ...YELLOWS, ...REDS])(
  "$token is what the design tokens say",
  ({ token, hex }) => {
    expect(css).toContain(`${token}:${hex};`);
  },
);

test("the Night Sky is the hero gradient", () => {
  const stops = NIGHT_SKY.map(([hex, at]) => `${hex} ${at}%`).join(",");
  expect(css).toContain(`--gradient-hero:linear-gradient(180deg,${stops})`);
});

test("contrast and rgb", () => {
  expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
  expect(rgbOf("#21282E")).toBe("rgb(33, 40, 46)");
});
