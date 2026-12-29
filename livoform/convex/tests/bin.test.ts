import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { backend, form, member, person } from "./fixtures.helpers";

/** Emptying the bin can't be undone, so it takes only the forms the bin showed. */

async function setup() {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const company = await t.run((ctx) => ctx.db.insert("companies", { ownerId: owner.userId, name: "Involets" }));
  const deletedAt = Date.now();
  await form(t, owner.userId, { title: "Personal, binned", deletedAt });
  await form(t, owner.userId, { title: "Personal, kept" });
  await form(t, owner.userId, { title: "Involets, binned", brand: company, deletedAt });
  const left = async () => (await t.run((ctx) => ctx.db.query("forms").collect())).map((f) => f.title).sort();
  const work = (userId: typeof owner.userId, space: string | undefined) => t.run((ctx) => ctx.db.patch(userId, { space }));
  return { t, owner, company, left, work };
}

test("emptying the bin leaves other companies' bins alone", async () => {
  const { owner, company, left, work } = await setup();
  const shown = await owner.as.query(api.forms.list, { filter: "deleted" });
  expect(shown.counts.deleted).toBe(1);
  await owner.as.mutation(api.forms.purge, { all: true });
  expect(await left()).toEqual(["Involets, binned", "Personal, kept"]);

  await work(owner.userId, company);
  await owner.as.mutation(api.forms.purge, { all: true });
  expect(await left()).toEqual(["Personal, kept"]);
});

test("a member looking at a company's bin cannot empty it, nor their own by mistake", async () => {
  const { t, owner, left, work } = await setup();
  const editor = await person(t, "editor@example.com");
  await member(t, owner.userId, editor, "admin");
  await form(t, editor.userId, { title: "Editor's own, binned", deletedAt: Date.now() });
  await work(editor.userId, `me:${owner.userId}`);
  expect((await editor.as.query(api.forms.list, { filter: "deleted" })).owns).toBe(false);
  await expect(editor.as.mutation(api.forms.purge, { all: true })).rejects.toThrow(/owner/);
  expect(await left()).toHaveLength(4);
  expect((await owner.as.query(api.forms.list, { filter: "deleted" })).owns).toBe(true);
});
