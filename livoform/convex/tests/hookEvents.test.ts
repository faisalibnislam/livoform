import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { backend, form, person, type Backend } from "./fixtures.helpers";

/**
 * What a receiver can rely on: an event keeps its id and its contents through
 * every try and "Send again", revisions only go up, and nothing of an erased
 * response is kept or sent.
 */

type Sent = { id: string; occurredAt: string; revision: number; event: string; response: { id: string; answers: { value: string }[] } };
let sent: Sent[] = [];
let raw: { body: string; headers: Record<string, string> }[] = [];
let status = 200;

beforeEach(() => {
  sent = [];
  raw = [];
  status = 200;
  vi.useFakeTimers();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).startsWith("https://crossway.example/")) {
        raw.push({ body: String(init?.body), headers: init?.headers as Record<string, string> });
        sent.push(JSON.parse(String(init?.body)));
        return new Response("", { status });
      }
      return new Response("ok", { status: 200 });
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const settle = (t: Backend) => t.finishAllScheduledFunctions(vi.runAllTimers);
const kept = (t: Backend) => t.run((ctx) => ctx.db.query("hookEvents").collect());

async function setup() {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "pro", planStatus: "active" } as never));
  const formId = await form(t, owner.userId, { status: "draft", security: { spam: false, rateLimit: false, multiple: true, editAfter: true } });
  const blockId = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Your idea" });
  await owner.as.mutation(api.forms.publish, { formId });
  const hook = await owner.as.mutation(api.connections.add, { formId, kind: "webhook", url: "https://crossway.example/in" });
  const submit = (value: string) => t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId, value }] });
  return { t, owner, formId, blockId, hook, submit };
}

