import { expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import { backend, makeStaff, person, type Backend } from "./fixtures.helpers";

/**
 * Owners hold every permission. Whoever manages the team ("team") can add and
 * move people, but only an owner makes or unmakes an owner, or hands out
 * "team" itself, and nobody edits their own permissions.
 */

async function staff(t: Backend, email: string, role: string) {
  const who = await person(t, email);
  await makeStaff(t, who, role);
  return who;
}

test("an admin with the team permission can't create or remove owners", async () => {
  const t = backend();
  const owner = await staff(t, "owner@livoform.com", "owner");
  const admin = await staff(t, "admin@livoform.com", "admin");
  await owner.as.mutation(api.admin.setStaffPermission, { userId: admin.userId, permission: "team", on: true });
  const second = await person(t, "second@example.com");

  await expect(admin.as.mutation(api.admin.setStaffRole, { userId: second.userId, role: "owner" })).rejects.toThrow(/Only an owner/);
  await expect(admin.as.mutation(api.admin.setStaffRole, { userId: owner.userId, role: "none" })).rejects.toThrow(/Only an owner/);
  // Ordinary moves still work.
  await expect(admin.as.mutation(api.admin.setStaffRole, { userId: second.userId, role: "support" })).resolves.toBeNull();
  await expect(owner.as.mutation(api.admin.setStaffRole, { userId: second.userId, role: "owner" })).resolves.toBeNull();
});

test("only real permissions are given, \"team\" only by an owner, and never to yourself", async () => {
  const t = backend();
  const owner = await staff(t, "owner@livoform.com", "owner");
  const admin = await staff(t, "admin@livoform.com", "admin");
  const support = await staff(t, "support@livoform.com", "support");
  await owner.as.mutation(api.admin.setStaffPermission, { userId: admin.userId, permission: "team", on: true });

  await expect(admin.as.mutation(api.admin.setStaffPermission, { userId: support.userId, permission: "god", on: true })).rejects.toThrow(/not a permission/);
  await expect(admin.as.mutation(api.admin.setStaffPermission, { userId: support.userId, permission: "team", on: true })).rejects.toThrow(/Only an owner/);
  await expect(admin.as.mutation(api.admin.setRolePermission, { role: "support", permission: "team", on: true })).rejects.toThrow(/Only an owner/);
  await expect(admin.as.mutation(api.admin.setStaffPermission, { userId: admin.userId, permission: "billing", on: false })).rejects.toThrow(/your own/);
  await expect(admin.as.mutation(api.admin.setStaffPermission, { userId: support.userId, permission: "moderation", on: true })).resolves.toBeNull();
});

test("only those who manage the team read the audit log", async () => {
  const t = backend();
  const owner = await staff(t, "owner@livoform.com", "owner");
  const support = await staff(t, "support@livoform.com", "support");
  await expect(owner.as.query(api.admin.audit, {})).resolves.toEqual(expect.any(Array));
  await expect(support.as.query(api.admin.audit, {})).rejects.toThrow(/team/);
  // Support keeps the email log: seeing accounts is part of their role.
  await expect(support.as.query(api.admin.mail, {})).resolves.toBeTruthy();
});

test("a sign-in domain is verified only if it is still the one whose record was found", async () => {
  const t = backend();
  const me = await person(t, "me@acme.com");
  await t.run((ctx) => ctx.db.patch(me.userId, { sso: { domain: "other.com", token: "t2", verified: false, enforce: false, providers: ["google"] } } as never));
  await me.as.mutation(internal.sso.markVerified, { domain: "acme.com", token: "t1" });
  expect((await t.run((ctx) => ctx.db.get(me.userId)))!.sso).toMatchObject({ domain: "other.com", verified: false });
  await me.as.mutation(internal.sso.markVerified, { domain: "other.com", token: "t2" });
  expect((await t.run((ctx) => ctx.db.get(me.userId)))!.sso).toMatchObject({ verified: true });
});
