import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { backend, makeStaff, person } from "./fixtures.helpers";

/**
 * Staff see a customer's account only after the visit is recorded: in the
 * staff audit log, and as a notice to the customer.
 */
test("the support view shows an account only after the visit is recorded and the customer told", async () => {
  const t = backend();
  const staff = await person(t, "support@livoform.com");
  await makeStaff(t, staff, "support");
  const customer = await person(t, "customer@example.com");

  await expect(staff.as.query(api.admin.supportView, { userId: customer.userId })).rejects.toThrow(/console first/);
  await staff.as.mutation(api.admin.openSupportView, { userId: customer.userId });
  await expect(staff.as.query(api.admin.supportView, { userId: customer.userId })).resolves.toMatchObject({ email: "customer@example.com" });

  const audit = await t.run((ctx) => ctx.db.query("auditLog").collect());
  expect(audit.map((a) => a.action)).toContain("Opened an account in the support view");
  const told = await t.run(async (ctx) => (await ctx.db.query("inbox").collect()).filter((n) => n.userId === customer.userId));
  expect(told.map((n) => n.title)).toEqual(["Livoform support looked at your account"]);
  // Opening it again within the hour is logged but doesn't tell the customer twice.
  await staff.as.mutation(api.admin.openSupportView, { userId: customer.userId });
  expect(await t.run(async (ctx) => (await ctx.db.query("inbox").collect()).filter((n) => n.userId === customer.userId).length)).toBe(1);
});
