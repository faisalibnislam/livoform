import { expect, test } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { Draft } from "../model/aiForms";
import { insertDraftForm } from "../model/draftForm";
import { backend, form, person, type Backend } from "./fixtures.helpers";

/**
 * An account's companies in API v2 (called workspaces there): listed, shown on
 * each form, filtered by, and chosen for a new form. Only the account's own.
 */

const SPEC = { title: "New lead", items: [{ type: "short-text", title: "What do you need?" }] };
const company = (t: Backend, ownerId: Id<"users">, name: string, extra: Record<string, unknown> = {}) =>
  t.run((ctx) => ctx.db.insert("companies", { ownerId, name, ...extra } as never)) as Promise<Id<"companies">>;

async function setup(scopes = ["forms:read", "forms:write", "forms:publish"]) {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const other = await person(t, "other@example.com");
  await t.run((ctx) => ctx.db.patch(owner.userId, { name: "Sam Taylor" }));
  const zebra = await company(t, owner.userId, "Zebra");
  const acme = await company(t, owner.userId, "acme");
  const theirs = await company(t, other.userId, "Not yours");
  const key = await owner.as.mutation(api.controls.createApiKey, { name: "Crossway", scopes } as never);
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await t.fetch(`/api/v2/${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever JSON the API sent
    return { status: res.status, body: (await res.json()) as Record<string, any> };
  };
  const count = () => t.run(async (ctx) => (await ctx.db.query("forms").collect()).length);
  return { t, owner, other, zebra, acme, theirs, call, count };
}

test("workspaces are the account's own companies, the personal one first, then by name", async () => {
  const { t, owner, other, zebra, acme, theirs, call } = await setup();
  // Being a member of someone else's company does not list it.
  await t.run((ctx) =>
    ctx.db.insert("teamMembers", { ownerId: other.userId, companyId: theirs, userId: owner.userId, email: "owner@example.com", role: "editor", status: "active", invitedAt: Date.now() } as never),
  );
  const got = await call("GET", "workspaces");
  expect(got).toEqual({
    status: 200,
    body: { data: [{ id: "me", name: "Sam Taylor" }, { id: acme, name: "acme" }, { id: zebra, name: "Zebra" }] },
  });
});

test("listing workspaces needs forms:read", async () => {
  const { call } = await setup(["responses:read"]);
  expect((await call("GET", "workspaces")).status).toBe(403);
});

test("a form says its workspace wherever it is returned", async () => {
  const { acme, call } = await setup();
  const mine = { id: acme, name: "acme" };
  const made = await call("POST", "forms", { ...SPEC, workspace: acme });
  expect(made.status).toBe(201);
  expect(made.body.workspace).toEqual(mine);
  const at = `forms/${made.body.id}`;
  expect((await call("GET", at)).body.workspace).toEqual(mine);
  expect((await call("GET", "forms")).body.data[0].workspace).toEqual(mine);
  expect((await call("PATCH", at, { title: "New lead, again" })).body.workspace).toEqual(mine);
  for (const step of ["publish", "close", "reopen"]) {
    const out = await call("POST", `${at}/${step}`);
    expect(out.status, step).toBe(200);
    expect(out.body.workspace, step).toEqual(mine);
  }
  const personal = await call("POST", "forms", { ...SPEC, workspace: "me" });
  expect(personal.body.workspace).toEqual({ id: "me", name: "Sam Taylor" });
});

test("forms are filtered by workspace before the list is cut at 200", async () => {
  const { t, owner, acme, zebra, call } = await setup();
  const old = await form(t, owner.userId, { title: "Old one", brand: acme, updatedAt: 1 });
  await t.run(async (ctx) => {
    const { _id, _creationTime, ...row } = (await ctx.db.get(old))!;
    for (let i = 0; i < 201; i++) await ctx.db.insert("forms", { ...row, brand: "me", title: `Personal ${i}`, slug: `p-${i}`, updatedAt: 1000 + i });
  });
  const ids = async (q: string) => (await call("GET", `forms${q}`)).body.data.map((f: { id: string }) => f.id);
  expect(await ids("")).toHaveLength(200);
  expect(await ids("")).not.toContain(old);
  expect(await ids(`?workspace=${acme}`)).toEqual([old]);
  expect(await ids(`?workspace=${zebra}`)).toEqual([]);
  expect(await ids("?workspace=me")).toHaveLength(200);
  expect(await ids(`?workspace=${acme}&status=draft`)).toEqual([]);
});

test("without a workspace a new form goes where it always did", async () => {
  const { t, zebra, acme, call } = await setup();
  expect((await call("POST", "forms", SPEC)).body.workspace.id).toBe("me");
  await t.run((ctx) => ctx.db.patch(zebra, { useBranding: true }));
  expect((await call("POST", "forms", SPEC)).body.workspace.id).toBe(zebra);
  // Choosing one wins over the branded company, the personal one too.
  expect((await call("POST", "forms", { ...SPEC, workspace: acme })).body.workspace.id).toBe(acme);
  expect((await call("POST", "forms", { ...SPEC, workspace: "me" })).body.workspace.id).toBe("me");
});

test("another account's company, or one that does not exist, is refused everywhere and nothing is made", async () => {
  const { t, owner, theirs, acme, call, count } = await setup();
  const gone = acme;
  await t.run((ctx) => ctx.db.delete(gone));
  const before = await count();
  for (const workspace of [theirs, gone, owner.userId, `me:${owner.userId}`, "nope", "", null, 7, { id: "me" }]) {
    const made = await call("POST", "forms", { ...SPEC, workspace });
    expect(made.status, JSON.stringify(workspace)).toBe(422);
    expect(made.body.error.message).toContain("workspace");
    // The answer is the same whether or not the company exists, so it gives nothing away.
    expect(made.body.error.message).not.toContain("Not yours");
  }
  expect(await count()).toBe(before);
  for (const workspace of [theirs, gone, "nope", ""]) {
    const listed = await call("GET", `forms?workspace=${workspace}`);
    expect(listed.status, workspace).toBe(422);
    expect(listed.body.error.message).toContain("workspace");
  }
});

test("a new form keeps what the chosen company's plan includes, not the branded one's", async () => {
  const { t, owner, zebra, acme } = await setup();
  await t.run(async (ctx) => {
    await ctx.db.patch(zebra, { plan: "pro", planStatus: "active" } as never);
    await ctx.db.patch(acme, { useBranding: true, plan: "free" } as never);
  });
  const draft = {
    title: "Quiz",
    items: [{ kind: "field", type: "single-choice", title: "2 + 2?", options: ["4", "5"], required: true, correct: ["4"] }],
    rules: [],
    quiz: {},
  } as unknown as Draft;
  const quizIn = (brand?: "me" | Id<"companies">) =>
    t.run(async (ctx) => {
      const id = await insertDraftForm(ctx, { draft, ownerId: owner.userId, actorId: owner.userId, activity: "made it", brand });
      const f = (await ctx.db.get(id))!;
      return { brand: f.brand, quiz: !!f.quiz?.enabled };
    });
  expect(await quizIn(zebra)).toEqual({ brand: zebra, quiz: true });
  expect(await quizIn("me")).toEqual({ brand: "me", quiz: false });
  expect(await quizIn()).toEqual({ brand: acme, quiz: false });
});
