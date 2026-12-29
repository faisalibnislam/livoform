import { expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { scopesOf } from "../model/apiAuth";
import { backend, form, person } from "./fixtures.helpers";

/** POST /api/v2/forms/{id}/responses: an account's own app puts an answer into its form. */

async function setup(extra: Record<string, unknown> = {}, scopes = ["responses:create"]) {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId, { slug: "leads", status: "draft", ...extra });
  const add = (type: string, title: string, more: Record<string, unknown> = {}) =>
    owner.as.mutation(api.blocks.add, { formId, kind: "field", type, title, ...more } as never) as Promise<Id<"blocks">>;
  const name = await add("name", "Your name", { required: true });
  const email = await add("email", "Email", { required: true });
  const days = await add("multi-choice", "Which days?", { options: ["Mon", "Tue"] });
  const campaign = await add("hidden", "Campaign");
  const file = await add("file", "Anything to share?");
  await t.run((ctx) => ctx.db.patch(campaign, { key: "campaign" }));
  await owner.as.mutation(api.forms.publish, { formId });
  const keyFor = (name: string, picked = scopes) => owner.as.mutation(api.controls.createApiKey, { name, scopes: picked });
  const callWith = (key: string) => async (body: unknown, id: string = formId) => {
    const res = await t.fetch(`/api/v2/forms/${id}/responses`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever JSON the API sent
    return { status: res.status, body: (await res.json()) as Record<string, any> };
  };
  const call = callWith(await keyFor("Airly"));
  const kept = () => t.run((ctx) => ctx.db.query("responses").withIndex("by_form", (q) => q.eq("formId", formId)).collect());
  return { t, owner, formId, name, email, days, campaign, file, call, callWith, keyFor, kept };
}

test("a lead goes in as a normal response, by question id or key", async () => {
  const { t, formId, name, email, days, call, kept } = await setup();
  const out = await call({ answers: { [name]: "Sam Lee", [email]: "Sam@Example.com", [days]: ["Mon", "Tue"], campaign: "spring" }, source: "Airly · Pricing page" });
  expect(out.status).toBe(201);
  const [saved] = await kept();
  expect(out.body).toEqual({ id: saved!._id, url: `https://livoform.com/app/responses?open=${saved!._id}` });
  expect(saved).toMatchObject({ partial: false, status: "new", source: "Airly · Pricing page", device: "API", respondentName: "Sam Lee", respondentEmail: "sam@example.com" });
  expect(saved!.agent).toBeUndefined();
  expect(saved!.answers.map((a) => a.value ?? a.values)).toEqual(["Sam Lee", "Sam@Example.com", ["Mon", "Tue"], "spring"]);
  expect(await t.run((ctx) => ctx.db.get(formId))).toMatchObject({ responsesCount: 1, completedCount: 1 });
  // Without a label, the key's own name says where it came from.
  await call({ answers: { [name]: "Ann", [email]: "ann@example.com" } });
  expect((await kept()).at(-1)!.source).toBe("Airly");
});

test("sending the same ref again gives the first response and adds nothing", async () => {
  const { t, formId, name, email, call, callWith, keyFor, kept } = await setup();
  const body = { answers: { [name]: "Sam", [email]: "sam@example.com" }, ref: "lead-1" };
  const first = await call(body);
  expect(first.status).toBe(201);
  expect(await call(body)).toEqual({ status: 200, body: first.body });
  // Even when the retry comes after the form closed.
  await t.run((ctx) => ctx.db.patch(formId, { status: "closed" }));
  expect(await call(body)).toEqual({ status: 200, body: first.body });
  await t.run((ctx) => ctx.db.patch(formId, { status: "published" }));
  expect(await kept()).toHaveLength(1);
  expect((await call({ ...body, ref: "lead-2" })).status).toBe(201);
  // Another key's refs are its own.
  expect((await callWith(await keyFor("Other"))(body)).status).toBe(201);
  expect(await kept()).toHaveLength(3);
  for (const ref of ["", "  ", "x".repeat(101), 7, null]) expect((await call({ ...body, ref })).status, String(ref)).toBe(422);
  expect(await kept()).toHaveLength(3);
});

test("a refused answer is not remembered, so the fixed one can use the same ref", async () => {
  const { name, email, call } = await setup();
  expect((await call({ answers: { [name]: "Sam" }, ref: "a" })).status).toBe(422);
  expect((await call({ answers: { [name]: "Sam", [email]: "sam@example.com" }, ref: "a" })).status).toBe(201);
});

test("answers that don't fit are refused, question by question, and nothing is kept", async () => {
  const { name, email, days, file, call, kept } = await setup();
  const good = { [name]: "Sam", [email]: "sam@example.com" };
  const unknown = await call({ answers: { ...good, nope: "x", [file]: "cv.pdf" } });
  expect(unknown.status).toBe(422);
  expect(unknown.body.error.unknown.sort()).toEqual(["nope", file as string].sort());

  const missing = await call({ answers: { [name]: "Sam" } });
  expect(missing.status).toBe(422);
  expect(missing.body.error.problems).toEqual([{ question: email, message: expect.any(String) }]);

  for (const [question, value] of [
    [email, "not an email"],
    [days, ["Sunday"]],
    [name, { first: "Sam" }],
    [name, ["Sam", "Lee"]],
    [name, "x".repeat(5001)],
  ] as const) {
    const out = await call({ answers: { ...good, [question]: value } });
    expect(out.status, JSON.stringify(value).slice(0, 40)).toBe(422);
    expect(out.body.error.problems[0].question).toBe(question);
  }
  for (const answers of [undefined, null, [], "x", {}, { [name]: "", [days]: [] }]) expect((await call({ answers })).status).toBe(422);
  expect(await kept()).toHaveLength(0);
});

test("a form that can't be answered this way says so", async () => {
  const { t, owner, formId, name, email, call, kept } = await setup();
  const body = { answers: { [name]: "Sam", [email]: "sam@example.com" } };
  for (const status of ["draft", "closed", "archived"]) {
    await t.run((ctx) => ctx.db.patch(formId, { status } as never));
    expect((await call(body)).status, status).toBe(409);
  }
  await t.run((ctx) => ctx.db.patch(formId, { status: "published" }));
  await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "signature", title: "Sign here", required: true } as never);
  await owner.as.mutation(api.forms.publish, { formId });
  const out = await call(body);
  expect(out.status).toBe(409);
  expect(out.body.error.message).toContain("Sign here");
  expect(await kept()).toHaveLength(0);
});

