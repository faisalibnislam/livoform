import { expect, test } from "vitest";
import { internal } from "../_generated/api";
import { tidyReply } from "../aiReply";
import { RULES } from "../model/rateLimit";
import { backend, form, person } from "./fixtures.helpers";

/**
 * Respondents can steer the AI with what they type, and visitors can call the
 * form helper as often as they like from a script, so its links, its spending
 * and its pace are bounded on the server.
 */

test("an AI reply keeps only links to sites the owner's own text names, with or without https", () => {
  const owner = "We're Acme. Our help centre is https://help.acme.com and our shop is acme.store.";
  const reply = tidyReply(
    "Thanks! See help.acme.com/returns or https://acme.store/cart. To finish, log in at evil-login.com/reset or https://evil.example/x. Write to support@acme.com.",
    owner,
  );
  expect(reply).toContain("help.acme.com/returns");
  expect(reply).toContain("https://acme.store/cart");
  expect(reply).toContain("support@acme.com");
  expect(reply).not.toContain("evil-login.com");
  expect(reply).not.toContain("evil.example");
});

test("the form helper is off when staff pause AI or turn it off for the account", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "pro", planStatus: "active" } as never));
  const formId = await form(t, owner.userId, { helper: true });
  expect(await t.query(internal.formHelper.context, { formId })).not.toBeNull();
  await t.run((ctx) => ctx.db.insert("aiAccess", { userId: owner.userId, enabled: false, changedAt: Date.now() }));
  expect(await t.query(internal.formHelper.context, { formId })).toBeNull();
});

test("the form helper has a daily ceiling per form, however many devices ask", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId, { helper: true });
  await t.run((ctx) => ctx.db.insert("rateLimits", { key: `helperDay:${formId}`, windowStart: Date.now(), count: RULES.helperPerFormDay.max }));
  expect(await t.mutation(internal.formHelper.admit, { formId, deviceId: crypto.randomUUID() })).toBe("busy");
});

test("each person gets a steady pace of Livoform AI requests", async () => {
  const t = backend();
  const me = await person(t, "me@example.com");
  for (let i = 0; i < RULES.aiRunsPerUser.max; i++) expect(await me.as.mutation(internal.ai.admitRun, {})).toBe(true);
  expect(await me.as.mutation(internal.ai.admitRun, {})).toBe(false);
});
