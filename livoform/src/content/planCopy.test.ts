import { describe, expect, test } from "vitest";
import { FEATURES, PLANS, type Feature } from "../../convex/model/plans";
import { hasPlanToken, planFor, planText, plansWith, withPlans } from "@/lib/planCopy";

/**
 * The site never names a plan, price or allowance by hand: every mention is a
 * token (src/lib/planCopy.ts) worked out from the plan list, so no page can
 * disagree with the pricing page whether Core is on sale or not.
 */

/** Every content module, but the changelog, which records what was true then. */
const MODULES = import.meta.glob<Record<string, unknown>>(["./**/*.ts", "!./**/*.test.ts", "!./changelog.ts", "!./releases.ts"], {
  eager: true,
});

type Found = { path: string; text: string };

/** Every string in the content, with where it is. */
function strings(value: unknown, path: string, out: Found[]) {
  if (typeof value === "string") out.push({ path, text: value });
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${path}.${i}`, out));
  else if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    for (const [k, v] of Object.entries(obj)) {
      // What another product does, in its own words: their plans may well be called Pro.
      if (k === "them") continue;
      if ((k === "paid" || k === "free") && typeof obj.slug === "string" && obj.slug !== "livoform") continue;
      strings(v, `${path}.${k}`, out);
    }
  }
  return out;
}

/** Lists built from other lists repeat their strings: each is checked once, listing every place it is. */
const ALL = [
  ...Object.entries(MODULES)
    .flatMap(([file, mod]) => Object.entries(mod).flatMap(([name, v]) => strings(v, `${file.replace("./", "")}:${name}`, [])))
    .reduce((seen, f) => {
      const had = seen.get(f.text);
      seen.set(f.text, had ? { ...had, path: `${had.path}, ${f.path}` } : f);
      return seen;
    }, new Map<string, Found>())
    .values(),
];

/** The comparison table's first two columns are Google Forms and Typeform. */
const rivalCell = (path: string) => path.split(", ").every((p) => /COMPARE_ROWS\.\d+\.cells\.[01]\./.test(p));

/** Another product's plan, named with the product. */
const RIVAL_PLAN = /\b(Tally|Paperform|Typeform|Jotform|Fillout|SurveyMonkey|Google Forms|Microsoft Forms)(’s|'s)? (Pro|Core|Plus|Basic|Business)\b/g;

/**
 * Plan prices as copy would write them: monthly ones anywhere, yearly ones
 * with "a year" (so a "$20 deposit" in a template is not one).
 */
const paid = Object.values(PLANS).filter((p) => p.price.month > 0);
const PRICE = new RegExp(
  `\\$(${paid.map((p) => p.price.month).join("|")})\\b|\\$(${paid.map((p) => p.price.year).join("|")})( a seat)? a year`,
);

function stale(text: string) {
  const bare = text.replace(/\{(plan|plans|price|ai|mails):[^{}]*\}/g, "").replace(RIVAL_PLAN, "");
  const why: string[] = [];
  if (/\b(Pro|Core)\b/.test(bare)) why.push("names Core or Pro by hand");
  const price = PRICE.exec(bare);
  if (price) why.push(`writes ${price[0]} by hand`);
  return why;
}

test("no content names Core or Pro, or a plan's price, by hand", () => {
  // The ladder's price list is read from the plan list itself.
  const found = ALL.filter((f) => !rivalCell(f.path) && !f.path.includes("LADDER_PRICES"))
    .map((f) => ({ ...f, why: stale(f.text) }))
    .filter((f) => f.why.length);
  expect(found.map((f) => `${f.path} (${f.why.join("; ")}): ${f.text.slice(0, 160)}`)).toEqual([]);
});

describe.each([true, false])("with Core on sale: %s", (core) => {
  test("every token in the content resolves", () => {
    for (const f of ALL) {
      const out = planText(f.text, core);
      expect(hasPlanToken(out), f.path).toBe(false);
      // The ladder's own price list names Core, and is only drawn with Core on sale.
      if (!core && !f.path.includes("LADDER_PRICES")) expect(out.includes("Core"), `${f.path}: ${out}`).toBe(false);
    }
  });

  test("withPlans works through pages, lists and their answers", () => {
    const page = { title: "Sheets on {plan:connect.sheets}", faqs: [{ q: "Price?", a: "{price:core} a month" }], n: 3 };
    expect(withPlans(page, core)).toEqual({
      title: `Sheets on ${core ? "Core" : "Pro"}`,
      faqs: [{ q: "Price?", a: `$${core ? 2 : 6} a month` }],
      n: 3,
    });
  });
});

test("a feature's plan is the cheapest one that has it, Pro while Core is not on sale", () => {
  for (const f of Object.keys(FEATURES) as Feature[]) {
    const plan = FEATURES[f].plan;
    expect(planFor(f, true)).toBe(plan);
    expect(planFor(f, false)).toBe(plan === "core" ? "pro" : plan);
    expect(plansWith(f, false)).not.toContain("core");
  }
  expect(planText("{plan:connect.sheets} and {plan:ai.reply}", true)).toBe("Core and Pro");
  expect(planText("{plans:connect.sheets}", true)).toBe("Core, Pro and Business");
  expect(planText("{plans:connect.sheets}", false)).toBe("Pro and Business");
  expect(planText("{plans:ai.reply}", true)).toBe("Pro and Business");
  expect(planText("{ai:pro.builds} builds, {price:pro/year} a year", true)).toBe("50 builds, $60 a year");
  expect(planText("{core:on {plan:core} for {price:core}|off}", true)).toBe("on Core for $2");
  expect(planText("{core:on {plan:core} for {price:core}|off}", false)).toBe("off");
  expect(planText("{core: and Core}", false)).toBe("");
  expect(planText("Hello {{name}}", true)).toBe("Hello {{name}}");
  expect(() => planText("{plan:nope}", true)).toThrow();
});
