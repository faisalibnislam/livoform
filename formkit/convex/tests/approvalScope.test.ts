import { expect, test } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { backend, form, person, type Backend } from "./fixtures.helpers";

/**
 * Approving a form is for its own company's owner and admins. An admin of a
 * different company the same person owns runs that company, not this one.
 */

async function company(t: Backend, ownerId: Id<"users">, name: string) {
  return await t.run((ctx) => ctx.db.insert("companies", { ownerId, name }));
}
async function admin(t: Backend, ownerId: Id<"users">, companyId: Id<"companies">, userId: Id<"users">) {
  await t.run(async (ctx) => {
    const u = await ctx.db.get(userId);
    await ctx.db.insert("teamMembers", { ownerId, companyId, userId, email: u!.email!, role: "admin", status: "active", invitedAt: Date.now() } as never);
  });
}

test("an admin of one company can't approve forms in the owner's other company", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const main = await company(t, owner.userId, "Main");
  const side = await company(t, owner.userId, "Side");
  const sideAdmin = await person(t, "side-admin@example.com");
  await admin(t, owner.userId, side, sideAdmin.userId);
  const asked = await person(t, "asker@example.com");
  const formId = await form(t, owner.userId, {
    brand: main,
    status: "draft",
    approval: { state: "pending", by: asked.userId, at: Date.now() },
  });

  await expect(sideAdmin.as.mutation(api.approvals.approve, { formId })).rejects.toThrow();
  await expect(sideAdmin.as.mutation(api.approvals.decline, { formId })).rejects.toThrow();
  expect(await sideAdmin.as.query(api.approvals.waiting, {})).toEqual([]);
});
