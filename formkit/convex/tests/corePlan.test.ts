import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { FEATURES, PLANS, perSeat, planHasAi, planIncludes, type Feature } from "../model/plans";
import { canSpend, poolOf, spendAi } from "../model/aiMeter";
import { personalSpace } from "../model/spaces";
import { PER_ACCOUNT } from "../model/mailCaps";
import { plansSummary } from "../model/siteKnowledge";
import { saleKey, seatsFor } from "../billing";
import { backend, form, person, type Backend } from "./fixtures.helpers";

/**
 * Core: everything in Pro that is not AI, with no AI at all. And the prices:
 * Core and Pro are one price for the company, only Business is per seat.
 */

const geminiCalls = () =>
  (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.filter(([url]) => String(url).includes("generativelanguage"));

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("AUTH_RESEND_KEY", "");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "{}" }] } }] }), { status: 200 })),
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function onCore(t: Backend, email = "core@example.com") {
  const who = await person(t, email);
  await t.run((ctx) => ctx.db.patch(who.userId, { plan: "core", planStatus: "active" }));
  return who;
}

describe("what Core includes", () => {
  test("every feature that is not AI, and none that is", () => {
    const ai: Feature[] = ["ai.brief", "ai.reply", "forms.helper", "ai.insights", "ai.transcribe", "logic.ai"];
    for (const f of Object.keys(FEATURES) as Feature[]) {
      const pro = FEATURES[f].plan === "pro" || FEATURES[f].plan === "core";
      if (!pro) continue;
      expect(planIncludes("core", f), f).toBe(!ai.includes(f));
      expect(planIncludes("pro", f), f).toBe(true);
      expect(planIncludes("free", f), f).toBe(false);
    }
    expect(planIncludes("core", "audit")).toBe(false);
  });

  test("its price, its limits, and one price for Core and Pro", () => {
    expect(PLANS.core.price).toEqual({ month: 2, year: 20 });
    expect(PLANS.core.ai).toEqual({ builds: 0, edits: 0, responses: 0, reports: 0 });
    expect(PER_ACCOUNT.core.max).toBe(1000);
    expect([perSeat("core"), perSeat("pro"), perSeat("business")]).toEqual([false, false, true]);
    expect(planHasAi("core")).toBe(false);
    expect(planHasAi("free")).toBe(true);
  });
});

describe("no AI on Core", () => {
  test("the allowance is empty and bought credits cannot be spent", async () => {
    const t = backend();
    const who = await onCore(t);
    await t.run(async (ctx) => {
      const space = personalSpace(who.userId);
      await ctx.db.insert("aiCredits", {
        space: `me:${who.userId}`,
        balance: 100,
        lots: [{ amount: 100, left: 100, expires: Date.now() + 86_400_000, at: Date.now() }],
        updatedAt: Date.now(),
      });
      expect((await poolOf(ctx, space)).pool).toEqual({ builds: 0, edits: 0, responses: 0, reports: 0 });
      expect(await canSpend(ctx, space, "edits")).toBe(false);
      expect(await spendAi(ctx, space, "edits")).toBeNull();
    });
  });

  test("the app hides Livoform AI, and Livoform AI is refused", async () => {
    const t = backend();
    const who = await onCore(t);
    const me = await who.as.query(api.users.viewer, {});
    expect(me?.ai.allowed).toBe(false);
    const seat = await who.as.query(internal.ai.context, {});
    expect(seat.allowed).toBe(false);
  });

  test("AI translation is refused, and no model is called", async () => {
    const t = backend();
    const who = await onCore(t);
    const formId = await form(t, who.userId);
    await who.as.mutation(api.translations.setLanguages, { formId, languages: ["es"] });
    await expect(who.as.action(api.translations.translate, { formId, lang: "es" })).rejects.toThrow(/Core has no AI/);
    expect(geminiCalls()).toHaveLength(0);
  });

  test("AI credits are not sold to Core", async () => {
    const t = backend();
    const who = await onCore(t);
    await expect(who.as.action(api.billing.buyCredits, { pack: "credits_100" })).rejects.toThrow(/Core has no AI/);
  });

  test("Pro still has Livoform AI", async () => {
    const t = backend();
    const who = await person(t, "pro@example.com");
    await t.run((ctx) => ctx.db.patch(who.userId, { plan: "pro", planStatus: "active" }));
    expect((await who.as.query(internal.ai.context, {})).allowed).toBe(true);
  });
});

describe("selling Core", () => {
  test("not on sale until the flag is on and both products exist", async () => {
    const t = backend();
    expect(await t.query(api.billing.onSale, {})).toEqual({ core: false });
    await t.run((ctx) => ctx.db.insert("featureFlags", { key: "plan.core", label: "Core", description: "", enabled: true, rollout: 100 }));
    expect(await t.query(api.billing.onSale, {})).toEqual({ core: false });
    await t.run((ctx) => ctx.db.insert("platform", { key: "polarProducts", value: { core_month_seat: "p1", core_year_seat: "p2" } }));
    expect(await t.query(api.billing.onSale, {})).toEqual({ core: true });
  });

  test("the site assistant names Core only once it is on sale", () => {
    expect(plansSummary(false)).not.toMatch(/\bCore\b/);
    expect(plansSummary(true)).toMatch(/Core: \$2 for the whole company/);
    expect(plansSummary(false)).toMatch(/Pro: \$6 for the whole company/);
    expect(plansSummary(false)).toMatch(/Business: \$19 a seat/);
  });
});

describe("a one-price subscription", () => {
  test("is a seat-based product brought to one seat, and Pro's AI does not grow with members", async () => {
    const t = backend();
    const who = await person(t, "flat@example.com");
    await t.run((ctx) =>
      ctx.db.insert("platform", { key: "polarProducts", value: { pro_month_seat: "prod_pro", business_month_seat: "prod_biz" } }),
    );
    const apply = (productId: string, seats: number) =>
      t.mutation(internal.billing.applySubscription, {
        type: "subscription.updated",
        subscriptionId: "sub_1",
        status: "active",
        productId,
        customerId: "cus_1",
        externalId: who.userId,
        cancelAtPeriodEnd: false,
        seats,
      });
    // A Pro subscription from when Pro was per seat, billed for four.
    await apply("prod_pro", 4);
    expect(await t.run((ctx) => ctx.db.get(who.userId))).toMatchObject({ plan: "pro", planSeats: 4 });
    // Its seats are set to one: Pro's one price.
    expect(await t.query(internal.billing.seatJob, { key: `me:${who.userId}` })).toMatchObject({ seats: 1, billed: 4 });
    const pool = await t.run(async (ctx) => (await poolOf(ctx, personalSpace(who.userId))).pool);
    expect(pool.builds).toBe(PLANS.pro.ai.builds);
    // On Business the seats follow the members (one here, the owner).
    await apply("prod_biz", 1);
    expect(await t.query(internal.billing.seatJob, { key: `me:${who.userId}` })).toMatchObject({ seats: 1, billed: 1 });
  });

  test("Core and Pro are sold for one seat, Business for each member", () => {
    expect([seatsFor("core", 5), seatsFor("pro", 5), seatsFor("business", 5), seatsFor("business", 0)]).toEqual([1, 1, 5, 1]);
    expect(saleKey("pro", "year")).toBe("pro_year_seat");
  });
});
