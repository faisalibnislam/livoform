import { FEATURES, PLANS, PLAN_ORDER, isFeature, type AiKind, type Feature, type PlanId } from "../../convex/model/plans";
import { PER_ACCOUNT } from "../../convex/model/mailCaps";

/**
 * Plan names, prices and allowances in the site's copy, read from the plan
 * list (convex/model/plans.ts) rather than written by hand, so a feature page
 * can never disagree with the pricing page.
 *
 * Copy in src/content says which feature it is about, and the plan is worked
 * out when the page is drawn: the cheapest plan that has it, or the next one
 * up while Core is not on sale (src/lib/onSale.ts). The tokens:
 *
 *   {plan:connect.sheets}   the cheapest plan with a feature: "Core", or "Pro"
 *   {plan:core}             a plan by name, Core falling back to Pro
 *   {plans:ai.reply}        every plan with a feature: "Pro and Business"
 *   {price:core}            a plan's monthly price: "$2"; {price:pro/year} is "$60"
 *   {ai:pro.builds}         an AI allowance: "50"
 *   {mails:core}            emails to respondents a day: "1,000"
 *   {core:A|B}              A while Core is on sale, B otherwise (B may be left out)
 *
 * The other tokens are worked out first, so they can sit inside {core:…}.
 * An unknown token throws, and src/content/planCopy.test.ts draws every page
 * both ways, so a typo fails the tests rather than reaching the site.
 */

/** The plan as the site names it: Core is Pro while Core is not on sale. */
export function shownPlan(plan: PlanId, core: boolean): PlanId {
  return plan === "core" && !core ? "pro" : plan;
}

/** The cheapest plan the site can sell that includes a feature. */
export function planFor(feature: Feature, core: boolean): PlanId {
  return shownPlan(FEATURES[feature].plan, core);
}

/** Every plan on sale that includes a feature, cheapest first. */
export function plansWith(feature: Feature, core: boolean): PlanId[] {
  const from = PLAN_ORDER.indexOf(planFor(feature, core));
  return PLAN_ORDER.filter((p, i) => i >= from && (p !== "core" || core));
}

/** "Core, Pro and Business". */
export function listPlans(plans: PlanId[]) {
  const names = plans.map((p) => PLANS[p].name);
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

function planId(key: string): PlanId | null {
  return (PLAN_ORDER as string[]).includes(key) ? (key as PlanId) : null;
}

/** A feature key or a plan id, as the plan the site names. */
function planOfKey(key: string, core: boolean): PlanId {
  if (isFeature(key)) return planFor(key, core);
  const id = planId(key);
  if (id) return shownPlan(id, core);
  throw new Error(`Unknown plan or feature in copy: "${key}"`);
}

function token(kind: string, arg: string, core: boolean): string {
  switch (kind) {
    case "plan":
      return PLANS[planOfKey(arg, core)].name;
    case "plans": {
      if (isFeature(arg)) return listPlans(plansWith(arg, core));
      throw new Error(`Unknown feature in copy: "${arg}"`);
    }
    case "price": {
      const [key, interval = "month"] = arg.split("/");
      const id = planOfKey(key, core);
      if (interval !== "month" && interval !== "year") throw new Error(`Unknown interval in copy: "${arg}"`);
      return `$${PLANS[id].price[interval]}`;
    }
    case "ai": {
      const [key, kind2] = arg.split(".");
      const id = planId(key);
      if (!id || !(kind2 in PLANS[id].ai)) throw new Error(`Unknown AI allowance in copy: "${arg}"`);
      return PLANS[shownPlan(id, core)].ai[kind2 as AiKind].toLocaleString("en-GB");
    }
    case "mails": {
      const id = planId(arg);
      if (!id) throw new Error(`Unknown plan in copy: "${arg}"`);
      return PER_ACCOUNT[shownPlan(id, core)].max.toLocaleString("en-GB");
    }
  }
  throw new Error(`Unknown token in copy: "{${kind}:${arg}}"`);
}

const SIMPLE = /\{(plan|plans|price|ai|mails):([^{}|]+)\}/g;
const BRANCH = /\{core:([^{}|]*)(?:\|([^{}|]*))?\}/g;

/** Whether a string has any plan tokens left in it. */
export const hasPlanToken = (text: string) => /\{(plan|plans|price|ai|mails|core):/.test(text);

/** One string with its plan tokens worked out. */
export function planText(text: string, core: boolean): string {
  if (!text.includes("{")) return text;
  const out = text
    .replace(SIMPLE, (_, kind: string, arg: string) => token(kind, arg, core))
    .replace(BRANCH, (_, on: string, off: string | undefined) => (core ? on : (off ?? "")));
  if (hasPlanToken(out)) throw new Error(`Unresolved plan token in copy: ${out}`);
  return out;
}

/**
 * Every string in a piece of content with its plan tokens worked out: a page,
 * an article, a list of them. Anything that is not plain data is kept as is.
 */
export function withPlans<T>(value: T, core: boolean): T {
  if (typeof value === "string") return planText(value, core) as T;
  if (Array.isArray(value)) return value.map((v) => withPlans(v, core)) as T;
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withPlans(v, core)])) as T;
  }
  return value;
}
