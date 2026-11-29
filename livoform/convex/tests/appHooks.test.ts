import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { sha256Hex } from "../model/apiKeys";
import { backend, form, person, type Backend } from "./fixtures.helpers";

/**
 * Webhooks a connected app (or an API key) registers for itself through
 * /api/v2/hooks: made, listed and removed by their maker only, capped and
 * rate-limited per maker, gone when it is revoked, and delivered signed.
 */

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever JSON the API sent
type Call = (method: string, path: string, body?: unknown) => Promise<{ status: number; body: Record<string, any> }>;

function client(t: Backend, bearer: string): Call {
  return async (method, path, body) => {
    const res = await t.fetch(`/api/v2/${path}`, {
      method,
      headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever JSON the API sent
    return { status: res.status, body: (await res.json()) as Record<string, any> };
  };
}

/** A connected app's access token, as oauth.exchange would have given it. */
async function connectApp(t: Backend, userId: Id<"users">, clientId: string, name: string, scopes: string[]) {
  const token = `lf_at_${"ab".repeat(12)}${clientId.padEnd(24, "0").slice(0, 24).replace(/[^0-9a-f]/g, "0")}`;
  await t.run(async (ctx) => {
    await ctx.db.insert("oauthClients", { clientId, kind: "registered", name, redirectUris: ["https://app.example/cb"], createdAt: Date.now() });
    await ctx.db.insert("oauthTokens", {
      userId,
      clientId,
      clientName: name,
      scopes,
      resource: "https://livoform.com/api/v2",
      accessHash: await sha256Hex(token),
      accessExpiresAt: Date.now() + 3_600_000,
      refreshHash: `r-${clientId}`,
      refreshExpiresAt: Date.now() + 30 * 86_400_000,
      createdAt: Date.now(),
    });
  });
  return token;
}

async function proOwner(t: Backend) {
  const owner = await person(t, "owner@example.com");
  await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "pro", planStatus: "active" } as never));
  return owner;
}

const hooks = (t: Backend) => t.run((ctx) => ctx.db.query("connections").collect());

test("an app registers one webhook for several forms, lists and removes only its own", async () => {
  const t = backend();
  const owner = await proOwner(t);
  const a = await form(t, owner.userId, { title: "Leads" });
  const b = await form(t, owner.userId, { title: "Survey" });
  const app = client(t, await connectApp(t, owner.userId, "climbos", "Climbos", ["forms:read", "responses:read"]));
  const key = client(t, await owner.as.mutation(api.controls.createApiKey, { name: "Zap", scopes: ["responses:read"] }));

  const made = await app("POST", "hooks", { formIds: [a, b, a], url: "https://climbos.example/in", events: ["response.paid", "response.created"] });
  expect(made.status).toBe(201);
  expect(made.body.secret).toMatch(/^fks_[0-9a-f]{48}$/);
  expect(made.body.events).toEqual(["response.created", "response.paid"]);
  expect(made.body.hooks).toHaveLength(2);
  expect(made.body.hooks.map((h: { formId: string }) => h.formId)).toEqual([a, b]);
  expect(JSON.stringify(made.body.hooks)).not.toContain(made.body.secret);
  const rows = await hooks(t);
  expect(rows.every((h) => h.secret === made.body.secret && h.label === "Climbos" && h.viaSource === "app:climbos")).toBe(true);

  // The owner sees who added it, in the form and in Settings → Developers.
  const shown = await owner.as.query(api.connections.forForm, { formId: a });
  expect(shown[0]).toMatchObject({ label: "Climbos", madeBy: "Climbos", events: ["response.created", "response.paid"] });
  expect((await owner.as.query(api.oauth.connectedApps, {}))[0]).toMatchObject({ name: "Climbos", webhooks: 2 });

  const keyHook = await key("POST", "hooks", { formId: a, url: "https://zap.example/in" });
  expect(keyHook.status).toBe(201);
  expect((await owner.as.query(api.controls.apiKeys, {}))[0]).toMatchObject({ webhooks: 1 });
  expect((await owner.as.query(api.connections.forForm, { formId: a })).find((c) => c._id === keyHook.body.id)).toMatchObject({ madeBy: "API key “Zap”" });

  const listed = await app("GET", "hooks");
  expect(listed.status).toBe(200);
  expect(listed.body.data).toHaveLength(2);
  expect(JSON.stringify(listed.body)).not.toContain("fks_");
  expect((await app("GET", `hooks?formId=${b}`)).body.data).toHaveLength(1);
  expect((await key("GET", "hooks")).body.data.map((h: { id: string }) => h.id)).toEqual([keyHook.body.id]);

  // Neither may remove the other's, nor one the owner made in Livoform.
  const own = await owner.as.mutation(api.connections.add, { formId: b, kind: "webhook", url: "https://example.com/mine" });
  expect((await app("DELETE", `hooks/${keyHook.body.id}`)).status).toBe(404);
  expect((await key("DELETE", `hooks/${made.body.hooks[0].id}`)).status).toBe(404);
  expect((await app("DELETE", `hooks/${own.id}`)).status).toBe(404);

  const first = made.body.hooks[0].id as Id<"connections">;
  await t.run((ctx) => ctx.db.insert("deliveries", { connectionId: first, at: Date.now(), attempt: 1, ok: true, status: 200 }));
  expect((await app("DELETE", `hooks/${first}`)).body).toEqual({ id: first, removed: true });
  expect(await t.run((ctx) => ctx.db.get(first))).toBeNull();
  expect(await t.run((ctx) => ctx.db.query("deliveries").collect())).toHaveLength(0);
  expect((await app("GET", "hooks")).body.data).toHaveLength(1);

  const audit = await t.run((ctx) => ctx.db.query("accountAudit").collect());
  expect(audit.map((r) => r.action)).toEqual(
    expect.arrayContaining(["Climbos sent responses from Leads to a webhook", "Climbos stopped sending responses from Leads to a webhook"]),
  );
});

