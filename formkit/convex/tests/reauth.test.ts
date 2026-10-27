import { afterEach, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { totpAt } from "../model/totp";
import { backend, form, person, type Backend } from "./fixtures.helpers";

/**
 * Sensitive changes need a session signed in, or confirmed, in the last ten
 * minutes (model/identity.ts requireRecentAuth): a stolen session cookie alone
 * can't add a passkey, move the sign-in email, make API keys or wipe data.
 */

afterEach(() => vi.useRealTimers());

const LATER = 11 * 60_000;

async function oldSession(t: Backend, email: string) {
  const me = await person(t, email);
  vi.advanceTimersByTime(LATER);
  return me;
}

test("a session signed in long ago must confirm before sensitive changes", async () => {
  vi.useFakeTimers();
  const t = backend();
  const me = await oldSession(t, "me@example.com");
  const reauth = { data: expect.objectContaining({ code: "reauth" }) };

  await expect(me.as.mutation(api.security.requestEmailChange, { email: "new@example.com" })).rejects.toMatchObject(reauth);
  await expect(me.as.mutation(api.security.startTwoFactor, {})).rejects.toMatchObject(reauth);
  await expect(me.as.mutation(api.passkeys.registerOptions, {})).rejects.toMatchObject(reauth);
  await expect(me.as.mutation(api.controls.createApiKey, { name: "x", scopes: ["forms:read"] })).rejects.toMatchObject(reauth);
  await expect(me.as.mutation(api.security.deleteAccount, { confirm: "delete" })).rejects.toMatchObject(reauth);
  await expect(me.as.mutation(api.forms.purge, { all: true })).rejects.toMatchObject(reauth);
  await expect(
    me.as.mutation(api.users.setPreferences, { emailPrefs: { to: "elsewhere@example.com" } }),
  ).rejects.toMatchObject(reauth);
  // Everyday changes don't ask.
  await expect(me.as.mutation(api.users.setPreferences, { appTheme: "dark" } as never)).resolves.toBeNull();
});

test("a fresh sign-in counts as confirmed", async () => {
  vi.useFakeTimers();
  const t = backend();
  const me = await person(t, "me@example.com");
  await expect(me.as.mutation(api.controls.createApiKey, { name: "x", scopes: ["forms:read"] })).resolves.toMatch(/^fk_live_/);
});

test("confirming with the authenticator code lets changes through for ten minutes", async () => {
  vi.useFakeTimers();
  const t = backend();
  const me = await person(t, "me@example.com");
  const { secret } = await me.as.mutation(api.security.startTwoFactor, {});
  expect((await me.as.mutation(api.security.enableTwoFactor, { code: totpAt(secret, Date.now()) })).ok).toBe(true);
  vi.advanceTimersByTime(LATER);

  expect(await me.as.query(api.security.reauthMethods, {})).toEqual({ password: false, code: true });
  expect(await me.as.mutation(api.security.reauthWithCode, { code: "000000" })).toMatchObject({ ok: false });
  expect(await me.as.mutation(api.security.reauthWithCode, { code: totpAt(secret, Date.now() + 30_000) })).toEqual({ ok: true });
  await expect(me.as.mutation(api.controls.createApiKey, { name: "x", scopes: ["forms:read"] })).resolves.toMatch(/^fk_live_/);

  vi.advanceTimersByTime(LATER);
  await expect(me.as.mutation(api.controls.createApiKey, { name: "y", scopes: ["forms:read"] })).rejects.toMatchObject({
    data: expect.objectContaining({ code: "reauth" }),
  });
});

test("deleting a few responses doesn't ask; deleting many does", async () => {
  vi.useFakeTimers();
  const t = backend();
  const me = await oldSession(t, "me@example.com");
  const formId = await form(t, me.userId);
  const ids = await t.run(async (ctx) => {
    const out = [];
    for (let i = 0; i < 30; i++) {
      out.push(
        await ctx.db.insert("responses", {
          formId,
          ownerId: me.userId,
          submittedAt: Date.now(),
          partial: false,
          answeredCount: 0,
          totalCount: 0,
          answers: [],
          status: "new",
        } as never),
      );
    }
    return out;
  });
  await expect(me.as.mutation(api.responses.remove, { ids: ids.slice(0, 3) })).resolves.toHaveLength(3);
  await expect(me.as.mutation(api.responses.remove, { ids: ids.slice(3) })).rejects.toMatchObject({
    data: expect.objectContaining({ code: "reauth" }),
  });
});
