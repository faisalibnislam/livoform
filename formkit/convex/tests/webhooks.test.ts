import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { backend, form, person } from "./fixtures.helpers";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function setup() {
  const sent: { url: string; body: string; headers: Record<string, string> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      sent.push({ url: String(url), body: String(init?.body ?? ""), headers: (init?.headers ?? {}) as Record<string, string> });
      return new Response("ok", { status: 200 });
    }),
  );
  const t = backend();
  const owner = await person(t, "owner@example.com");
  await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "pro", planStatus: "active" } as never));
  const formId = await form(t, owner.userId, { status: "draft", security: { spam: false, rateLimit: false, multiple: true } });
  const blockId = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Your idea" });
  await owner.as.mutation(api.forms.publish, { formId });
  return { t, owner, formId, blockId, sent };
}

test("Discord and Teams get messages in their own shape, and only from their own hosts", async () => {
  const { t, owner, formId, blockId, sent } = await setup();
  await expect(owner.as.mutation(api.connections.add, { formId, kind: "discord", url: "https://example.com/hook" })).rejects.toThrow(/Discord/);
  const discord = await owner.as.mutation(api.connections.add, { formId, kind: "discord", url: "https://discord.com/api/webhooks/1/abc" });
  const teams = await owner.as.mutation(api.connections.add, { formId, kind: "teams", url: "https://prod-1.westus.logic.azure.com:443/workflows/x" });
  const { responseId } = await t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId, value: "A *bold* plan" }] });
  for (const c of [discord.id, teams.id]) await t.action(internal.connections.deliver, { connectionId: c, responseId, attempt: 1 });
  const d = JSON.parse(sent.find((s) => s.url.includes("discord"))!.body);
  expect(d.content).toContain("**Your idea**");
  expect(d.allowed_mentions).toEqual({ parse: [] });
  const m = JSON.parse(sent.find((s) => s.url.includes("logic.azure"))!.body);
  expect(m.attachments[0].content.type).toBe("AdaptiveCard");
});

test("a webhook hears only the events it picked, deletions included", async () => {
  const { t, owner, formId, blockId } = await setup();
  const hook = await owner.as.mutation(api.connections.add, { formId, kind: "webhook", url: "https://example.com/hook" });
  await owner.as.mutation(api.connections.setEvents, { connectionId: hook.id, events: ["response.deleted"] });
  const { responseId } = await t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId, value: "x" }] });
  const created = await t.query(internal.connections.payloadFor, { responseId });
  expect(created!.connections).toEqual([]);

  await owner.as.mutation(api.responses.remove, { ids: [responseId] });
  const queued = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
  expect(queued.map((s) => s.name)).toContain("connections:deliverDeleted");
  await expect(owner.as.mutation(api.connections.setEvents, { connectionId: hook.id, events: [] })).rejects.toThrow(/at least one/);
});

test("a new secret signs from then on, and a delivery can be sent again", async () => {
  const { t, owner, formId, blockId, sent } = await setup();
  const hook = await owner.as.mutation(api.connections.add, { formId, kind: "webhook", url: "https://example.com/hook" });
  const { responseId } = await t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId, value: "x" }] });
  await t.action(internal.connections.deliver, { connectionId: hook.id, responseId, attempt: 1 });
  const fresh = await owner.as.mutation(api.connections.rotateSecret, { connectionId: hook.id });
  expect(fresh).not.toBe(hook.secret);

  const rows = await owner.as.query(api.connections.forForm, { formId });
  const delivery = rows[0]!.recent[0]!;
  expect(delivery).toMatchObject({ event: "response.created", canReplay: true });
  vi.useFakeTimers();
  await owner.as.mutation(api.connections.replay, { deliveryId: delivery.id });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(sent.filter((s) => s.url === "https://example.com/hook").length).toBeGreaterThanOrEqual(2);
});

test("in production a delivery is handed to the signed relay, which reports the status", async () => {
  vi.stubEnv("LIVOFORM_PROXY_SECRET", "relay-secret");
  vi.stubEnv("SITE_URL", "https://livoform.com");
  try {
    const calls: { url: string; headers: Record<string, string>; body: string }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push({ url: String(url), headers: (init?.headers ?? {}) as Record<string, string>, body: String(init?.body ?? "") });
        return new Response(JSON.stringify({ status: 202, statusText: "Accepted" }), { status: 200, headers: { "Content-Type": "application/json" } });
      }),
    );
    const t = backend();
    const owner = await person(t, "owner@example.com");
    await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "pro", planStatus: "active" } as never));
    const formId = await form(t, owner.userId, { status: "draft", security: { spam: false, rateLimit: false, multiple: true } });
    const blockId = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Idea" });
    await owner.as.mutation(api.forms.publish, { formId });
    const hook = await owner.as.mutation(api.connections.add, { formId, kind: "webhook", url: "https://hooks.example.com/in" });
    const { responseId } = await t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId, value: "A garden" }] });
    calls.length = 0;
    await t.action(internal.connections.deliver, { connectionId: hook.id, responseId, attempt: 1 });

    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe("https://livoform.com/api/deliver");
    const [at, mac] = calls[0]!.headers["x-livoform-delivery"]!.split(".");
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("relay-secret"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const want = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`deliver:${at}:${calls[0]!.body}`))), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    expect(mac).toBe(want);
    expect(JSON.parse(calls[0]!.body)).toMatchObject({ url: "https://hooks.example.com/in" });
    const logged = await t.run(async (ctx) => (await ctx.db.query("deliveries").collect()).filter((d) => d.connectionId === hook.id));
    expect(logged.at(-1)).toMatchObject({ ok: true, status: 202 });
  } finally {
    vi.unstubAllEnvs();
  }
});
