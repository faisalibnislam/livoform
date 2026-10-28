import { expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { backend, person, type Backend } from "./fixtures.helpers";

/** Another session for the same person, as signing in again makes. */
async function session(t: Backend, userId: Id<"users">) {
  const sessionId = await t.run((ctx) => ctx.db.insert("authSessions", { userId, expirationTime: Date.now() + 86_400_000 }));
  return { sessionId, as: t.withIdentity({ subject: `${userId}|${sessionId}` }) };
}

const alerts = (t: Backend) =>
  t.run(async (ctx) => (await ctx.db.query("inbox").collect()).filter((n) => n.title.startsWith("New sign-in")).length);

test("a sign-in alerts only from a browser this account has not used, or was signed out", async () => {
  const t = backend();
  const me = await person(t, "maya@example.com");
  const laptop = "11111111-aaaa-bbbb-cccc-000000000001";
  const phone = "22222222-aaaa-bbbb-cccc-000000000002";

  // The very first sign-in has nothing to compare against.
  await me.as.mutation(api.security.touch, { device: "Chrome on Mac", browser: laptop });
  expect(await alerts(t)).toBe(0);

  // Signing in again on the same browser, after the session ran out: quiet.
  const again = await session(t, me.userId);
  await again.as.mutation(api.security.touch, { device: "Chrome on Mac", browser: laptop });
  expect(await alerts(t)).toBe(0);

  // A browser never seen before: alerted.
  const other = await session(t, me.userId);
  await other.as.mutation(api.security.touch, { device: "Safari on iPhone", browser: phone });
  expect(await alerts(t)).toBe(1);

  // Signed out from Settings, it is a stranger again.
  await me.as.mutation(api.security.signOutSession, { sessionId: other.sessionId });
  const back = await session(t, me.userId);
  await back.as.mutation(api.security.touch, { device: "Safari on iPhone", browser: phone });
  expect(await alerts(t)).toBe(2);

  // An older app without a browser id keeps the old behaviour: every new session alerts.
  const old = await session(t, me.userId);
  await old.as.mutation(api.security.touch, { device: "Firefox on Windows" });
  expect(await alerts(t)).toBe(3);
});

const scheduledEmails = (t: Backend, fn: string) =>
  t.run(async (ctx) => (await ctx.db.system.query("_scheduled_functions").collect()).filter((s) => s.name.includes(fn)).length);

test("a passkey or two-factor sign-in from a new browser still alerts when the app opens", async () => {
  const t = backend();
  const me = await person(t, "maya@example.com");
  await me.as.mutation(api.security.touch, { device: "Chrome on Mac", browser: "11111111-aaaa-bbbb-cccc-000000000001" });
  // Signing in made the session's note before the app saw the browser.
  const fresh = await session(t, me.userId);
  await t.run((ctx) =>
    ctx.db.insert("sessionInfo", { sessionId: fresh.sessionId, userId: me.userId, device: "A browser", firstSeen: Date.now(), lastSeen: Date.now(), twoFactorAt: Date.now(), pending: true }),
  );
  await fresh.as.mutation(api.security.touch, { device: "Safari on iPhone", browser: "22222222-aaaa-bbbb-cccc-000000000002" });
  expect(await alerts(t)).toBe(1);
});

test("a sign-in that never opens the app alerts from the server", async () => {
  vi.useFakeTimers();
  try {
    const t = backend();
    const me = await person(t, "maya@example.com");
    await me.as.mutation(api.security.touch, { device: "Chrome on Mac", browser: "11111111-aaaa-bbbb-cccc-000000000001" });
    await t.mutation(internal.security.alertUnseenSessions, {}); // marks where checking starts
    vi.advanceTimersByTime(60_000);
    await session(t, me.userId); // a script signs in and only reads
    vi.advanceTimersByTime(11 * 60_000);
    await t.mutation(internal.security.alertUnseenSessions, {});
    expect(await alerts(t)).toBe(1);
    expect(await scheduledEmails(t, "sendSignInAlert")).toBe(1);
    // Checked once only.
    await t.mutation(internal.security.alertUnseenSessions, {});
    expect(await alerts(t)).toBe(1);
  } finally {
    vi.useRealTimers();
  }
});

test("security changes are emailed, and an email change goes to the old address", async () => {
  const t = backend();
  const me = await person(t, "maya@example.com");
  await t.run((ctx) => ctx.db.patch(me.userId, { plan: "pro", planStatus: "active" } as never));
  await me.as.mutation(api.users.setPreferences, { emailCopy: { on: true, to: "someone-else@example.com" } });
  const sent = await t.run(async (ctx) =>
    (await ctx.db.system.query("_scheduled_functions").collect())
      .filter((s) => s.name.includes("sendSecurityEmail"))
      .map((s) => s.args[0] as { to: string; subject: string }),
  );
  expect(sent).toEqual([expect.objectContaining({ to: "maya@example.com", subject: "Responses now go to a new address" })]);

  // A new sign-in email: confirmed with its code, and the old address is told.
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${me.userId}:123456`))), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  await t.run((ctx) => ctx.db.patch(me.userId, { emailChange: { email: "maya@new.example", codeHash: hash, expiresAt: Date.now() + 60_000, tries: 0 } }));
  expect(await me.as.mutation(api.security.confirmEmailChange, { code: "123456" })).toEqual({ ok: true });
  const changed = await t.run(async (ctx) =>
    (await ctx.db.system.query("_scheduled_functions").collect())
      .filter((s) => s.name.includes("sendSecurityEmail"))
      .map((s) => s.args[0] as { to: string; subject: string })
      .find((a) => a.subject === "Your sign-in email changed"),
  );
  expect(changed?.to).toBe("maya@example.com");
});
