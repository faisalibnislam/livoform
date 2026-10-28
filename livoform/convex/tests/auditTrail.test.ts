import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { totpAt } from "../model/totp";
import { backend, form, person } from "./fixtures.helpers";

/**
 * On every plan, the account keeps a record of changes to how it is reached
 * and of who or what can get its data out, and the person can read it in
 * Settings → Account.
 */

test("security changes and grants of access are recorded on the free plan too", async () => {
  const t = backend();
  const me = await person(t, "free@example.com");
  const { secret } = await me.as.mutation(api.security.startTwoFactor, {});
  await me.as.mutation(api.security.enableTwoFactor, { code: totpAt(secret, Date.now()) });
  await me.as.mutation(api.controls.createApiKey, { name: "Zapier", scopes: ["forms:read"] });
  const formId = await form(t, me.userId, { title: "Sign-ups" });
  await me.as.mutation(api.collaborators.invite, { formId, email: "friend@example.com", role: "viewer" });

  const rows = await t.run((ctx) => ctx.db.query("accountAudit").collect());
  expect(rows.map((r) => [r.kind, r.action])).toEqual(
    expect.arrayContaining([
      ["security", "Two-factor is on"],
      ["access", "Created an API key"],
      ["access", "Shared Sign-ups with friend@example.com as Viewer"],
    ]),
  );
  const seen = await me.as.query(api.security.activity, {});
  expect(seen.map((r) => r.action)).toContain("Two-factor is on");
});

test("webhooks added and removed are recorded against the form's account", async () => {
  const t = backend();
  const me = await person(t, "pro@example.com");
  await t.run((ctx) => ctx.db.patch(me.userId, { plan: "pro", planStatus: "active" } as never));
  const formId = await form(t, me.userId, { title: "Leads" });
  const { id } = await me.as.mutation(api.connections.add, { formId, kind: "webhook", url: "https://hooks.example.com/in" });
  await me.as.mutation(api.connections.remove, { connectionId: id });
  const rows = await t.run((ctx) => ctx.db.query("accountAudit").collect());
  expect(rows.filter((r) => r.kind === "data").map((r) => r.action)).toEqual([
    "Sent responses from Leads to a webhook",
    "Stopped sending responses from Leads to a webhook",
  ]);
});
