import { afterEach, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { backend, person, type Backend } from "./fixtures.helpers";
import { totpAt } from "../model/totp";
import { unseal } from "../model/sealed";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

/** Turns two-factor on for someone and returns the plain secret. */
async function withTwoFactor(t: Backend, who: Awaited<ReturnType<typeof person>>) {
  const { secret } = await who.as.mutation(api.security.startTwoFactor, {});
  const on = await who.as.mutation(api.security.enableTwoFactor, { code: totpAt(secret, Date.now()) });
  expect(on.ok).toBe(true);
  return secret;
}

/** Another session for the same person, which has not given its code yet. */
async function newSession(t: Backend, userId: Awaited<ReturnType<typeof person>>["userId"]) {
  const sessionId = await t.run((ctx) => ctx.db.insert("authSessions", { userId, expirationTime: Date.now() + 86_400_000 }));
  return t.withIdentity({ subject: `${userId}|${sessionId}` });
}

test("wrong codes count on the account, so new sessions do not buy more guesses", async () => {
  vi.useFakeTimers();
  const t = backend();
  const me = await person(t, "me@example.com");
  const secret = await withTwoFactor(t, me);
  for (let i = 0; i < 5; i++) {
    const s = await newSession(t, me.userId);
    expect((await s.mutation(api.security.verifySession, { code: "000000" })).ok).toBe(false);
  }
  // Locked: even the right code waits, in any session.
  const s = await newSession(t, me.userId);
  const locked = await s.mutation(api.security.verifySession, { code: totpAt(secret, Date.now()) });
  expect(locked).toMatchObject({ ok: false, message: expect.stringMatching(/Too many tries/) });

  // Five minutes the first time; the next lock is longer.
  vi.advanceTimersByTime(5 * 60_000 + 1);
  for (let i = 0; i < 5; i++) await s.mutation(api.security.verifySession, { code: "000000" });
  vi.advanceTimersByTime(5 * 60_000 + 1);
  expect((await s.mutation(api.security.verifySession, { code: totpAt(secret, Date.now()) })).ok).toBe(false);
  vi.advanceTimersByTime(5 * 60_000 + 1);
  expect((await s.mutation(api.security.verifySession, { code: totpAt(secret, Date.now()) })).ok).toBe(true);
  expect((await t.run((ctx) => ctx.db.get(me.userId)))!.twoFactorLock).toBeUndefined();
});

test("with SECRETS_KEY set, the authenticator secret is kept encrypted", async () => {
  vi.stubEnv("SECRETS_KEY", btoa(String.fromCharCode(...new Uint8Array(32).fill(7))));
  const t = backend();
  const me = await person(t, "me@example.com");
  const secret = await withTwoFactor(t, me);
  const stored = (await t.run((ctx) => ctx.db.get(me.userId)))!.twoFactor!.secret;
  expect(stored).toMatch(/^v1:/);
  expect(await unseal(stored)).toBe(secret);
});

test("production will not store a secret unencrypted", async () => {
  vi.stubEnv("SITE_URL", "https://livoform.com");
  vi.stubEnv("SECRETS_KEY", "");
  const { seal } = await import("../model/sealed");
  await expect(seal("sk_live_x")).rejects.toThrow(/SECRETS_KEY/);
  vi.stubEnv("SITE_URL", "http://localhost:3000");
  await expect(seal("sk_test_x")).resolves.toBe("sk_test_x");
});

test("staff without two-factor are kept out of the console until they turn it on", async () => {
  const t = backend();
  const staff = await person(t, "staff@example.com");
  await t.run((ctx) => ctx.db.patch(staff.userId, { staffRole: "owner" }));
  expect(await staff.as.query(api.admin.who, {})).toMatchObject({ staff: { twoFactor: false } });
  await expect(staff.as.query(api.admin.overview, {})).rejects.toThrow(/two-factor/);
  await withTwoFactor(t, staff);
  await expect(staff.as.query(api.admin.overview, {})).resolves.toBeTruthy();
});
