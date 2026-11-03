import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { redactCore } from "../adminAsk";
import { backend, form, makeStaff, person, response, type Backend } from "./fixtures.helpers";

/**
 * Core promises no AI at all: nothing of a Core company's is ever sent to an
 * AI model. And a form's features follow its own company's plan, never the
 * owner's best plan across companies.
 */

const geminiCalls = () =>
  (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.filter(([url]) => String(url).includes("generativelanguage"));
const sentText = () => geminiCalls().map(([, init]) => String((init as RequestInit | undefined)?.body ?? "")).join("\n");

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("AUTH_RESEND_KEY", "");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"rules":[],"note":"none"}' }] } }],
          usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 5 },
        }),
        { status: 200 },
      ),
    ),
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function onPlan(t: Backend, email: string, plan: "core" | "pro") {
  const who = await person(t, email);
  await t.run((ctx) => ctx.db.patch(who.userId, { plan, planStatus: "active" }));
  return who;
}

/** A company with its own plan, owned by someone. */
async function company(t: Backend, ownerId: Id<"users">, plan: "free" | "core" | "pro", name = "Acme") {
  return await t.run((ctx) =>
    ctx.db.insert("companies", { ownerId, name, handle: name.toLowerCase(), plan, planStatus: "active" } as never),
  );
}

async function questions(t: Backend, who: Awaited<ReturnType<typeof person>>, formId: Id<"forms">) {
  await who.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Budget" });
  await who.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Where did you hear of us" });
}

test("describe a rule is refused on Core, and nothing goes to the model", async () => {
  const t = backend();
  const core = await onPlan(t, "core@example.com", "core");
  const formId = await form(t, core.userId, { status: "draft" });
  await questions(t, core, formId);
  await expect(core.as.action(api.aiLogic.describe, { formId, text: "If the budget is big, skip ahead" })).rejects.toThrow(/Core/);
  expect(geminiCalls()).toHaveLength(0);
  expect((await core.as.query(api.forms.get, { formId }))?.aiOn).toBe(false);
});

test("describe a rule follows the form's company, not the owner's best plan", async () => {
  const t = backend();
  const owner = await onPlan(t, "pro@example.com", "pro");
  const coreCo = await company(t, owner.userId, "core");
  const coreForm = await form(t, owner.userId, { status: "draft", brand: coreCo, title: "Core company form" });
  await questions(t, owner, coreForm);
  await expect(owner.as.action(api.aiLogic.describe, { formId: coreForm, text: "If the budget is big, skip ahead" })).rejects.toThrow(/Core/);
  expect(geminiCalls()).toHaveLength(0);

  // The same person's form in their Pro company is fine.
  const proForm = await form(t, owner.userId, { status: "draft" });
  await questions(t, owner, proForm);
  await owner.as.action(api.aiLogic.describe, { formId: proForm, text: "If the budget is big, skip ahead" });
  expect(geminiCalls().length).toBeGreaterThan(0);
  expect((await owner.as.query(api.forms.get, { formId: proForm }))?.aiOn).toBe(true);
});

test("search by meaning is refused on Core, in one form and across forms, and is not offered", async () => {
  const t = backend();
  const core = await onPlan(t, "core@example.com", "core");
  const formId = await form(t, core.userId, { semantic: true });
  await expect(core.as.action(api.semantic.search, { formId, query: "refunds" })).rejects.toThrow(/Core/);
  await expect(core.as.action(api.semantic.search, { query: "refunds" })).rejects.toThrow(/Core/);
  expect(await core.as.query(api.semantic.available, { formId })).toBe(false);
  expect(await core.as.query(api.semantic.available, {})).toBe(false);
  expect(geminiCalls()).toHaveLength(0);
});

test("a form downgraded from Pro to Core stops sending its answers to be indexed", async () => {
  const t = backend();
  const owner = await onPlan(t, "was-pro@example.com", "core");
  const formId = await form(t, owner.userId, { semantic: true });
  const said = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "long-text", title: "What happened?" });
  const r = await response(t, formId, owner.userId, { answers: [{ blockId: said, question: "What happened?", value: "I want my money back" }] });
  await t.action(internal.semantic.index, { responseIds: [r] });
  expect(geminiCalls()).toHaveLength(0);
});

test("Livoform AI across forms refuses a Core company, even with a Pro form open", async () => {
  const t = backend();
  const owner = await onPlan(t, "pro@example.com", "pro");
  const coreCo = await company(t, owner.userId, "core");
  const proForm = await form(t, owner.userId, { title: "Pro form" });
  for (const title of ["Core one", "Core two"]) {
    const f = await form(t, owner.userId, { brand: coreCo, title, responsesCount: 1 });
    const said = await owner.as.mutation(api.blocks.add, { formId: f, kind: "field", type: "long-text", title: "Say" });
    await response(t, f, owner.userId, { answers: [{ blockId: said, question: "Say", value: "secret core answer" }] });
  }
  // Working in the Core company.
  await t.run((ctx) => ctx.db.patch(owner.userId, { space: coreCo }));
  expect(await owner.as.query(internal.ai.acrossForms, {})).toEqual({ core: true, forms: [] });

  const out = await owner.as.action(api.ai.run, { text: "What do people say across all my forms?", formId: proForm });
  expect(out).toMatchObject({ kind: "say", text: expect.stringMatching(/Core/) });
  expect(sentText()).not.toContain("secret core answer");
  expect(sentText()).not.toContain("Core one");
});

