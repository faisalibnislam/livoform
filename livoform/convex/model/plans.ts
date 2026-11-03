import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { coreOnSale } from "./flags";

/**
 * Free, Core, Pro and Business: what each includes, and the one place that
 * decides whether a company has a feature.
 *
 * Plans belong to companies (model/spaces.ts): every account has its own
 * personal company and can make as many more as it likes, each with its own
 * plan. Free is the whole form builder. Core is everything in Pro that is not
 * AI, with no AI at all: nothing of a Core company's is ever sent to an AI
 * model. Pro adds Livoform AI and AI on responses. Core and Pro are one price
 * for the company, whatever its size; Business, which adds team controls, is
 * paid per seat. A form's features follow its company's plan, whoever is
 * editing. Nothing is ever deleted on a downgrade: features stop, and come back.
 */

export type PlanId = "free" | "core" | "pro" | "business";
export type Interval = "month" | "year";

export const PLAN_ORDER: PlanId[] = ["free", "core", "pro", "business"];

/** Paid per seat: every member of the company is one. The others are one price per company. */
export function perSeat(plan: PlanId) {
  return plan === "business";
}

/**
 * Whether a plan has any AI. Core has none: no Livoform AI, no AI on
 * responses, no credits, and nothing sent to an AI model.
 */
export function planHasAi(plan: PlanId) {
  return plan !== "core";
}

type Plan = {
  name: string;
  tagline: string;
  /** Per seat, in dollars. */
  price: Record<Interval, number>;
  /**
   * The monthly AI allowance, shared by the company. On Business each seat
   * adds this much to the pool; other plans have it once, however many members.
   */
  ai: { builds: number; edits: number; responses: number; reports: number };
  /** Largest single file a respondent can upload. */
  uploadMb: number;
  /** How far back version history reaches; null is all of it. */
  historyDays: number | null;
  /** Guests invited to one form, besides the company's members; null is no limit. */
  collaborators: number | null;
};

export const PLANS: Record<PlanId, Plan> = {
  free: {
    name: "Free",
    tagline: "Everything you need to run a form.",
    price: { month: 0, year: 0 },
    ai: { builds: 3, edits: 10, responses: 0, reports: 0 },
    uploadMb: 20,
    historyDays: 30,
    collaborators: 3,
  },
  core: {
    name: "Core",
    tagline: "Every pro tool for your forms, run entirely by you.",
    price: { month: 2, year: 20 },
    ai: { builds: 0, edits: 0, responses: 0, reports: 0 },
    uploadMb: 150,
    historyDays: 365,
    collaborators: null,
  },
  pro: {
    name: "Pro",
    tagline: "Your brand, your tools, and AI on your responses.",
    price: { month: 6, year: 60 },
    ai: { builds: 50, edits: 25, responses: 20, reports: 3 },
    uploadMb: 150,
    historyDays: 365,
    collaborators: null,
  },
  business: {
    name: "Business",
    tagline: "For teams and agencies.",
    price: { month: 19, year: 190 },
    ai: { builds: 200, edits: 50, responses: 50, reports: 10 },
    uploadMb: 250,
    historyDays: null,
    collaborators: null,
  },
};

export type AiKind = keyof Plan["ai"];

/**
 * What each AI action costs in credits once the monthly allowance is used up.
 * A credit sells for 4.4 cents after fees and may cost at most 3.08 cents of
 * Gemini, a 30% margin; each figure is the action's worst case, rounded up.
 */
export const CREDIT_COST: Record<AiKind, number> = { builds: 2, edits: 1, responses: 1, reports: 3 };

/** Credit packs: price in dollars, credits, and the Polar product key. */
export const CREDIT_PACKS = [
  { key: "credits_100", price: 5, credits: 100 },
  { key: "credits_420", price: 20, credits: 420 },
  { key: "credits_1050", price: 50, credits: 1050 },
] as const;
export type CreditPackKey = (typeof CREDIT_PACKS)[number]["key"];

/** Bought credits last this long. */
export const CREDIT_LIFE_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Every paid feature, the plan that first includes it, and how it is
 * described. Everything that is not AI starts at Core; AI starts at Pro.
 */
