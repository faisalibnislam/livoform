import { expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { dropFile, formFiles, userFiles } from "../model/keptFiles";
import { backend, form, person, response, type Backend } from "./fixtures.helpers";

/**
 * A stored file's id can be seen on a live form (a logo, a question's image),
 * so knowing one must not let anybody attach that file to their own things or
 * have it deleted. Each kept file records whose it is (model/keptFiles.ts).
 */

async function stored(t: Backend, type = "image/png") {
  return await t.run((ctx) => ctx.storage.store(new Blob([new Uint8Array(10)], { type })));
}
const exists = (t: Backend, id: Id<"_storage">) => t.run(async (ctx) => !!(await ctx.db.system.get(id)));

/** A published form whose theme carries a logo, owned by `email`. */
async function brandedForm(t: Backend, email: string) {
  const owner = await person(t, email);
  const formId = await form(t, owner.userId, { status: "draft" });
  const logo = await stored(t);
  await owner.as.mutation(api.forms.update, { formId, patch: { theme: { logos: [{ name: "Acme", storageId: logo }] } } });
  return { owner, formId, logo };
}

test("someone else's file can't go in your theme or on your question", async () => {
  const t = backend();
  const victim = await brandedForm(t, "victim@example.com");
  const attacker = await person(t, "attacker@example.com");
  const mine = await form(t, attacker.userId, { status: "draft" });

  await expect(
    attacker.as.mutation(api.forms.update, { formId: mine, patch: { theme: { logos: [{ name: "x", storageId: victim.logo }] } } }),
  ).rejects.toThrow(/can’t be used here/);
  await expect(
    attacker.as.mutation(api.blocks.add, { formId: mine, kind: "content", type: "image", imageId: victim.logo } as never),
  ).rejects.toThrow(/can’t be used here/);
  // Saving your own theme again, with the same logo, still works.
  await expect(
    victim.owner.as.mutation(api.forms.update, {
      formId: victim.formId,
      patch: { theme: { logos: [{ name: "Acme", storageId: victim.logo }], accent: "#123456" } },
    }),
  ).resolves.toBeNull();
});

test("a live form shows its theme without storage ids", async () => {
  const t = backend();
  const victim = await brandedForm(t, "victim@example.com");
  await victim.owner.as.mutation(api.forms.publish, { formId: victim.formId });
  const slug = await t.run(async (ctx) => (await ctx.db.get(victim.formId))!.slug);
  const live = (await t.query(api.publicForm.bySlug, { slug })) as { theme: unknown; logos: { name: string }[] };
  expect(JSON.stringify(live.theme)).not.toContain(victim.logo);
  expect(live.logos).toEqual([expect.objectContaining({ name: "Acme" })]);
});

test("a respondent can't send someone else's file as an answer, and it is never deleted", async () => {
  const t = backend();
  const victim = await brandedForm(t, "victim@example.com");
  const attacker = await person(t, "attacker@example.com");
  const formId = await form(t, attacker.userId, { status: "draft", security: { spam: false, rateLimit: false, multiple: true } });
  const voice = await attacker.as.mutation(api.blocks.add, { formId, kind: "field", type: "voice", title: "Say it" });
  await attacker.as.mutation(api.forms.publish, { formId });

  await expect(
    t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId: voice, fileId: victim.logo }] }),
  ).rejects.toThrow(/can’t be used here/);
  expect(await exists(t, victim.logo)).toBe(true);

  // A question from another form is refused too.
  const other = await victim.owner.as.mutation(api.blocks.add, { formId: victim.formId, kind: "field", type: "voice", title: "Theirs" });
  await expect(
    t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId: other, fileId: await stored(t, "audio/webm") }] }),
  ).rejects.toThrow(/isn’t for this form/);
});

test("replacing or erasing deletes only your own files", async () => {
  const t = backend();
  const a = await person(t, "a@example.com");
  const b = await person(t, "b@example.com");
  const [own, others, shared, legacyLogo, legacyTheme] = await Promise.all([stored(t), stored(t), stored(t), stored(t), stored(t)]);
  await t.run(async (ctx) => {
    const at = Date.now();
    await ctx.db.insert("keptFiles", { storageId: own, kind: "avatar", owner: userFiles(a.userId), at });
    await ctx.db.insert("keptFiles", { storageId: others, kind: "avatar", owner: userFiles(b.userId), at });
    await ctx.db.insert("keptFiles", { storageId: shared, kind: "theme", owner: "shared", at });
    await ctx.db.insert("keptFiles", { storageId: legacyLogo, kind: "logo", at });
    await ctx.db.insert("keptFiles", { storageId: legacyTheme, kind: "theme", at });
  });
  await t.run(async (ctx) => {
    for (const id of [own, others, shared, legacyLogo]) await dropFile(ctx, id, userFiles(a.userId));
    // Erasing an account also clears its old logos kept before owners existed, but not other kinds.
    for (const id of [legacyLogo, legacyTheme]) await dropFile(ctx, id, userFiles(a.userId), "logo");
  });
  expect(await exists(t, own)).toBe(false);
  expect(await exists(t, others)).toBe(true);
  expect(await exists(t, shared)).toBe(true);
  expect(await exists(t, legacyLogo)).toBe(false);
  expect(await exists(t, legacyTheme)).toBe(true);
});

test("stamping owners marks a file held by two owners as shared", async () => {
  const t = backend();
  const a = await person(t, "a@example.com");
  const b = await person(t, "b@example.com");
  const [single, both, answer] = await Promise.all([stored(t), stored(t), stored(t)]);
  const formA = await form(t, a.userId, { theme: { logos: [{ name: "a", storageId: single }, { name: "c", storageId: both }] } });
  await form(t, b.userId, { theme: { logos: [{ name: "c", storageId: both }] } });
  await t.run((ctx) => ctx.db.insert("keptFiles", { storageId: both, kind: "theme", at: Date.now() }));
  const blockId = await a.as.mutation(api.blocks.add, { formId: formA, kind: "field", type: "file", title: "CV" });
  await response(t, formA, a.userId, { answers: [{ blockId, question: "CV", fileId: answer }] });
  await t.action(internal.files.stampOwners, {});
  const owners = await t.run(async (ctx) => {
    const rows = await ctx.db.query("keptFiles").collect();
    return Object.fromEntries(rows.map((r) => [r.storageId, r.owner]));
  });
  expect(owners[single]).toBe(userFiles(a.userId));
  expect(owners[both]).toBe("shared");
  expect(owners[answer]).toBe(formFiles(formA));
});
