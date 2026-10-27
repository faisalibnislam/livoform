import { expect, test } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { backend, form, person, type Backend } from "./fixtures.helpers";

/**
 * A form is published under its owner or one of the owner's own companies.
 * Another account's company would lend the form its name, logo, link, plan
 * and member list, so nobody may move a form there.
 */

async function company(t: Backend, ownerId: Id<"users">, handle: string) {
  return await t.run((ctx) => ctx.db.insert("companies", { ownerId, name: `${handle} Inc`, handle }));
}

/** An active member of a company. */
async function joins(t: Backend, ownerId: Id<"users">, companyId: Id<"companies">, userId: Id<"users">) {
  await t.run(async (ctx) => {
    const u = await ctx.db.get(userId);
    await ctx.db.insert("teamMembers", { ownerId, companyId, userId, email: u!.email!, role: "editor", status: "active", invitedAt: Date.now() } as never);
  });
}

test("the owner moves a form between their own names", async () => {
  const t = backend();
  const me = await person(t, "me@example.com");
  const studio = await company(t, me.userId, "studio");
  const formId = await form(t, me.userId);
  await me.as.mutation(api.forms.update, { formId, patch: { brand: studio } });
  await me.as.mutation(api.forms.update, { formId, patch: { brand: "me" } });
  expect((await t.run((ctx) => ctx.db.get(formId)))!.brand).toBe("me");
});

test("nobody can publish under another account's company", async () => {
  const t = backend();
  const victim = await person(t, "victim@example.com");
  const acme = await company(t, victim.userId, "acme");
  const attacker = await person(t, "attacker@example.com");
  const formId = await form(t, attacker.userId, { slug: "login" });

  await expect(attacker.as.mutation(api.forms.update, { formId, patch: { brand: acme } })).rejects.toThrow(/your own companies/);
  expect(await t.query(api.publicForm.bySlug, { slug: "login", handle: "acme" })).toBeNull();
});

test("a guest editor can't move the owner's form", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const guest = await person(t, "guest@example.com");
  const formId = await form(t, owner.userId);
  await t.run((ctx) =>
    ctx.db.insert("collaborators", { formId, userId: guest.userId, email: "guest@example.com", role: "editor", status: "active", invitedAt: Date.now() } as never),
  );
  await expect(guest.as.mutation(api.forms.update, { formId, patch: { brand: "me" as const, title: "x" } })).resolves.toBeNull();
  const theirs = await company(t, guest.userId, "guestco");
  await expect(guest.as.mutation(api.forms.update, { formId, patch: { brand: theirs } })).rejects.toThrow(/owner can move/);
});

test("a form already pointing at another account's company shows as its owner's", async () => {
  const t = backend();
  const victim = await person(t, "victim@example.com");
  const acme = await company(t, victim.userId, "acme");
  const staffer = await person(t, "staffer@example.com");
  await joins(t, victim.userId, acme, staffer.userId);
  const attacker = await person(t, "attacker@example.com");
  // Written directly, as an older version allowed.
  const formId = await form(t, attacker.userId, { slug: "login", brand: acme });

  expect(await t.query(api.publicForm.bySlug, { slug: "login", handle: "acme" })).toBeNull();
  const live = (await t.query(api.publicForm.bySlug, { slug: "login" })) as { brand: { name: string } };
  expect(live.brand.name).not.toBe("acme Inc");
  const people = await attacker.as.query(api.responses.assignees, { formId });
  expect(JSON.stringify(people)).not.toContain("staffer@example.com");
});
