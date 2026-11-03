import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { FEATURES, PLANS, isFeature, planFor, requireFeature } from "../model/plans";
import { poolOf } from "../model/aiMeter";
import { needsApproval } from "../model/team";
import { personalSpace } from "../model/spaces";
import { RETENTION_BUDGET, RETENTION_PAGE } from "../controls";
import { backend, form, makeStaff, person, response, type Backend } from "./fixtures.helpers";

/**
 * Plan gates that follow the company, not the person: the plan a refusal
 * names, hidden fields on every plan, approvals per company, retention on
 * Business companies only, connections and shared templates after a
 * downgrade, priority support for members, and Free's AI default.
 */

afterEach(() => {
  vi.useRealTimers();
});

async function company(t: Backend, ownerId: Id<"users">, name: string, plan?: "core" | "pro" | "business") {
  return await t.run((ctx) =>
    ctx.db.insert("companies", { ownerId, name, ...(plan ? { plan, planStatus: "active" } : {}) } as never),
  );
}

async function memberOf(
  t: Backend,
  ownerId: Id<"users">,
  companyId: Id<"companies"> | undefined,
  userId: Id<"users">,
  role: "admin" | "editor" | "viewer",
) {
  await t.run(async (ctx) => {
    const u = await ctx.db.get(userId);
    await ctx.db.insert("teamMembers", {
      ownerId,
      ...(companyId ? { companyId } : {}),
      userId,
      email: u!.email!,
      role,
      status: "active",
      invitedAt: Date.now(),
    } as never);
    // Working in that company.
    await ctx.db.patch(userId, { space: companyId ?? `me:${ownerId}` } as never);
  });
}

async function putCoreOnSale(t: Backend) {
  await t.run(async (ctx) => {
    await ctx.db.insert("featureFlags", { key: "plan.core", label: "Core", description: "", enabled: true, rollout: 100 });
    await ctx.db.insert("platform", { key: "polarProducts", value: { core_month_seat: "p1", core_year_seat: "p2" } });
  });
}

describe("the plan a refusal names", () => {
  test("Pro while Core is not on sale, Core once it is", async () => {
    const t = backend();
    const who = await person(t, "free@example.com");
    const refuse = () => t.run((ctx) => requireFeature(ctx, personalSpace(who.userId), "domains"));
    await expect(refuse()).rejects.toThrow(/Custom domain is part of Pro\./);
    await putCoreOnSale(t);
    await expect(refuse()).rejects.toThrow(/Custom domain is part of Core\./);
    // AI is never named Core.
    await expect(t.run((ctx) => requireFeature(ctx, personalSpace(who.userId), "ai.reply"))).rejects.toThrow(/part of Pro\./);
  });

  test("planFor names the cheapest plan on sale for every feature", () => {
    for (const f of Object.keys(FEATURES) as (keyof typeof FEATURES)[]) {
      const plan = FEATURES[f].plan;
      expect(planFor(f, true)).toBe(plan);
      expect(planFor(f, false)).toBe(plan === "core" ? "pro" : plan);
    }
  });
});

describe("hidden fields on every plan", () => {
  test("a Free form takes a hidden field, and respondents get it with its default", async () => {
    const t = backend();
    const owner = await person(t, "free@example.com");
    expect(isFeature("logic.hidden")).toBe(false);
    const formId = await form(t, owner.userId, { status: "draft", slug: "free-hidden" });
    await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Name" });
    const hidden = await owner.as.mutation(api.blocks.add, {
      formId,
      kind: "field",
      type: "hidden",
      title: "Source",
      key: "src",
      defaultValue: "site",
    } as never);
    await owner.as.mutation(api.forms.publish, { formId });

    const served = (await t.query(api.publicForm.bySlug, { slug: "free-hidden" })) as unknown as {
      smart: { hidden: boolean };
      blocks: { _id: string; type: string | null; defaultValue: string | null }[];
    };
    expect(served.smart.hidden).toBe(true);
    expect(served.blocks.find((b) => b._id === hidden)).toMatchObject({ type: "hidden", defaultValue: "site" });
  });

  test("a question can be turned into a hidden field on Free", async () => {
    const t = backend();
    const owner = await person(t, "free@example.com");
    const formId = await form(t, owner.userId, { status: "draft" });
    const q = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Ref" });
    await owner.as.mutation(api.blocks.update, { blockId: q, patch: { type: "hidden" } } as never);
    expect((await t.run((ctx) => ctx.db.get(q)))!.type).toBe("hidden");
  });
});

