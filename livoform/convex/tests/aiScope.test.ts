import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { draftAsJson, toDraft, type DraftField, type RawDraft } from "../model/aiForms";
import { aiIntent, looksEnglish, screenIntent } from "../model/aiIntent";
import { backend, form, person, makeStaff } from "./fixtures.helpers";

/** What the model sends back, with the empty values it is asked to fill in. */
const q = (over: Record<string, unknown>) => ({
  kind: "question",
  type: "short-text",
  title: "A question?",
  help: "",
  required: false,
  options: [],
  rows: [],
  key: "",
  points: [],
  correct: [],
  ...over,
});

const raw = (over: Partial<RawDraft> = {}): RawDraft => ({
  title: "Lead intake",
  items: [
    q({ type: "single-choice", title: "Company size?", options: ["1-10", "11-50", "51+"], key: "Company Size", points: [1, 3, 5] }),
    q({ type: "single-choice", title: "Budget?", options: ["Under 5k", "5k to 20k", "Over 20k"], key: "budget", points: [0, 2, 4] }),
    q({ type: "matrix", title: "Rate us on each", options: ["Poor", "Good", "Great"], rows: ["Speed", "Price"] }),
    q({ type: "ranking", title: "Order what matters", options: ["Price", "Speed", "Support"] }),
    q({ type: "nps", title: "How likely are you to recommend us?" }),
    q({ type: "hidden", title: "Where they came from", key: "", required: true }),
    { kind: "content", type: "statement", title: "Almost done.", help: "" },
    { kind: "content", type: "video", title: "Watch first", videoUrl: "https://example.com/clip.mp4" },
    q({ type: "long-text", title: "Anything else?" }),
  ],
  rules: [
    { name: "Big teams skip ahead", when: "Company size?", operator: "is", value: "51+", action: "jump", target: "Anything else?", ending: "" },
    { name: "Small budgets", when: "Budget?", operator: "is", value: "Under 5k", action: "ending", target: "", ending: "Not a fit" },
    { name: "Backwards", when: "Budget?", operator: "is", value: "Under 5k", action: "jump", target: "Company size?", ending: "" },
  ],
  endings: [{ name: "not_a_fit", title: "Thanks for asking", message: "We are not the right fit for this one." }],
  calculations: [
    { name: "Lead Score", formula: "company_size + budget" },
    { name: "broken", formula: "budget + nonsense" },
  ],
  ...over,
});

const fieldsOf = (items: ReturnType<typeof toDraft>) => items!.draft.items.filter((i): i is DraftField => i.kind === "field");

test("Livoform AI builds with grids, ordering, NPS, hidden values and content", () => {
  const d = toDraft(raw())!.draft;
  const f = fieldsOf(toDraft(raw()));
  expect(f.map((i) => i.type)).toEqual(["single-choice", "single-choice", "matrix", "ranking", "scale", "hidden", "long-text"]);
  expect(f[2]).toMatchObject({ options: ["Poor", "Good", "Great"], rows: ["Speed", "Price"] });
  expect(f[4]).toMatchObject({ nps: true });
  // A hidden value is never required, and always has a key.
  expect(f[5]).toMatchObject({ required: false, key: "where_they_came" });
  expect(d.items.filter((i) => i.kind === "content")).toEqual([{ kind: "content", type: "statement", title: "Almost done." }]);
});

test("a video needs a link that can be embedded", () => {
  const d = toDraft(raw({ items: [q({}), { kind: "content", type: "video", title: "Watch", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }] }))!.draft;
  expect(d.items[1]).toMatchObject({ kind: "content", type: "video" });
});

test("a grid of one row becomes a single choice", () => {
  const f = fieldsOf(toDraft(raw({ items: [q({ type: "matrix", title: "Rate it", options: ["Bad", "Good"], rows: ["Only"] })] })));
  expect(f[0]).toMatchObject({ type: "single-choice", options: ["Bad", "Good"] });
  expect(f[0]!.rows).toBeUndefined();
});

test("the API and imports keep to the spec types", () => {
  const d = toDraft(raw(), { verbatim: true })!.draft;
  expect(d.items.some((i) => i.kind === "content")).toBe(false);
  expect(fieldsOf({ draft: d, note: "" }).map((i) => i.type)).toEqual([
    "single-choice",
    "single-choice",
    "short-text",
    "short-text",
    "short-text",
    "short-text",
    "long-text",
  ]);
  expect(d.endings).toBeUndefined();
  expect(d.calc).toBeUndefined();
});

