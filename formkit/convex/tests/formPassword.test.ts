import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { backend, form, person } from "./fixtures.helpers";
import { RULES } from "../model/rateLimit";

async function setup() {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId, { status: "draft", slug: "locked", security: { spam: false, rateLimit: false, multiple: true } });
  const q = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Name" });
  await owner.as.mutation(api.forms.publish, { formId });
  await owner.as.action(api.forms.setPassword, { formId, password: "open sesame" });
  return { t, owner, formId, q };
}

test("the password is stored slowly hashed and opens the form through an unlock", async () => {
  const { t, formId, q } = await setup();
  const stored = (await t.run((ctx) => ctx.db.get(formId)))!.security as { passwordHash: string };
  expect(stored.passwordHash).toMatch(/^pbkdf2\$600000\$[0-9a-f]{64}$/);

  expect(await t.query(api.publicForm.bySlug, { slug: "locked", password: "open sesame" })).toMatchObject({ state: "locked" });
  expect(await t.action(api.publicForm.unlock, { slug: "locked", password: "nope", deviceId: "d" })).toEqual({ problem: "wrong" });
  const { token } = await t.action(api.publicForm.unlock, { slug: "locked", password: "open sesame", deviceId: "d" });
  expect(token).toBeTruthy();
  expect(await t.query(api.publicForm.bySlug, { slug: "locked", unlock: token })).toMatchObject({ state: "open" });

  const send = (unlock?: string) => t.mutation(api.publicForm.submit, { formId, partial: false, unlock, answers: [{ blockId: q, value: "Ada" }] });
  await expect(send()).rejects.toThrow(/needs its password/);
  await expect(send(token)).resolves.toBeTruthy();
});

test("a new password ends earlier unlocks", async () => {
  const { t, owner, formId } = await setup();
  const { token } = await t.action(api.publicForm.unlock, { slug: "locked", password: "open sesame" });
  await owner.as.action(api.forms.setPassword, { formId, password: "something else" });
  expect(await t.query(api.publicForm.bySlug, { slug: "locked", unlock: token })).toMatchObject({ state: "locked" });
});

test("guesses are limited per device", async () => {
  const { t } = await setup();
  for (let i = 0; i < RULES.unlocksPerDevice.max; i++) {
    expect(await t.action(api.publicForm.unlock, { slug: "locked", password: `guess ${i}`, deviceId: "bot" })).toEqual({ problem: "wrong" });
  }
  // Even the right password waits once the device has used its tries.
  expect(await t.action(api.publicForm.unlock, { slug: "locked", password: "open sesame", deviceId: "bot" })).toEqual({ problem: "slow" });
});

test("a password stored the old way opens nothing until the owner sets it again", async () => {
  const { t, owner, formId } = await setup();
  await t.run(async (ctx) => {
    const f = (await ctx.db.get(formId))!;
    await ctx.db.patch(formId, { security: { ...(f.security as object), passwordHash: "a".repeat(64) } });
  });
  expect(await t.query(api.publicForm.bySlug, { slug: "locked" })).toMatchObject({ state: "locked", reset: true });
  expect(await t.action(api.publicForm.unlock, { slug: "locked", password: "open sesame" })).toEqual({ problem: "reset" });
  const seen = await owner.as.query(api.forms.get, { formId });
  expect((seen as { security: { passwordReset: boolean; passwordSet: boolean } }).security).toMatchObject({ passwordReset: true, passwordSet: false });
  await owner.as.action(api.forms.setPassword, { formId, password: "open sesame" });
  expect((await t.action(api.publicForm.unlock, { slug: "locked", password: "open sesame" })).token).toBeTruthy();
});

test("a password hashed with fewer rounds still opens the form, and is made stronger then", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const salt = "a1b2c3d4e5f60718293a4b5c6d7e8f90";
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("open sesame"), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100_000 }, key, 256);
  const old = `pbkdf2$100000$${Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("")}`;
  const formId = await form(t, owner.userId, { slug: "older", security: { password: true, passwordSalt: salt, passwordHash: old } });
  expect(await t.action(api.publicForm.unlock, { slug: "older", password: "open sesame" })).toMatchObject({ token: expect.any(String) });
  const stored = ((await t.run((ctx) => ctx.db.get(formId)))!.security as { passwordHash: string }).passwordHash;
  expect(stored).toMatch(/^pbkdf2\$600000\$/);
  expect(await t.action(api.publicForm.unlock, { slug: "older", password: "open sesame" })).toMatchObject({ token: expect.any(String) });
});