describe("approvals are a company setting", () => {
  test("an admin's switch is the company's, and its editors then ask", async () => {
    const t = backend();
    const owner = await person(t, "owner@example.com");
    const biz = await company(t, owner.userId, "Agency", "business");
    const admin = await person(t, "admin@example.com");
    const editor = await person(t, "editor@example.com");
    await memberOf(t, owner.userId, biz, admin.userId, "admin");
    await memberOf(t, owner.userId, biz, editor.userId, "editor");
    const formId = await form(t, owner.userId, { brand: biz, status: "draft" });

    await admin.as.mutation(api.approvals.setEnabled, { enabled: true });
    expect((await t.run((ctx) => ctx.db.get(biz)))!.approvals).toBe(true);
    // Saved on the company, not on the admin who flipped it.
    expect((await t.run((ctx) => ctx.db.get(admin.userId)))!.approvals).toBeUndefined();
    expect((await admin.as.query(api.team.overview, {})).approvals).toBe(true);
    expect((await editor.as.query(api.team.overview, {})).approvals).toBe(true);
    const form1 = (await t.run((ctx) => ctx.db.get(formId)))!;
    expect(await t.run((ctx) => needsApproval(ctx, form1, editor.userId))).toBe(true);
    await editor.as.mutation(api.approvals.request, { formId });

    // The owner's personal company is untouched.
    expect((await owner.as.query(api.team.overview, {})).approvals).toBe(false);
  });

  test("an editor can't change it, and turning it on needs the company's own Business", async () => {
    const t = backend();
    const owner = await person(t, "owner@example.com");
    const biz = await company(t, owner.userId, "Agency", "business");
    const pro = await company(t, owner.userId, "Studio", "pro");
    const editor = await person(t, "editor@example.com");
    await memberOf(t, owner.userId, biz, editor.userId, "editor");
    await expect(editor.as.mutation(api.approvals.setEnabled, { enabled: true })).rejects.toThrow(/owner and admins/);

    // The owner's best plan is Business, but the Pro company does not get approvals.
    await t.run((ctx) => ctx.db.patch(owner.userId, { space: pro } as never));
    await expect(owner.as.mutation(api.approvals.setEnabled, { enabled: true })).rejects.toThrow(/part of Business/);
  });
});