export const FEATURES = {
  // Core - presentation
  "brand.badge": { plan: "core", label: "Remove “Powered by Livoform”", group: "Your brand" },
  domains: { plan: "core", label: "Custom domain", group: "Your brand" },
  "email.domain": { plan: "core", label: "Send emails from your own domain", group: "Your brand" },
  "design.fonts": { plan: "core", label: "Custom fonts", group: "Your brand" },
  "design.css": { plan: "core", label: "Custom CSS", group: "Your brand" },
  // Core - responses
  "analytics.full": { plan: "core", label: "Where people come from, and their devices", group: "Responses" },
  "exports.xlsx": { plan: "core", label: "Excel export", group: "Responses" },
  "exports.copy": { plan: "core", label: "Email a copy of every response", group: "Responses" },
  "ai.brief": { plan: "pro", label: "Livoform AI from a brief, document or form", group: "Responses" },
  // Core - smarter forms
  "logic.calc": { plan: "core", label: "Calculations and scoring", group: "Smarter forms" },
  "logic.piping": { plan: "core", label: "Earlier answers in later questions", group: "Smarter forms" },
  "forms.redirect": { plan: "core", label: "Send people to your page after", group: "Smarter forms" },
  "forms.languages": { plan: "core", label: "Forms in several languages", group: "Smarter forms" },
  "forms.reminders": { plan: "core", label: "A reminder to people who stopped partway", group: "Smarter forms" },
  "logic.advanced": { plan: "core", label: "Several endings, hidden options and limited places", group: "Smarter forms" },
  // Core - people
  collaborators: { plan: "core", label: "Unlimited guests on every form", group: "Teams" },
  // Core - connections
  "connect.webhooks": { plan: "core", label: "Webhooks, to your tools or your own code", group: "Connections" },
  "connect.slack": { plan: "core", label: "Slack, Discord and Microsoft Teams", group: "Connections" },
  "connect.sheets": { plan: "core", label: "Google Sheets", group: "Connections" },
  "connect.apps": { plan: "core", label: "Notion, Airtable and HubSpot", group: "Connections" },
  payments: { plan: "core", label: "Payments with your own Stripe", group: "Connections" },
  // Pro - AI on responses
  "ai.reply": { plan: "pro", label: "AI-written replies to every submission", group: "AI" },
  "forms.helper": { plan: "pro", label: "Livoform AI answers people's questions on your form", group: "AI" },
  "ai.insights": { plan: "pro", label: "AI insights on your submissions", group: "AI" },
  "ai.transcribe": { plan: "pro", label: "Voice answers written out, searchable and in exports", group: "AI" },
  "logic.ai": { plan: "pro", label: "AI decides: logic that reads answers, and facts pulled from them", group: "AI" },
  // Core - quizzes
  quiz: { plan: "core", label: "Quizzes and exams: marking, a timer and results", group: "Smarter forms" },
  // Business
  "templates.shared": { plan: "business", label: "Templates shared with the team", group: "Teams" },
  approvals: { plan: "business", label: "Approval before publishing", group: "Teams" },
  audit: { plan: "business", label: "Audit log", group: "Control" },
  retention: { plan: "business", label: "Data retention rules", group: "Control" },
  sso: { plan: "business", label: "Sign-in with your company’s Google Workspace", group: "Control" },
  "support.priority": { plan: "business", label: "Priority support", group: "Control" },
} as const satisfies Record<string, { plan: Exclude<PlanId, "free">; label: string; group: string }>;

export type Feature = keyof typeof FEATURES;

/**
 * Features that were once paid and are now on every plan. They are kept by
 * name so a check or a line of copy that still names one answers "yes" and
 * "every plan" rather than failing. Never gated, never on the pricing table's
 * paid rows.
 */
export const FREE_FEATURES = {
  "logic.hidden": { label: "Hidden fields and pre-filled answers", group: "Smarter forms" },
} as const satisfies Record<string, { label: string; group: string }>;

export type FreeFeature = keyof typeof FREE_FEATURES;

