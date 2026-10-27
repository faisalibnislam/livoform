import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { backend, form, person, solvedPass, type Backend } from "./fixtures.helpers";

/**
 * Anyone who opens a form can report it to Formkit's staff. Each report needs
 * a spam pass, reports are limited per device, and reports about a form that
 * is already waiting add to that one.
 */

async function setup(t: Backend) {
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId, { title: "Verify your bank account" });
  return { formId };
}

test("a report lands in the moderation queue, and more reports add to it", async () => {
  const t = backend();
  const { formId } = await setup(t);
  const device = crypto.randomUUID();
  expect(await t.mutation(api.publicForm.report, { formId, reason: "phishing", detail: "Asks for my PIN", pass: await solvedPass(t, formId), deviceId: device })).toBe("sent");
  expect(
    await t.mutation(api.publicForm.report, { formId, reason: "scam", contact: "me@example.com", pass: await solvedPass(t, formId), deviceId: crypto.randomUUID() }),
  ).toBe("sent");
  const rows = await t.run((ctx) => ctx.db.query("moderation").collect());
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ formId, state: "open", count: 2, contact: "me@example.com", formTitle: "Verify your bank account" });
  expect(rows[0]!.reason).toContain("Asks for my PIN");
});

test("a report needs a spam pass, and each device can only send a few", async () => {
  const t = backend();
  const { formId } = await setup(t);
  const fake = await t.run((ctx) => ctx.db.insert("humanPasses", { formId, at: Date.now(), puzzle: "x", bits: 16 }));
  await expect(t.mutation(api.publicForm.report, { formId, reason: "other", pass: fake })).rejects.toThrow(/person/);
  const device = crypto.randomUUID();
  const results = [];
  for (let i = 0; i < 4; i++) results.push(await t.mutation(api.publicForm.report, { formId, reason: "other", pass: await solvedPass(t, formId), deviceId: device }));
  expect(results).toEqual(["sent", "sent", "sent", "slow"]);
});