test("making, listing and removing webhooks needs the responses:read permission", async () => {
  const t = backend();
  const owner = await proOwner(t);
  const formId = await form(t, owner.userId);
  const app = client(t, await connectApp(t, owner.userId, "draftsonly", "Drafts only", ["forms:read", "forms:write"]));
  const key = client(t, await owner.as.mutation(api.controls.createApiKey, { name: "Forms", scopes: ["forms:read"] }));
  for (const call of [app, key]) {
    for (const [method, path] of [["GET", "hooks"], ["POST", "hooks"], ["DELETE", "hooks/x"]] as const) {
      const res = await call(method, path, method === "POST" ? { formIds: [formId], url: "https://x.example/in" } : undefined);
      expect(res.status).toBe(403);
      expect(res.body.error.message).toContain("responses:read");
    }
  }
  expect(await hooks(t)).toHaveLength(0);
});

test("requests are checked, and each app has a cap and an hourly allowance", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId);
  const other = await person(t, "other@example.com");
  const theirs = await form(t, other.userId);
  const app = client(t, await connectApp(t, owner.userId, "climbos", "Climbos", ["responses:read"]));
  const url = "https://climbos.example/in";

  const free = await app("POST", "hooks", { formIds: [formId], url });
  expect(free.status).toBe(403);
  expect(free.body.error).toMatchObject({ code: "plan_required" });
  // Missing a permission is a 403 too, without that code.
  const noScope = client(t, await connectApp(t, owner.userId, "formsonly", "Forms only", ["forms:read"]));
  expect((await noScope("GET", "hooks")).body.error.code).toBeUndefined();
  await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "pro", planStatus: "active" } as never));
  expect((await app("POST", "hooks", { url })).status).toBe(422);
  expect((await app("POST", "hooks", { formIds: [theirs], url })).status).toBe(404);
  expect((await app("POST", "hooks", { formIds: [formId], url: "http://localhost/in" })).status).toBe(422);
  expect((await app("POST", "hooks", { formIds: [formId], url, events: ["response.opened"] })).status).toBe(422);
  expect((await app("POST", "hooks", { formIds: [formId], url, events: [] })).status).toBe(422);
  expect((await app("POST", "hooks", { formIds: Array.from({ length: 26 }, (_, i) => `f${i}`), url })).status).toBe(422);
  expect(await hooks(t)).toHaveLength(0);

  // At the cap, the app has to remove some first.
  await t.run(async (ctx) => {
    for (let i = 0; i < 100; i++) {
      const f = await ctx.db.insert("forms", { ownerId: owner.userId, title: `F${i}`, slug: `cap-${i}`, brand: "me", status: "published", responsesCount: 0, completedCount: 0, createdAt: 1, updatedAt: 1 } as never);
      await ctx.db.insert("connections", { formId: f, ownerId: owner.userId, kind: "webhook", url, viaApi: true, viaSource: "app:climbos", enabled: true, createdAt: 1 });
    }
  });
  const capped = await app("POST", "hooks", { formIds: [formId], url });
  expect(capped.status).toBe(409);
  expect(capped.body.error.message).toContain("100 webhooks");

  // Each attempt counts against the hour, made or not.
  const t2 = backend();
  const o2 = await proOwner(t2);
  const f2 = await form(t2, o2.userId);
  const app2 = client(t2, await connectApp(t2, o2.userId, "climbos", "Climbos", ["responses:read"]));
  for (let i = 0; i < 30; i++) expect((await app2("POST", "hooks", { formIds: [f2], url, events: ["response.opened"] })).status).toBe(422);
  expect((await app2("POST", "hooks", { formIds: [f2], url })).status).toBe(429);
});