export function isFreeFeature(key: string): key is FreeFeature {
  return key in FREE_FEATURES;
}

export function isFeature(key: string): key is Feature {
  return key in FEATURES;
}

/** The plan as it is named to people: Core is Pro while Core is not on sale. */
export function shownPlan(plan: PlanId, core: boolean): PlanId {
  return plan === "core" && !core ? "pro" : plan;
}

/** The cheapest plan on sale that includes a feature. */
export function planFor(feature: Feature, core: boolean): PlanId {
  return shownPlan(FEATURES[feature].plan, core);
}

/** Whether a plan includes a feature: a higher plan includes everything below it. */
export function planIncludes(plan: PlanId, feature: Feature) {
  return PLAN_ORDER.indexOf(plan) >= PLAN_ORDER.indexOf(FEATURES[feature].plan);
}

/**
 * The plan an account is on right now.
 *
 * Staff can comp a plan by hand (`planComp`), which wins until it lapses.
 * Otherwise the paid plan holds while the subscription is active, and after a
 * cancellation until the end of the period already paid for.
 */
export function planOf(
  user: Pick<Doc<"users">, "plan" | "planStatus" | "planEndsAt" | "planComp" | "compEndsAt"> | null,
): PlanId {
  if (!user) return "free";
  const comp = compOf(user);
  if (comp) return comp;
  const plan = user.plan ?? "free";
  if (plan === "free") return "free";
  const now = Date.now();
  if (user.planStatus === "active" || user.planStatus === "trialing") {
    return user.planEndsAt && user.planEndsAt < now ? "free" : plan;
  }
  // Cancelled or past due: kept to the end of what was paid for.
  if (user.planEndsAt && user.planEndsAt > now) return plan;
  return "free";
}

/**
 * The free plan staff gave, while it lasts. A lapsed one is ignored at once,
 * before the hourly sweep clears it (billing.expireComps).
 */
export function compOf(holder: Pick<Doc<"users">, "planComp" | "compEndsAt"> | null | undefined, now = Date.now()) {
  if (!holder?.planComp) return null;
  if (holder.compEndsAt && holder.compEndsAt <= now) return null;
  return holder.planComp;
}

/**
 * What an account pays for, leaving out a free plan staff gave. A company that
 * inherits its owner's plan (grandfathered) inherits only this: a free plan is
 * given to one company, and never spills into the owner's others.
 */
export function paidPlanOf(user: Parameters<typeof planOf>[0]): PlanId {
  return user ? planOf({ ...user, planComp: undefined }) : "free";
}

/** A company: its owner, and "me" for their personal company or a company id. */
export type SpaceRef = { ownerId: Id<"users">; brand: "me" | Id<"companies"> };

const RANK: Record<PlanId, number> = { free: 0, core: 1, pro: 2, business: 3 };

/**
 * A company's plan. Personal companies keep theirs on the account; others on
 * the company row. A company that has never had its own plan is covered by
 * its owner's account-wide subscription if that began before per-company
 * billing (grandfathered, until the owner next buys per company).
 */
export async function planOfSpace(ctx: QueryCtx | MutationCtx, space: SpaceRef): Promise<PlanId> {
  const owner = await ctx.db.get(space.ownerId);
  if (!owner || owner.deactivatedAt) return "free";
  if (space.brand === "me") return planOf(owner);
  const company = await ctx.db.get(space.brand);
  if (!company || company.ownerId !== space.ownerId) return "free";
  if (company.plan || compOf(company)) return planOf(company);
  return owner.spaceBilling ? "free" : paidPlanOf(owner);
}

/** Whether a company's plan has AI: false on Core, where nothing goes to an AI model. */
export async function spaceHasAi(ctx: QueryCtx | MutationCtx, space: SpaceRef) {
  return planHasAi(await planOfSpace(ctx, space));
}

/** The best plan among the companies someone owns: for account-wide things (API keys, SSO, audit). */
export async function accountPlan(ctx: QueryCtx | MutationCtx, user: Doc<"users">): Promise<PlanId> {
  let best = await planOfSpace(ctx, { ownerId: user._id, brand: "me" });
  const companies = await ctx.db
    .query("companies")
    .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
    .collect();
  for (const c of companies) {
    const p = await planOfSpace(ctx, { ownerId: user._id, brand: c._id });
    if (RANK[p] > RANK[best]) best = p;
  }
  return best;
}

