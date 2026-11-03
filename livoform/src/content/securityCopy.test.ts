import { describe, expect, test } from "vitest";
import { RULES } from "../../convex/model/rateLimit";
import { MORE_FEATURE_PAGES } from "./featuresMore";
import { HELP_CATEGORIES } from "./help";

/**
 * The limits the site states are the ones the server keeps
 * (convex/model/rateLimit.ts), and they are stated per device: limits per
 * internet address only apply where a visitor ticket is available, which is
 * not promised.
 */
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const text = (value: unknown) => JSON.stringify(value);

describe("security copy", () => {
  test("the numbers match the rate limits", () => {
    expect(RULES.unlocksPerDevice).toEqual({ max: 10, windowMs: 15 * MINUTE });
    expect(RULES.unlocksPerForm).toEqual({ max: 200, windowMs: HOUR });
    expect(RULES.responsesPerDevice).toEqual({ max: 20, windowMs: HOUR });
    expect(RULES.uploadsPerDevice).toEqual({ max: 40, windowMs: HOUR });
    expect(RULES.responsesPerForm).toEqual({ max: 300, windowMs: MINUTE });
    const security = text(MORE_FEATURE_PAGES);
    expect(security).toContain("Guesses are limited to 10 every 15 minutes from each device, and 200 per form an hour.");
    expect(security).toContain("each device 20 new responses and 40 uploads an hour, and takes at most 300 new responses a minute");
    expect(text(HELP_CATEGORIES)).toContain("Each device can try 10 times in 15 minutes, and each form takes 200 tries an hour.");
  });

  test("nothing promises limits per internet address on forms", () => {
    for (const copy of [text(MORE_FEATURE_PAGES), text(HELP_CATEGORIES)]) {
      expect(copy).not.toMatch(/from any one internet address/);
    }
  });
});