test("disconnecting an app or revoking a key removes only the webhooks it made, with their logs", async () => {
  const t = backend();
  const owner = await proOwner(t);
  const formId = await form(t, owner.userId);
  const app = client(t, await connectApp(t, owner.userId, "climbos", "Climbos", ["responses:read"]));
  const key = client(t, await owner.as.mutation(api.controls.createApiKey, { name: "Zap", scopes: ["responses:read"] }));
  const fromApp = await app("POST", "hooks", { formIds: [formId], url: "https://climbos.example/in" });
  const fromKey = await key("POST", "hooks", { formIds: [formId], url: "https://zap.example/in" });
  const own = await owner.as.mutation(api.connections.add, { formId, kind: "webhook", url: "https://example.com/mine" });
  await t.run((ctx) => ctx.db.insert("deliveries", { connectionId: fromApp.body.id, at: Date.now(), attempt: 1, ok: true, status: 200 }));

  await owner.as.mutation(api.oauth.disconnect, { clientId: "climbos" });
  expect((await hooks(t)).map((h) => h._id).sort()).toEqual([fromKey.body.id, own.id].sort());
  expect(await t.run((ctx) => ctx.db.query("deliveries").collect())).toHaveLength(0);
  expect((await app("GET", "hooks")).status).toBe(401);

  const keyId = (await t.run((ctx) => ctx.db.query("apiKeys").collect()))[0]!._id;
  await owner.as.mutation(api.controls.revokeApiKey, { keyId });
  expect((await hooks(t)).map((h) => h._id)).toEqual([own.id]);
});

test("an app's webhook is delivered signed with the secret it was given", async () => {
  const sent: { url: string; body: string; headers: Record<string, string> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      sent.push({ url: String(url), body: String(init?.body ?? ""), headers: (init?.headers ?? {}) as Record<string, string> });
      return new Response("ok", { status: 200 });
    }),
  );
  const t = backend();
  const owner = await proOwner(t);
  const formId = await form(t, owner.userId, { status: "draft", security: { spam: false, rateLimit: false, multiple: true } });
  const blockId = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Company" });
  await owner.as.mutation(api.forms.publish, { formId });
  const app = client(t, await connectApp(t, owner.userId, "climbos", "Climbos", ["responses:read"]));
  const made = await app("POST", "hooks", { formIds: [formId], url: "https://climbos.example/in" });

  const { responseId } = await t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId, value: "Acme" }] });
  const job = await t.query(internal.connections.payloadFor, { responseId });
  expect(job!.connections).toEqual([made.body.id]);
  await t.action(internal.connections.deliver, { connectionId: made.body.id, responseId, attempt: 1 });

  const delivery = sent.find((s) => s.url === "https://climbos.example/in")!;
  expect(delivery.headers["Livoform-Event"]).toBe("response.created");
  const [, ts, mac] = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(delivery.headers["Livoform-Signature"]!)!;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(made.body.secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const want = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${ts}.${delivery.body}`))), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  expect(mac).toBe(want);
  expect(JSON.parse(delivery.body)).toMatchObject({ event: "response.created", form: { id: formId }, response: { id: responseId } });
  const listed = await app("GET", "hooks");
  expect(listed.body.data[0].lastDelivery).toMatchObject({ ok: true, status: 200 });
});