test("points, keys and calculations are checked", () => {
  const d = toDraft(raw())!.draft;
  const f = fieldsOf(toDraft(raw()));
  expect(f[0]).toMatchObject({ key: "company_size", points: [1, 3, 5] });
  // A calculation that reads a key nobody has is left out.
  expect(d.calc).toEqual([{ name: "lead_score", formula: "company_size + budget" }]);
  const uneven = fieldsOf(toDraft(raw({ items: [q({ type: "single-choice", title: "Pick", options: ["A", "B"], points: [1] })] })));
  expect(uneven[0]!.points).toBeUndefined();
});

test("jumps go forward, and an ending rule names a real ending", () => {
  const d = toDraft(raw())!.draft;
  expect(d.endings).toEqual([{ id: "e_not_a_fit", name: "Not a fit", title: "Thanks for asking", message: "We are not the right fit for this one." }]);
  expect(d.rules.map((r) => [r.action, r.target ?? null, r.ending ?? null])).toEqual([
    ["jump", 7, null],
    ["ending", null, "e_not_a_fit"],
  ]);
  const missing = toDraft(raw({ endings: [] }))!.draft;
  expect(missing.rules.map((r) => r.action)).toEqual(["jump"]);
});

test("a quiz keeps right answers only when it is a quiz", () => {
  const items = [q({ type: "single-choice", title: "Capital of France?", options: ["Paris", "Lyon"], correct: ["paris"] })];
  const quiz = toDraft(raw({ items, quiz: true, passMark: 70, rules: [], calculations: [] }))!.draft;
  expect(fieldsOf({ draft: quiz, note: "" })[0]!.correct).toEqual(["Paris"]);
  expect(quiz.quiz).toEqual({ passMark: 70 });
  const survey = toDraft(raw({ items, quiz: false, rules: [], calculations: [] }))!.draft;
  expect(fieldsOf({ draft: survey, note: "" })[0]!.correct).toBeUndefined();
  expect(survey.quiz).toBeUndefined();
});

test("a draft survives the round trip through the browser", () => {
  const d = toDraft(raw())!.draft;
  expect(toDraft(JSON.parse(draftAsJson(d)))!.draft).toEqual(d);
});

test("questions across several forms are routed on their own", () => {
  const ctx = { hasForm: false, hasDraft: false };
  expect(aiIntent("Across my event forms, what do people complain about most?", ctx)).toBe("across");
  expect(aiIntent("What are people saying in all my forms?", ctx)).toBe("across");
  expect(aiIntent("Add a consent question to every form", { hasForm: true, hasDraft: false })).not.toBe("across");
});

test("English is routed by keywords, anything else by the model", () => {
  expect(looksEnglish("Make a booking form for my studio")).toBe(true);
  expect(looksEnglish("hi")).toBe(true);
  expect(looksEnglish("Crea un formulario de inscripción para un evento")).toBe(false);
  expect(looksEnglish("একটি ইভেন্ট রেজিস্ট্রেশন ফর্ম বানাও")).toBe(false);
});

