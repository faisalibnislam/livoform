import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { BUILTIN_TEMPLATES, builtinTemplate, type BuiltinTemplate } from "../model/builtinTemplates";
import { applyLogic, ruleMatches, type Condition, type LogicContext } from "../model/logicEval";
import { markAll } from "../model/quiz";
import { computeAll } from "../model/calc";
import { takesPayment } from "../payments";
import { queueReply } from "../model/aiReply";
import { ruleNeeds } from "../model/templateSetup";
import { backend, person, response, type Backend } from "./fixtures.helpers";

/**
 * A form made from a template comes with what the template promises: its
 * rules pointed at its own questions and working, a quiz that marks, a
 * payment with a price, and AI replies, switched on only where the plan has
 * them. On Core there is no AI, so nothing a template carries calls it.
 */

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("AUTH_RESEND_KEY", "");
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

type Plan = "free" | "core" | "pro";

async function owner(t: Backend, plan: Plan) {
  const who = await person(t, `${plan}-${Math.random().toString(36).slice(2, 7)}@example.com`);
  if (plan !== "free") await t.run((ctx) => ctx.db.patch(who.userId, { plan, planStatus: "active" } as never));
  return who;
}

async function made(t: Backend, as: Awaited<ReturnType<typeof owner>>["as"], slug: string) {
  const formId = await as.mutation(api.forms.create, { templateSlug: slug });
  return t.run(async (ctx) => {
    const form = (await ctx.db.get(formId))!;
    const blocks = (await ctx.db.query("blocks").withIndex("by_form_order", (q) => q.eq("formId", formId)).collect()).sort((a, b) => a.order - b.order);
    const rules = (await ctx.db.query("logicRules").withIndex("by_form", (q) => q.eq("formId", formId)).collect()).sort((a, b) => a.order - b.order);
    return { formId, form, blocks, rules };
  });
}

const withLogic = BUILTIN_TEMPLATES.filter((t) => t.logic?.length);
const quizzes = BUILTIN_TEMPLATES.filter((t) => t.quiz);
const paid = BUILTIN_TEMPLATES.filter((t) => t.payment);
const replying = BUILTIN_TEMPLATES.filter((t) => t.aiReply);

test("the library has templates of every kind", () => {
  expect(withLogic.length).toBeGreaterThanOrEqual(60);
  expect(quizzes.length).toBeGreaterThanOrEqual(2);
  expect(paid.length).toBeGreaterThanOrEqual(10);
  expect(BUILTIN_TEMPLATES.filter((t) => t.calc?.length).length).toBeGreaterThanOrEqual(10);
  expect(replying.length).toBeGreaterThanOrEqual(15);
});

/** Answers that make every condition of a rule hold, or null when it reads a calculation. */
function answersFor(rule: Doc<"logicRules">, blocks: Doc<"blocks">[]): LogicContext | null {
  const conditions: Condition[] = [...rule.conditions, ...(rule.groups ?? []).flatMap((g) => g.conditions)];
  const ctx: LogicContext = { answers: {}, ai: {}, types: Object.fromEntries(blocks.map((b) => [b._id, b.type])) };
  for (const c of conditions) {
    if (c.source === "calc") return null;
    if (c.source === "ai") {
      ctx.ai![c.id!] = c.operator !== "no";
      continue;
    }
    const v = c.value ?? "";
    const n = Number(v);
    const value: Record<string, string> = {
      is: v.split("|")[0]!,
      "any-of": v.split("|")[0]!,
      yes: "Yes",
      no: "No",
      contains: v,
      "starts-with": v,
      "ends-with": v,
      "email-domain": `someone@${v.replace(/^@/, "")}`,
      "is-not-empty": "Something",
      "at-least": v,
      "at-most": v,
      equals: v,
      greater: String(n + 1),
      less: String(n - 1),
      between: v,
      on: v,
      before: "2000-01-01",
      after: "2999-01-01",
    };
    if (!(c.operator in value)) return null;
    const b = blocks.find((x) => x._id === c.blockId)!;
    const given = value[c.operator]!;
    ctx.answers[c.blockId!] = b.type === "multi-choice" ? { values: [given] } : { value: given };
  }
  return ctx;
}