test("every try carries the same signed event, as the response was then", async () => {
  const { t, submit, hook } = await setup();
  status = 500;
  const { responseId } = await submit("First idea");
  const [event] = await kept(t);
  // The answer changes before anything has got through.
  await t.run(async (ctx) => {
    const r = (await ctx.db.get(responseId))!;
    await ctx.db.patch(responseId, { answers: r.answers.map((a) => ({ ...a, value: "Changed" })) });
  });
  const from = Date.now();
  await settle(t);

  expect(sent).toHaveLength(5);
  expect(Date.now() - from).toBeGreaterThan(5 * 3_600_000);
  expect(new Set(raw.map((r) => r.body)).size).toBe(1);
  expect(sent[0]).toMatchObject({ id: event!.publicId, event: "response.created", revision: 1, response: { id: responseId, answers: [{ value: "First idea" }] } });
  expect(sent[0]!.id).toMatch(/^evt_[0-9a-f]{32}$/);
  expect(sent[0]!.occurredAt).toBe(new Date(event!.at).toISOString());

  const parts = Object.fromEntries(raw[4]!.headers["Livoform-Signature"]!.split(",").map((p) => p.split("=")));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(hook.secret!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${parts.t}.${raw[4]!.body}`)));
  expect(parts.v1).toBe([...mac].map((b) => b.toString(16).padStart(2, "0")).join(""));
});

test("Send again repeats the event; once it is no longer kept, it makes a new one", async () => {
  const { t, owner, formId, submit } = await setup();
  await submit("An idea");
  await settle(t);
  const again = async () => {
    const [row] = await owner.as.query(api.connections.forForm, { formId });
    await owner.as.mutation(api.connections.replay, { deliveryId: row!.recent[0]!.id });
    await settle(t);
  };
  await again();
  expect(raw[1]!.body).toBe(raw[0]!.body);

  vi.setSystemTime(Date.now() + 31 * 86_400_000);
  await t.mutation(internal.connections.pruneEvents, {});
  expect(await kept(t)).toEqual([]);
  await again();
  expect(sent[2]!.id).not.toBe(sent[0]!.id);
  expect(sent[2]!.revision).toBe(2);
});

test("revisions go up through a change and a deletion, and two webhooks hear one id", async () => {
  const { t, owner, formId, blockId } = await setup();
  await owner.as.mutation(api.connections.add, { formId, kind: "webhook", url: "https://crossway.example/two" });
  const { responseId, resumeToken } = await t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId, value: "One" }] });
  await settle(t);
  await t.mutation(api.publicForm.submit, { formId, partial: false, resumeToken, answers: [{ blockId, value: "Two" }] });
  await settle(t);
  await owner.as.mutation(api.responses.remove, { ids: [responseId] });
  await settle(t);

  expect(sent[2]!.response.answers[0]!.value).toBe("Two");
  expect(sent.map((s) => [s.event, s.revision])).toEqual([
    ["response.created", 1],
    ["response.created", 1],
    ["response.updated", 2],
    ["response.updated", 2],
    ["response.deleted", 3],
    ["response.deleted", 3],
  ]);
  expect(new Set(sent.map((s) => s.id)).size).toBe(3);
  expect(sent[4]!.id).toBe(sent[5]!.id);
});

test("a deleted response's events are forgotten, and a waiting try sends nothing", async () => {
  const { t, owner, submit } = await setup();
  await owner.as.mutation(api.connections.setEvents, { connectionId: (await t.run((ctx) => ctx.db.query("connections").first()))!._id, events: ["response.created"] });
  const { responseId } = await submit("Private");
  await owner.as.mutation(api.responses.remove, { ids: [responseId] });
  await settle(t);
  expect(sent).toEqual([]);
  expect(await kept(t)).toEqual([]);
});

test("erasing a form erases its events", async () => {
  const { t, formId, submit } = await setup();
  for (let i = 0; i < 10; i++) await submit(`Idea ${i}`);
  expect(await kept(t)).toHaveLength(10);
  await t.run(async (ctx) => {
    const { purgeFormData } = await import("../model/forms");
    await purgeFormData(ctx, (await ctx.db.get(formId))!);
  });
  await settle(t);
  expect(await kept(t)).toEqual([]);
});

test("a hidden field's value comes back in the response, the API and the event", async () => {
  const { t, owner, formId, blockId } = await setup();
  const client = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "hidden", title: "Client", key: "client_id" });
  await owner.as.mutation(api.forms.publish, { formId });
  const { responseId } = await t.mutation(api.publicForm.submit, {
    formId,
    partial: false,
    answers: [{ blockId, value: "An idea" }, { blockId: client, value: "k57abc123" }],
  });
  await settle(t);
  expect(sent[0]!.response.answers).toContainEqual({ key: "client_id", question: "Client", type: "hidden", value: "k57abc123" });
  const key = await owner.as.mutation(api.controls.createApiKey, { name: "Crossway", scopes: ["responses:read"] });
  const res = await t.fetch(`/api/v2/responses/${responseId}`, { headers: { Authorization: `Bearer ${key}` } });
  expect(res.status).toBe(200);
  expect(JSON.stringify(await res.json())).toContain("k57abc123");
});

test("a form with no webhook keeps no copies", async () => {
  const { t, owner, hook, submit } = await setup();
  await owner.as.mutation(api.connections.remove, { connectionId: hook.id });
  await submit("Quiet");
  expect(await kept(t)).toEqual([]);
});

test("another account's key can't listen to, list or remove anything here", async () => {
  const { t, owner, formId } = await setup();
  const other = await person(t, "other@example.com");
  await t.run((ctx) => ctx.db.patch(other.userId, { plan: "pro", planStatus: "active" } as never));
  const call = async (who: typeof owner, method: string, path: string, body?: unknown) => {
    const key = await who.as.mutation(api.controls.createApiKey, { name: "Crossway", scopes: ["forms:read", "responses:read"] });
    const res = await t.fetch(`/api/v2/${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };
  const mine = await call(owner, "POST", "hooks", { formId, url: "https://crossway.example/api" });
  expect(mine.status).toBe(201);
  expect((await call(owner, "GET", "me")).body).toMatchObject({ id: owner.userId, name: "owner" });
  expect((await call(other, "GET", "me")).body).toMatchObject({ id: other.userId });
  expect((await call(other, "POST", "hooks", { formId, url: "https://crossway.example/theirs" })).status).toBe(404);
  expect((await call(other, "GET", "hooks")).body.data).toEqual([]);
  expect((await call(other, "DELETE", `hooks/${mine.body.id}`)).status).toBe(404);
  expect((await call(other, "GET", `forms/${formId}/responses`)).status).toBe(404);
});