test("what a plan does not include is left out of the saved form", async () => {
  const t = backend();
  const free = await person(t, "free@example.com");
  const business = await person(t, "biz@example.com");
  await t.run((ctx) => ctx.db.patch(business.userId, { planComp: "business" }));
  const draft = toDraft(raw({ quiz: true, items: [...raw().items!, q({ type: "single-choice", title: "Two plus two?", options: ["3", "4"], correct: ["4"] })] }))!.draft;

  const read = (formId: Awaited<ReturnType<typeof free.as.mutation<typeof api.ai.commit>>>) =>
    t.run(async (ctx) => ({
      form: (await ctx.db.get(formId))!,
      blocks: await ctx.db.query("blocks").withIndex("by_form_order", (x) => x.eq("formId", formId)).collect(),
      rules: await ctx.db.query("logicRules").collect(),
    }));

  const onFree = await read(await free.as.mutation(api.ai.commit, { draft }));
  // Hidden fields are on every plan.
  expect(onFree.blocks.find((b) => b.type === "hidden")).toMatchObject({ key: "where_they_came" });
  expect(onFree.blocks.some((b) => b.scores)).toBe(false);
  expect(onFree.form.endings).toBeUndefined();
  expect(onFree.form.calc).toBeUndefined();
  expect(onFree.form.quiz).toBeUndefined();
  // The jump still lands on the right question though other things were left out.
  const jump = onFree.rules.find((r) => r.formId === onFree.form._id && r.action === "jump")!;
  expect(onFree.blocks.find((b) => b._id === jump.targetId)?.title).toBe("Anything else?");
  expect(onFree.blocks.find((b) => b.type === "scale")).toMatchObject({ nps: true, scaleMin: 0, scaleMax: 10 });
  expect(onFree.blocks.find((b) => b.type === "matrix")).toMatchObject({ rows: ["Speed", "Price"] });

  const onBusiness = await read(await business.as.mutation(api.ai.commit, { draft }));
  expect(onBusiness.blocks.find((b) => b.type === "hidden")).toMatchObject({ key: "where_they_came" });
  expect(onBusiness.blocks.find((b) => b.key === "company_size")!.scores).toEqual([1, 3, 5]);
  expect(onBusiness.form.endings?.map((e) => e.id)).toEqual(["e_not_a_fit"]);
  expect(onBusiness.form.calc).toEqual([{ name: "lead_score", formula: "company_size + budget" }]);
  expect(onBusiness.form.quiz).toMatchObject({ enabled: true, results: "instant" });
  expect(onBusiness.blocks.find((b) => b.title === "Two plus two?")).toMatchObject({ answerKey: ["4"], marks: 1 });
  const ending = onBusiness.rules.find((r) => r.formId === onBusiness.form._id && r.action === "ending")!;
  expect(ending.endingId).toBe("e_not_a_fit");
});

test("with the page in view, what the page can answer or do goes to it", () => {
  const on = { hasForm: true, acts: true };
  expect(screenIntent("Tag Tom's response as VIP", aiIntent("Tag Tom's response as VIP", { hasForm: true, hasDraft: false }), on)).toBe("screen");
  expect(screenIntent("hello", "chat", { hasForm: false, acts: false })).toBe("screen");
  // Away from a form, reading responses means reading the page.
  expect(screenIntent("how many responses do I have?", "insight", { hasForm: false, acts: false })).toBe("screen");
  expect(screenIntent("what do the responses say?", "insight", on)).toBe("insight");
  // Building and editing forms keep their own jobs.
  expect(screenIntent("Add a question about budget", "append", on)).toBe("append");
  expect(screenIntent("Make a booking form", "create", on)).toBe("create");
});

test("Livoform AI in the console is staff-only, and every question is audited", async () => {
  const t = backend();
  const customer = await person(t, "customer@example.com");
  const staff = await person(t, "staff@example.com");
  await makeStaff(t, staff);
  const ask = { text: "Which account used the most AI?", section: "ai", page: "AI access: Maya, 40 builds" };

  await expect(customer.as.action(api.adminAsk.ask, ask)).rejects.toThrow(/staff-only/);
  // No model key in tests: the answer says so, and the question is still on record.
  await staff.as.action(api.adminAsk.ask, ask);
  const log = await t.run((ctx) => ctx.db.query("auditLog").collect());
  expect(log.filter((l) => l.action === "Asked Livoform AI on the console").map((l) => [l.actorId, l.subject])).toEqual([[staff.userId, "ai"]]);
});

test("the helper on a live form is off until a Pro owner turns it on, and costs nothing when it cannot answer", async () => {
  const t = backend();
  const free = await person(t, "free-owner@example.com");
  const pro = await person(t, "pro-owner@example.com");
  await t.run((ctx) => ctx.db.patch(pro.userId, { planComp: "pro" }));
  const onFree = await form(t, free.userId);
  const onPro = await form(t, pro.userId);
  const ask = (formId: typeof onPro) => t.action(api.formHelper.ask, { formId, question: "What does this question mean?", deviceId: "d1" });

  expect(await ask(onPro)).toMatch(/not available/);
  await expect(free.as.mutation(api.forms.setHelper, { formId: onFree, on: true })).rejects.toThrow();
  await pro.as.mutation(api.forms.setHelper, { formId: onPro, on: true });
  // No model key in tests: it says so, and nothing is spent.
  expect(await ask(onPro)).toMatch(/not answering/);
  const usage = await t.run((ctx) => ctx.db.query("aiAllowance").collect());
  expect(usage.reduce((n, u) => n + (u.responses ?? 0), 0)).toBe(0);
});