describe("on Pro, every template is set up in full", () => {
  test.each(BUILTIN_TEMPLATES.map((t) => [t.slug, t] as const))("%s", async (slug, tpl) => {
    const t = backend();
    const pro = await owner(t, "pro");
    const { form, blocks, rules } = await made(t, pro.as, slug);

    expect(blocks).toHaveLength(tpl.blocks.length);
    expect(blocks.map((b) => b.title ?? b.pageName)).toEqual(tpl.blocks.map((b) => (b.kind === "field" ? b.title : b.pageName)));
    expect(form.questionCount).toBe(tpl.blocks.filter((b) => b.kind === "field").length);

    expect(rules).toHaveLength(tpl.logic?.length ?? 0);
    const ids = new Set(blocks.map((b) => b._id as string));
    for (const r of rules) {
      expect(r.enabled, r.name).toBe(true);
      if (r.targetId) expect(ids.has(r.targetId), r.name).toBe(true);
      for (const c of r.conditions) if (c.source !== "calc") expect(ids.has(c.blockId!), r.name).toBe(true);
      // Each rule fires on the answers it is written for.
      const answers = answersFor(r, blocks);
      if (answers) expect(ruleMatches(r, answers), r.name).toBe(true);
    }

    expect(form.quiz?.enabled ?? false).toBe(!!tpl.quiz);
    expect(form.payment?.enabled ?? false).toBe(!!tpl.payment);
    expect(form.aiReply?.enabled ?? false).toBe(!!tpl.aiReply);
    expect(form.aiClassify ?? false).toBe(!!tpl.aiClassify);
    expect(form.calc ?? []).toEqual(tpl.calc ?? []);
    if (tpl.payment?.quantity?.q) expect(ids.has(form.payment!.quantity!.blockId!)).toBe(true);
  });
});