test("Livoform AI refuses to attach a form whose company is on Core", async () => {
  const t = backend();
  const owner = await onPlan(t, "pro@example.com", "pro");
  const coreCo = await company(t, owner.userId, "core");
  const coreForm = await form(t, owner.userId, { brand: coreCo, title: "Core shape" });
  await expect(
    owner.as.action(api.ai.run, {
      text: "Make a form like this one",
      attach: { kind: "form", label: "Core shape", formId: coreForm },
    }),
  ).rejects.toThrow(/Core/);
  expect(sentText()).not.toContain("Core shape");
});

test("Core can add a language and type its translation by hand", async () => {
  const t = backend();
  const core = await onPlan(t, "core@example.com", "core");
  const formId = await form(t, core.userId, { status: "draft" });
  const q = await core.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Name" });
  await core.as.mutation(api.translations.setLanguages, { formId, languages: ["es"] });
  // An empty translation is there to type into, before any AI or text.
  let data = await core.as.query(api.translations.forForm, { formId });
  expect(data.languages).toEqual(["es"]);
  expect(data.translations).toMatchObject([{ lang: "es", blocks: [] }]);
  await core.as.mutation(api.translations.setText, { formId, lang: "es", blockId: q, field: "title", value: "Nombre" });
  await core.as.mutation(api.translations.setText, { formId, lang: "es", field: "thanksTitle", value: "Gracias" });
  data = await core.as.query(api.translations.forForm, { formId });
  expect(data.translations[0]).toMatchObject({ lang: "es", blocks: [{ blockId: q, title: "Nombre" }], screens: { thanksTitle: "Gracias" } });
  expect(geminiCalls()).toHaveLength(0);
});

test("the logic gate follows the form's company, not the owner's best plan", async () => {
  const t = backend();
  const owner = await onPlan(t, "pro@example.com", "pro");
  const freeCo = await company(t, owner.userId, "free", "Freebie");
  const onFree = await form(t, owner.userId, { status: "draft", brand: freeCo });
  const onPro = await form(t, owner.userId, { status: "draft" });
  const aiCondition = (blockId: Id<"blocks">) => [{ source: "ai" as const, blockId, operator: "yes", value: "Is this angry?" }];

  const freeQ = await owner.as.mutation(api.blocks.add, { formId: onFree, kind: "field", type: "long-text", title: "Tell us" });
  const freeT = await owner.as.mutation(api.blocks.add, { formId: onFree, kind: "field", type: "short-text", title: "Phone" });
  await expect(
    owner.as.mutation(api.logic.add, { formId: onFree, action: "show", targetId: freeT, conditions: aiCondition(freeQ) }),
  ).rejects.toThrow(/part of/);

  const proQ = await owner.as.mutation(api.blocks.add, { formId: onPro, kind: "field", type: "long-text", title: "Tell us" });
  const proT = await owner.as.mutation(api.blocks.add, { formId: onPro, kind: "field", type: "short-text", title: "Phone" });
  await owner.as.mutation(api.logic.add, { formId: onPro, action: "show", targetId: proT, conditions: aiCondition(proQ) });
});

test("the console's AI never sends a Core company's details", async () => {
  const t = backend();
  const staff = await person(t, "staff@example.com");
  await makeStaff(t, staff);
  const core = await onPlan(t, "core-owner@example.com", "core");
  await form(t, core.userId, { title: "Secret Core Survey" });
  await onPlan(t, "pro-owner@example.com", "pro");

  const marks = await t.query(internal.adminAsk.coreMarks, {});
  expect(marks).toEqual(expect.arrayContaining(["core-owner@example.com", "Secret Core Survey"]));
  expect(marks).not.toContain("pro-owner@example.com");
  expect(redactCore("core-owner@example.com used 3 builds", marks!)).toEqual({ text: "[Core account] used 3 builds", found: true });

  const page = "Users: core-owner@example.com (Secret Core Survey), pro-owner@example.com";
  await staff.as.action(api.adminAsk.ask, { text: "Who is on this page?", section: "users", page });
  expect(sentText()).toContain("pro-owner@example.com");
  expect(sentText()).not.toContain("core-owner@example.com");
  expect(sentText()).not.toContain("Secret Core Survey");

  // Where customers' own words show, a Core company on the page means nothing is sent.
  const before = geminiCalls().length;
  const reply = await staff.as.action(api.adminAsk.ask, { text: "Summarise", section: "moderation", page });
  expect(reply).toMatch(/Core/);
  expect(geminiCalls().length).toBe(before);
});