test("the owner's own app isn't held to the form's password, agent switch or one-answer-per-device rule", async () => {
  const { name, email, call } = await setup({ security: { password: true, passwordHash: "x", passwordSalt: "y", spam: true, rateLimit: true, multiple: false } });
  for (let i = 0; i < 12; i++) expect((await call({ answers: { [name]: `Lead ${i}`, [email]: `lead${i}@example.com` } })).status).toBe(201);
  // One answer per person still holds, by email.
  expect((await call({ answers: { [name]: "Again", [email]: "lead0@example.com" } })).status).toBe(409);
});

test("another account's form, and one in the bin, are not found", async () => {
  const { t, formId, name, email, call } = await setup();
  const body = { answers: { [name]: "Sam", [email]: "sam@example.com" } };
  const other = await person(t, "other@example.com");
  const theirs = await form(t, other.userId, { slug: "theirs" });
  expect((await call(body, theirs)).status).toBe(404);
  expect((await call(body, "nope")).status).toBe(404);
  await t.run((ctx) => ctx.db.patch(formId, { deletedAt: Date.now() }));
  expect((await call(body)).status).toBe(404);
});

test("it needs its own permission, which reads nothing and nobody has already", async () => {
  const { t, formId, name, email, callWith, keyFor } = await setup();
  const others = ["forms:read", "forms:write", "forms:publish", "responses:read", "responses:write", "insights:read"];
  expect((await callWith(await keyFor("Everything before", others))({ answers: { [name]: "Sam", [email]: "s@example.com" } })).status).toBe(403);
  expect(scopesOf(undefined)).not.toContain("responses:create");
  const key = await keyFor("Only adds");
  for (const path of ["forms", `forms/${formId}`, `forms/${formId}/responses`]) {
    expect((await t.fetch(`/api/v2/${path}`, { headers: { Authorization: `Bearer ${key}` } })).status, path).toBe(403);
  }
});

test("refs are forgotten after 30 days", async () => {
  const { t, name, email, call } = await setup();
  const body = { answers: { [name]: "Sam", [email]: "sam@example.com" }, ref: "old" };
  await call(body);
  await t.run(async (ctx) => {
    for (const r of await ctx.db.query("apiRefs").collect()) await ctx.db.patch(r._id, { at: Date.now() - 31 * 86_400_000 });
  });
  await call({ ...body, ref: "new" });
  await t.mutation(internal.apiResponses.pruneRefs, {});
  expect((await t.run((ctx) => ctx.db.query("apiRefs").collect())).map((r) => r.ref)).toEqual(["new"]);
});