/**
 * What a check is about: a form or a company (its company's plan), or a
 * person (the best plan among companies they own).
 */
export type PlanSubject = Doc<"users"> | Id<"users"> | SpaceRef | null | undefined;

export async function planOfSubject(ctx: QueryCtx | MutationCtx, who: PlanSubject): Promise<PlanId> {
  if (!who) return "free";
  if (typeof who === "string") {
    const user = await ctx.db.get(who);
    return user ? accountPlan(ctx, user) : "free";
  }
  if ("brand" in who) return planOfSpace(ctx, { ownerId: who.ownerId, brand: who.brand });
  return accountPlan(ctx, who);
}

export async function planOfId(ctx: QueryCtx | MutationCtx, who: PlanSubject) {
  return planOfSubject(ctx, who);
}

export function limitsOf(plan: PlanId) {
  return PLANS[plan];
}

export async function hasFeature(ctx: QueryCtx | MutationCtx, who: PlanSubject, feature: Feature | FreeFeature) {
  if (isFreeFeature(feature)) return true;
  return planIncludes(await planOfSubject(ctx, who), feature);
}

/**
 * Refuses when the plan does not include the feature. The error carries the
 * feature, so the app can open the upgrade sheet on it.
 */
export async function requireFeature(ctx: QueryCtx | MutationCtx, who: PlanSubject, feature: Feature) {
  if (await hasFeature(ctx, who, feature)) return;
  const needs = FEATURES[feature].plan;
  throw new ConvexError({
    code: "plan",
    feature,
    plan: needs,
    // The cheapest plan on sale: Pro, which has it too, while Core is not on sale.
    message: `${FEATURES[feature].label} is part of ${PLANS[planFor(feature, await coreOnSale(ctx))].name}.`,
  });
}

type BillingHolder = Pick<
  Doc<"users">,
  | "planInterval"
  | "planStatus"
  | "planEndsAt"
  | "planCancelAtPeriodEnd"
  | "planPeriodEnd"
  | "planSeats"
  | "planComp"
  | "compEndsAt"
> | null;

/** Everything the app needs to draw a company's plan-aware screens, in one object. */
export function planSummary(id: PlanId, holder: BillingHolder, seats: number, billed: boolean) {
  const paidSeats = perSeat(id) ? Math.max(1, seats) : 1;
  const pool = Object.fromEntries(
    (Object.keys(PLANS[id].ai) as AiKind[]).map((k) => [k, PLANS[id].ai[k] * paidSeats]),
  ) as Record<AiKind, number>;
  return {
    id,
    name: PLANS[id].name,
    interval: (holder?.planInterval ?? null) as Interval | null,
    status: holder?.planStatus ?? null,
    endsAt: holder?.planEndsAt ?? null,
    cancelAtPeriodEnd: holder?.planCancelAtPeriodEnd ?? false,
    /** When the period paid for ends: the next renewal, or the end of a cancelled plan. */
    periodEnd: holder?.planPeriodEnd ?? holder?.planEndsAt ?? null,
    /** Seats on the subscription, which the renewal charges for. */
    billedSeats: holder?.planSeats ?? null,
    comped: !!compOf(holder),
    /** When a free plan from Livoform ends; null is for good. */
    compUntil: compOf(holder) ? (holder?.compEndsAt ?? null) : null,
    billed,
    seats,
    features: Object.fromEntries(
      (Object.keys(FEATURES) as Feature[]).map((f) => [f, planIncludes(id, f)]),
    ) as Record<Feature, boolean>,
    limits: {
      /** The company's monthly AI pool: per seat on a paid plan. */
      ai: pool,
      uploadMb: PLANS[id].uploadMb,
      historyDays: PLANS[id].historyDays,
      collaborators: PLANS[id].collaborators,
    },
  };
}

export type PlanSummary = ReturnType<typeof planSummary>;
