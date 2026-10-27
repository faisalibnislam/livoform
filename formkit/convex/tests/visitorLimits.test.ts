import { afterEach, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { signTicket, ticketAddress } from "../model/visitor";
import { backend, form, person, type Backend } from "./fixtures.helpers";

/**
 * Live forms count password guesses and the rest by the visitor's address,
 * from the signed ticket their page carries, so making up a new device id
 * for every try no longer buys more tries.
 */

const SECRET = "test-proxy-secret";
afterEach(() => vi.unstubAllEnvs());

async function lockedForm(t: Backend) {
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId, { slug: "locked" });
  await owner.as.mutation(api.forms.setPassword, { formId, password: "open sesame" } as never);
  return formId;
}

test("a ticket is Formkit's, unchanged and recent, or it is nothing", async () => {
  vi.stubEnv("FORMKIT_PROXY_SECRET", SECRET);
  const good = await signTicket(SECRET, "203.0.113.7");
  expect(await ticketAddress(good)).toBe("203.0.113.7");
  expect(await ticketAddress(await signTicket("someone-else", "203.0.113.7"))).toBeNull();
  expect(await ticketAddress(good.replace(btoa("203.0.113.7").replace(/=+$/, ""), btoa("198.51.100.1").replace(/=+$/, "")))).toBeNull();
  expect(await ticketAddress(await signTicket(SECRET, "203.0.113.7", Date.now() - 2 * 86_400_000))).toBeNull();
  expect(await ticketAddress(undefined)).toBeNull();
});

test("new device ids don't buy more password guesses from the same address", async () => {
  vi.stubEnv("FORMKIT_PROXY_SECRET", SECRET);
  const t = backend();
  await lockedForm(t);
  const ticket = await signTicket(SECRET, "203.0.113.7");
  const guess = (ip?: string) =>
    t.mutation(api.publicForm.unlock, { slug: "locked", password: "wrong", deviceId: crypto.randomUUID(), ...(ip ? { ticket: ip } : {}) });
  const results = [];
  for (let i = 0; i < 31; i++) results.push((await guess(ticket)).problem);
  expect(results.slice(0, 30).every((r) => r === "wrong")).toBe(true);
  expect(results[30]).toBe("slow");
  // Another address has its own allowance.
  expect((await guess(await signTicket(SECRET, "198.51.100.1"))).problem).toBe("wrong");
});

test("with the flag on, callers without a ticket share one small allowance per form", async () => {
  vi.stubEnv("FORMKIT_PROXY_SECRET", SECRET);
  const t = backend();
  await lockedForm(t);
  await t.run((ctx) => ctx.db.insert("featureFlags", { key: "forms.ipLimits", label: "x", description: "x", enabled: true, rollout: 100 }));
  const results = [];
  for (let i = 0; i < 21; i++) results.push((await t.mutation(api.publicForm.unlock, { slug: "locked", password: "wrong", deviceId: crypto.randomUUID() })).problem);
  // A tenth of the form's 200 an hour, whatever device id each sends.
  expect(results.slice(0, 20).every((r) => r === "wrong")).toBe(true);
  expect(results[20]).toBe("slow");
});
