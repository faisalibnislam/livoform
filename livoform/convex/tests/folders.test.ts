import { expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { backend, form, member, person } from "./fixtures.helpers";

/**
 * Folders tidy a company's forms. They belong to the company, everyone in it
 * sees the same ones, and nothing done to a folder ever deletes a form.
 */

async function setup() {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const stranger = await person(t, "stranger@example.com");
  const make = (title: string, extra: Record<string, unknown> = {}) => form(t, owner.userId, { title, ...extra });
  const list = (args: Record<string, unknown> = {}) => owner.as.query(api.forms.list, args as never);
  const titles = async (args: Record<string, unknown> = {}) => (await list(args)).forms.map((f) => f.title);
  return { t, owner, stranger, make, list, titles };
}
type Fid = Id<"formFolders">;

test("a form goes into a folder, shows there, and comes back out", async () => {
  const { t, owner, make, list, titles } = await setup();
  const [a] = [await make("Onboarding"), await make("Survey")];
  const folder = await owner.as.mutation(api.folders.create, { name: "  Acme   Ltd " });
  const before = (await t.run((ctx) => ctx.db.get(a)))!.updatedAt;

  await owner.as.mutation(api.folders.move, { formIds: [a], folderId: folder });
  expect(await titles({ folder })).toEqual(["Onboarding"]);
  expect(await titles({ folder: "none" })).toEqual(["Survey"]);
  expect(await titles()).toHaveLength(2);
  const got = await list({ folder });
  expect(got.folders).toMatchObject([{ _id: folder, name: "Acme Ltd", parentId: null, count: 1 }]);
  expect(got).toMatchObject({ unfiled: 1, folder });
  expect(got.forms[0]).toMatchObject({ folder: { _id: folder, name: "Acme Ltd" } });
  // Tidying is not editing: the form keeps its place in "Last updated".
  expect((await t.run((ctx) => ctx.db.get(a)))!.updatedAt).toBe(before);

  await owner.as.mutation(api.folders.move, { formIds: [a], folderId: null });
  expect(await titles({ folder })).toEqual([]);
});

test("a folder shows what is in its own folders too, and folders stop at two levels", async () => {
  const { owner, make, list, titles } = await setup();
  const acme = await owner.as.mutation(api.folders.create, { name: "Acme" });
  const hiring = await owner.as.mutation(api.folders.create, { name: "Hiring", parentId: acme });
  await expect(owner.as.mutation(api.folders.create, { name: "Too deep", parentId: hiring })).rejects.toThrow(/two levels/);
  await owner.as.mutation(api.folders.move, { formIds: [await make("Brief")], folderId: acme });
  await owner.as.mutation(api.folders.move, { formIds: [await make("Job application")], folderId: hiring });
  expect((await titles({ folder: acme })).sort()).toEqual(["Brief", "Job application"]);
  expect(await titles({ folder: hiring })).toEqual(["Job application"]);
  const { folders, forms } = await list({ folder: hiring });
  expect(folders.map((f) => [f.name, f.count])).toEqual([["Acme", 2], ["Hiring", 1]]);
  expect(forms[0]!.folder!.name).toBe("Acme / Hiring");
});

test("search looks in every folder, whichever one is open", async () => {
  const { owner, make, titles } = await setup();
  const acme = await owner.as.mutation(api.folders.create, { name: "Acme" });
  await owner.as.mutation(api.folders.move, { formIds: [await make("Party sign-up")], folderId: acme });
  await make("Party survey");
  expect((await titles({ folder: "none", search: "party" })).sort()).toEqual(["Party sign-up", "Party survey"]);
});

test("deleting a folder keeps every form, and its own folders move up a level", async () => {
  vi.useFakeTimers();
  try {
    const { t, owner, make, list, titles } = await setup();
    const acme = await owner.as.mutation(api.folders.create, { name: "Acme" });
    const hiring = await owner.as.mutation(api.folders.create, { name: "Hiring", parentId: acme });
    const [brief, binned, job] = [await make("Brief"), await make("Binned", { deletedAt: Date.now() }), await make("Job")];
    await t.run(async (ctx) => {
      await ctx.db.patch(brief, { folderId: acme });
      await ctx.db.patch(binned, { folderId: acme });
      await ctx.db.patch(job, { folderId: hiring });
    });
    await owner.as.mutation(api.folders.remove, { folderId: acme });
    // At once, before the clean-up behind it has run.
    expect(await titles({ folder: "none" })).toEqual(["Brief"]);
    expect((await list()).folders).toMatchObject([{ _id: hiring, parentId: null, count: 1 }]);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const rows = await t.run((ctx) => ctx.db.query("forms").collect());
    expect(rows).toHaveLength(3);
    expect(rows.map((f) => [f.title, f.folderId ?? null]).sort()).toEqual([["Binned", null], ["Brief", null], ["Job", hiring]]);
    // A folder that has gone, from an old link, shows everything rather than an error.
    expect(await list({ folder: acme })).toMatchObject({ folder: "all" });
    expect(await list({ folder: "not-an-id" })).toMatchObject({ folder: "all" });
  } finally {
    vi.useRealTimers();
  }
});

test("a team shares its folders; view-only members and outsiders cannot change them", async () => {
  const { t, owner, stranger, make } = await setup();
  const [editor, viewer] = [await person(t, "editor@example.com"), await person(t, "viewer@example.com")];
  await member(t, owner.userId, editor, "editor");
  await member(t, owner.userId, viewer, "viewer");
  await t.run(async (ctx) => {
    for (const p of [editor, viewer]) await ctx.db.patch(p.userId, { space: `me:${owner.userId}` });
  });
  const id = await make("Brief");
  const folder = await editor.as.mutation(api.folders.create, { name: "Clients" });
  await editor.as.mutation(api.folders.move, { formIds: [id], folderId: folder });
  expect(await viewer.as.query(api.forms.list, { folder })).toMatchObject({ canOrganize: false, forms: [{ title: "Brief" }] });
  expect((await editor.as.query(api.forms.list, {})).canOrganize).toBe(true);

  for (const who of [viewer, stranger]) {
    await expect(who.as.mutation(api.folders.rename, { folderId: folder, name: "Mine" })).rejects.toThrow();
    await expect(who.as.mutation(api.folders.remove, { folderId: folder })).rejects.toThrow();
    await expect(who.as.mutation(api.folders.create, { name: "x", parentId: folder })).rejects.toThrow();
    await expect(who.as.mutation(api.folders.move, { formIds: [id], folderId: null })).rejects.toThrow();
  }
  await expect(viewer.as.mutation(api.folders.create, { name: "x" })).rejects.toThrow(/read-only/);
  expect((await stranger.as.query(api.forms.list, { folder })).folders).toEqual([]);
  expect((await t.run((ctx) => ctx.db.get(id)))!.folderId).toBe(folder);
});

test("someone added to one form can work on it but not file it", async () => {
  const { t, owner, stranger, make } = await setup();
  const id = await make("Brief");
  await t.run((ctx) =>
    ctx.db.insert("collaborators", { formId: id, userId: stranger.userId, email: "stranger@example.com", role: "editor", status: "active", invitedAt: Date.now() } as never),
  );
  await expect(stranger.as.mutation(api.folders.move, { formIds: [id], folderId: null })).rejects.toThrow();
  const theirs = await stranger.as.mutation(api.folders.create, { name: "Mine" });
  await expect(stranger.as.mutation(api.folders.move, { formIds: [id], folderId: theirs })).rejects.toThrow();
  await expect(owner.as.mutation(api.folders.move, { formIds: [id], folderId: theirs })).rejects.toThrow();
});

test("folders stay in their own company, and moving a form to another leaves its folder", async () => {
  const { t, owner, make, list } = await setup();
  const company = await t.run((ctx) => ctx.db.insert("companies", { ownerId: owner.userId, name: "Zebra" }));
  const personal = await owner.as.mutation(api.folders.create, { name: "Personal" });
  const [mine, theirs] = [await make("Mine"), await make("Zebra form", { brand: company })];
  // One bad form refuses the lot, so nothing is half moved.
  await expect(owner.as.mutation(api.folders.move, { formIds: [mine, theirs], folderId: personal })).rejects.toThrow(/same company/);
  expect((await list({ folder: personal })).forms).toEqual([]);
  await owner.as.mutation(api.folders.move, { formIds: [mine], folderId: personal });
  await owner.as.mutation(api.forms.update, { formId: mine, patch: { brand: company } });
  expect((await t.run((ctx) => ctx.db.get(mine)))!.folderId).toBeUndefined();

  // Deleting the company brings its forms home without its folders.
  await t.run((ctx) => ctx.db.patch(owner.userId, { space: company }));
  const inZebra = await owner.as.mutation(api.folders.create, { name: "Stripes" });
  await owner.as.mutation(api.folders.move, { formIds: [theirs], folderId: inZebra });
  await owner.as.mutation(api.companies.remove, { companyId: company, confirm: "Zebra" } as never);
  expect(await t.run((ctx) => ctx.db.get(inZebra))).toBeNull();
  expect((await t.run((ctx) => ctx.db.get(theirs)))!.folderId).toBeUndefined();
  expect((await list()).folders.map((f) => f.name)).toEqual(["Personal"]);
});

test("a form made or copied in a folder stays in it", async () => {
  const { t, owner } = await setup();
  const folder = await owner.as.mutation(api.folders.create, { name: "Acme" });
  const made = await owner.as.mutation(api.forms.create, { title: "New", folderId: folder });
  const copy = await owner.as.mutation(api.forms.duplicate, { formId: made });
  const at = (id: Id<"forms">) => t.run(async (ctx) => ((await ctx.db.get(id))!.folderId ?? null) as Fid | null);
  expect(await at(made)).toBe(folder);
  expect(await at(copy)).toBe(folder);
  // A folder deleted while the dialog was open does not stop the form being made.
  await t.run((ctx) => ctx.db.delete(folder));
  expect(await at(await owner.as.mutation(api.forms.create, { title: "Late", folderId: folder }))).toBeNull();
});

test("names are checked: not empty, not too long, not twice in one place", async () => {
  const { owner } = await setup();
  const acme = await owner.as.mutation(api.folders.create, { name: "Acme" });
  await expect(owner.as.mutation(api.folders.create, { name: "   " })).rejects.toThrow(/name/);
  await expect(owner.as.mutation(api.folders.create, { name: "acme" })).rejects.toThrow(/already/);
  const inside = await owner.as.mutation(api.folders.create, { name: "acme", parentId: acme });
  await owner.as.mutation(api.folders.rename, { folderId: inside, name: "ACME" });
  const north = await owner.as.mutation(api.folders.create, { name: "North" });
  await expect(owner.as.mutation(api.folders.rename, { folderId: north, name: "ACME" })).rejects.toThrow(/already/);
  await expect(owner.as.mutation(api.folders.create, { name: "x".repeat(200) })).rejects.toThrow(/60/);
});

test("the list comes a part at a time, sorted and counted over everything", async () => {
  const { t, owner, make, list, titles } = await setup();
  const id = await make("Form 000", { responsesCount: 0, updatedAt: 1 });
  await t.run(async (ctx) => {
    const { _id, _creationTime, ...row } = (await ctx.db.get(id))!;
    for (let i = 1; i < 130; i++)
      await ctx.db.insert("forms", { ...row, title: `Form ${String(i).padStart(3, "0")}`, slug: `f-${i}`, updatedAt: 1 + i, responsesCount: 130 - i, completedCount: i % 2 ? 0 : 1 });
  });
  const first = await list({ limit: 50 });
  expect(first.forms).toHaveLength(50);
  expect(first).toMatchObject({ total: 130, more: true, counts: { all: 130 } });
  expect(await list({ limit: 150 })).toMatchObject({ total: 130, more: false });
  expect((await titles({ limit: 2 }))).toEqual(["Form 129", "Form 128"]);
  expect((await titles({ limit: 2, sort: "title" }))).toEqual(["Form 000", "Form 001"]);
  expect((await titles({ limit: 2, sort: "responses" }))).toEqual(["Form 001", "Form 002"]);
  expect((await titles({ limit: 1, sort: "completion" }))).toEqual(["Form 128"]);
  // Pages open since before this change ask without a limit, and still get everything.
  expect(await titles()).toHaveLength(130);

  const folder = await owner.as.mutation(api.folders.create, { name: "Drafts only" });
  const draft = await make("A draft", { status: "draft" });
  await owner.as.mutation(api.folders.move, { formIds: [draft], folderId: folder });
  // The counts on the filters are for the open folder; the bin's is always the company's.
  await t.run((ctx) => ctx.db.patch(id, { deletedAt: Date.now() }));
  expect((await list({ folder })).counts).toMatchObject({ all: 1, draft: 1, published: 0, deleted: 1 });
  expect(await titles({ folder, filter: "deleted" })).toEqual(["Form 000"]);
});