describe("what a template's logic does", () => {
  test("a show rule keeps its question hidden until it is answered for", async () => {
    const t = backend();
    const me = await owner(t, "free");
    let checked = 0;
    for (const tpl of withLogic) {
      const { blocks, rules } = await made(t, me.as, tpl.slug);
      for (const r of rules.filter((x) => x.action === "show" && x.enabled)) {
        const answers = answersFor(r, blocks);
        if (!answers) continue;
        expect(applyLogic([r], { answers: {}, ai: {}, types: answers.types }).hidden.has(r.targetId!), `${tpl.slug}: ${r.name}`).toBe(true);
        expect(applyLogic([r], answers).hidden.has(r.targetId!), `${tpl.slug}: ${r.name}`).toBe(false);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(10);
  });

  test("client onboarding skips the brand questions for a returning client", async () => {
    const t = backend();
    const me = await owner(t, "free");
    const { blocks, rules } = await made(t, me.as, "client-onboarding");
    const returning = blocks.find((b) => b.title === "Have we worked together before?")!;
    const yes = applyLogic(rules, { answers: { [returning._id]: { value: "Yes" } } });
    const no = applyLogic(rules, { answers: { [returning._id]: { value: "No" } } });
    const brand = blocks.filter((b) => /brand/i.test(b.title ?? "")).map((b) => b._id as string);
    expect(brand.length).toBeGreaterThan(0);
    const skipped = (o: ReturnType<typeof applyLogic>) =>
      brand.every((id) => o.hidden.has(id)) || o.jumps.length > 0;
    expect(skipped(yes)).toBe(true);
    expect(skipped(no)).toBe(false);
  });
});

describe("on Free and Core, what the plan lacks arrives switched off", () => {
  test.each(["free", "core"] as const)("on %s", async (plan) => {
    const t = backend();
    const me = await owner(t, plan);
    const core = plan === "core";
    const sample = [...new Set([...withLogic.slice(0, 20), ...quizzes, ...paid, ...replying.slice(0, 10)])];
    for (const tpl of sample) {
      const { form, rules } = await made(t, me.as, tpl.slug);
      if (tpl.quiz) expect(form.quiz?.enabled, tpl.slug).toBe(core);
      if (tpl.payment) expect(form.payment?.enabled, tpl.slug).toBe(core);
      // No AI on either: written and ready, but off.
      if (tpl.aiReply) {
        expect(form.aiReply?.enabled, tpl.slug).toBe(false);
        expect(form.aiReply?.prompt, tpl.slug).toBe(tpl.aiReply.prompt);
      }
      expect(form.aiClassify, tpl.slug).toBeUndefined();
      for (const [i, r] of rules.entries()) {
        const needs = ruleNeeds(tpl.logic![i]!);
        const allowed = needs.every((f) => (f === "logic.ai" ? false : core));
        expect(r.enabled, `${tpl.slug}: ${r.name}`).toBe(allowed);
      }
    }
  });

  test("an AI reply never runs on Core", async () => {
    const t = backend();
    const me = await owner(t, "core");
    const tpl = replying[0]!;
    const { formId, form } = await made(t, me.as, tpl.slug);
    const responseId = await response(t, formId, me.userId);
    await t.run(async (ctx) => {
      // Even switched on by hand, Core has no AI to write it.
      await ctx.db.patch(formId, { aiReply: { ...form.aiReply!, enabled: true } });
      expect(await queueReply(ctx, (await ctx.db.get(formId))!, responseId)).toBe(false);
      expect((await ctx.db.get(responseId))!.aiReply).toBeUndefined();
    });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("quizzes mark and payments charge", () => {
  test.each(quizzes.map((q) => [q.slug, q] as const))("%s marks the right answers right", async (slug) => {
    const t = backend();
    const me = await owner(t, "core");
    const { form, blocks } = await made(t, me.as, slug);
    const keyed = blocks.filter((b) => b.answerKey?.length);
    const right = keyed.map((b) => (b.type === "multi-choice" ? { blockId: b._id, values: b.answerKey! } : { blockId: b._id, value: b.answerKey![0]! }));
    const all = markAll(blocks, right, form.quiz?.passMark);
    expect(all.score).toBe(keyed.reduce((n, b) => n + (b.marks ?? 1), 0));
    expect(all.pending === 0 ? all.passed ?? true : true).toBe(true);
    const wrong = markAll(blocks, [], form.quiz?.passMark);
    expect(wrong.score).toBe(0);
  });

  test.each(paid.map((p) => [p.slug, p] as const))("%s asks for a payment once Stripe is connected", async (slug, tpl) => {
    const t = backend();
    const me = await owner(t, "core");
    const { formId, blocks } = await made(t, me.as, slug);
    expect(await t.run(async (ctx) => takesPayment(ctx, (await ctx.db.get(formId))!))).toBeNull();
    await t.run((ctx) => ctx.db.insert("paymentAccounts", { ownerId: me.userId, key: "rk_test_abcdefghijklmnop", live: false, addedAt: Date.now() }));
    const pay = await t.run(async (ctx) => takesPayment(ctx, (await ctx.db.get(formId))!));
    expect(pay?.currency).toBe(tpl.payment!.currency);
    if (tpl.payment!.fromCalc) {
      // Two of everything, and the first option of every choice, comes to a number.
      const answers = Object.fromEntries(
        blocks.map((b) => [b._id, b.type === "multi-choice" ? { values: [b.options![0]!] } : { value: b.options?.[0] ?? (b.type === "yes-no" ? "Yes" : "2") }]),
      );
      const results = computeAll(tpl.calc!, blocks.map((b) => ({ ...b, _id: b._id as string })), answers);
      expect(typeof results[tpl.payment!.fromCalc]).toBe("number");
    } else if (tpl.payment!.amount) {
      expect(pay?.amount).toBeGreaterThan(0);
    }
  });
});

test("a saved template's logic still travels with it", async () => {
  const t = backend();
  const me = await owner(t, "free");
  const tpl = withLogic[0] as BuiltinTemplate;
  const { formId, rules } = await made(t, me.as, tpl.slug);
  const savedId = await me.as.mutation(api.templates.saveFrom, { formId });
  const slug = await t.run(async (ctx) => (await ctx.db.get(savedId as Id<"templates">))!.slug);
  const again = await made(t, me.as, slug);
  expect(again.rules.map((r) => r.name)).toEqual(rules.map((r) => r.name));
  expect(builtinTemplate(slug)).toBeNull();
});