describe("data retention", () => {
  const old = Date.now() - 100 * 86_400_000;

  test("only the Business company's forms are erased", async () => {
    const t = backend();
    const owner = await person(t, "owner@example.com");
    await t.run((ctx) => ctx.db.patch(owner.userId, { retentionDays: 30 } as never));
    const biz = await company(t, owner.userId, "Agency", "business");
    const pro = await company(t, owner.userId, "Studio", "pro");
    const bizForm = await form(t, owner.userId, { brand: biz });
    const proForm = await form(t, owner.userId, { brand: pro });
    const meForm = await form(t, owner.userId);
    const gone = await response(t, bizForm, owner.userId, { submittedAt: old });
    const fresh = await response(t, bizForm, owner.userId, { submittedAt: Date.now() });
    const keptPro = await response(t, proForm, owner.userId, { submittedAt: old });
    const keptMe = await response(t, meForm, owner.userId, { submittedAt: old });

    await t.mutation(internal.controls.applyRetention, {});
    const [a, b, c, d] = await t.run((ctx) => Promise.all([gone, fresh, keptPro, keptMe].map((id) => ctx.db.get(id))));
    expect(a).toBeNull();
    expect(b).not.toBeNull();
    expect(c).not.toBeNull();
    expect(d).not.toBeNull();
  });

  test("every account is reached, past the first page and past the budget", async () => {
    vi.useFakeTimers();
    const t = backend();
    const accounts = RETENTION_PAGE + 5;
    const ids: Id<"responses">[] = [];
    for (let i = 0; i < accounts; i++) {
      const owner = await person(t, `owner${i}@example.com`);
      await t.run((ctx) =>
        ctx.db.patch(owner.userId, { retentionDays: 30, planComp: "business" } as never),
      );
      const f = await form(t, owner.userId);
      ids.push(await response(t, f, owner.userId, { submittedAt: old }));
    }
    // One account with more old responses than a single run may erase.
    const big = await person(t, "big@example.com");
    await t.run((ctx) => ctx.db.patch(big.userId, { retentionDays: 30, planComp: "business" } as never));
    const bigForm = await form(t, big.userId);
    await t.run(async (ctx) => {
      for (let i = 0; i < RETENTION_BUDGET + 10; i++) {
        await ctx.db.insert("responses", {
          formId: bigForm,
          ownerId: big.userId,
          submittedAt: old,
          partial: false,
          answeredCount: 0,
          totalCount: 0,
          answers: [],
          status: "new",
        } as never);
      }
    });

    await t.mutation(internal.controls.applyRetention, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const left = await t.run(async (ctx) => {
      const rest = await Promise.all(ids.map((id) => ctx.db.get(id)));
      const bigLeft = await ctx.db
        .query("responses")
        .withIndex("by_form_submitted", (q) => q.eq("formId", bigForm))
        .collect();
      return { rest: rest.filter(Boolean).length, big: bigLeft.length };
    });
    expect(left).toEqual({ rest: 0, big: 0 });
  });
});

describe("after a downgrade", () => {
  test("a connection can't be switched back on or tried, and can still be switched off", async () => {
    const t = backend();
    const owner = await person(t, "owner@example.com");
    await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "core", planStatus: "active" } as never));
    const formId = await form(t, owner.userId);
    const connectionId = await t.run((ctx) =>
      ctx.db.insert("connections", {
        formId,
        ownerId: owner.userId,
        kind: "webhook",
        url: "https://example.com/hook",
        enabled: false,
        createdAt: Date.now(),
      } as never),
    );
    await owner.as.mutation(api.connections.setEnabled, { connectionId, enabled: true });

    await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "free", planStatus: undefined } as never));
    await expect(owner.as.mutation(api.connections.setEnabled, { connectionId, enabled: true })).rejects.toThrow(/part of/);
    await expect(owner.as.action(api.connections.test, { connectionId })).rejects.toThrow(/part of/);
    await owner.as.mutation(api.connections.setEnabled, { connectionId, enabled: false });
    expect((await t.run((ctx) => ctx.db.get(connectionId)))!.enabled).toBe(false);
  });

  test("shared templates leave the team's list, and come back with the plan", async () => {
    const t = backend();
    const owner = await person(t, "owner@example.com");
    const biz = await company(t, owner.userId, "Agency", "business");
    const member = await person(t, "member@example.com");
    await memberOf(t, owner.userId, biz, member.userId, "editor");
    await t.run((ctx) =>
      ctx.db.insert("templates", {
        ownerId: owner.userId,
        slug: "team-intake",
        name: "Team intake",
        topic: "Work",
        blurb: "Ours",
        blocks: [],
        shared: true,
        createdAt: Date.now(),
      }),
    );
    const shared = async () => (await member.as.query(api.templates.list, {})).filter((x) => x.shared).map((x) => x.name);
    expect(await shared()).toEqual(["Team intake"]);

    await t.run((ctx) => ctx.db.patch(biz, { plan: "pro" }));
    expect(await shared()).toEqual([]);
    await t.run((ctx) => ctx.db.patch(biz, { plan: "business" }));
    expect(await shared()).toEqual(["Team intake"]);
  });
});

describe("priority support", () => {
  test("a member of a Business company gets it, not only its owner", async () => {
    const t = backend();
    const owner = await person(t, "owner@example.com");
    const biz = await company(t, owner.userId, "Agency", "business");
    const member = await person(t, "member@example.com");
    const outsider = await person(t, "outsider@example.com");
    await memberOf(t, owner.userId, biz, member.userId, "editor");

    expect((await member.as.query(api.support.mine, {})).priority).toBe(true);
    const ticket = await member.as.mutation(api.support.open, { subject: "Help", body: "Something is off with a form." });
    expect((await t.run((ctx) => ctx.db.get(ticket)))!.priority).toBe(true);

    expect((await outsider.as.query(api.support.mine, {})).priority).toBe(false);
  });
});

describe("Free's AI build default", () => {
  test("the meter and the console both fall back to the plan list", async () => {
    const t = backend();
    const who = await person(t, "free@example.com");
    expect(await t.run(async (ctx) => (await poolOf(ctx, personalSpace(who.userId))).pool.builds)).toBe(PLANS.free.ai.builds);

    const staff = await person(t, "staff@example.com");
    await makeStaff(t, staff);
    const stats = (await staff.as.query(api.admin.overview, {})) as unknown as { aiDefault: number };
    expect(stats.aiDefault).toBe(PLANS.free.ai.builds);
  });
});
