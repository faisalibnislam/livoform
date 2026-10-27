import { expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { backend, form, person, response } from "./fixtures.helpers";

/**
 * Deleted responses wait 30 days in a bin, comments and all, and can be put
 * back. After that they go for good.
 */

test("a deleted response can be restored with its comments, and the counts follow", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId);
  const responseId = await response(t, formId, owner.userId, { respondentName: "Sam" });
  await t.run((ctx) => ctx.db.patch(formId, { responsesCount: 1, completedCount: 1 }));
  await t.run(async (ctx) => {
    const first = await ctx.db.insert("comments", { formId, responseId, authorId: owner.userId, body: "Call back", resolved: false, createdAt: Date.now() });
    await ctx.db.insert("comments", { formId, responseId, parentId: first, authorId: owner.userId, body: "Done", resolved: false, createdAt: Date.now() + 1 });
  });

  const bin = await owner.as.mutation(api.responses.remove, { ids: [responseId] });
  expect(bin).toHaveLength(1);
  expect(await t.run((ctx) => ctx.db.get(responseId))).toBeNull();
  expect((await t.run((ctx) => ctx.db.get(formId)))!.responsesCount).toBe(0);
  expect(await owner.as.query(api.responses.deleted, { formId })).toEqual([expect.objectContaining({ who: "Sam" })]);

  expect(await owner.as.mutation(api.responses.restore, { ids: bin })).toBe(1);
  const back = await t.run((ctx) => ctx.db.query("responses").collect());
  expect(back).toEqual([expect.objectContaining({ respondentName: "Sam", formId })]);
  const comments = await t.run((ctx) => ctx.db.query("comments").collect());
  const top = comments.find((c) => c.body === "Call back")!;
  expect(top.responseId).toBe(back[0]!._id);
  expect(comments.find((c) => c.body === "Done")!.parentId).toBe(top._id);
  expect((await t.run((ctx) => ctx.db.get(formId)))!.responsesCount).toBe(1);
  expect(await owner.as.query(api.responses.deleted, { formId })).toEqual([]);
});

test("someone without edit rights can't restore, and the bin empties after 30 days", async () => {
  vi.useFakeTimers();
  try {
    const t = backend();
    const owner = await person(t, "owner@example.com");
    const stranger = await person(t, "stranger@example.com");
    const formId = await form(t, owner.userId);
    const responseId = await response(t, formId, owner.userId);
    const bin = await owner.as.mutation(api.responses.remove, { ids: [responseId] });
    await expect(stranger.as.mutation(api.responses.restore, { ids: bin })).rejects.toThrow();

    vi.advanceTimersByTime(31 * 86_400_000);
    await t.mutation(internal.responses.purgeBin, {});
    expect(await t.run((ctx) => ctx.db.query("deletedResponses").collect())).toEqual([]);
  } finally {
    vi.useRealTimers();
  }
});

test("a link to a response still opens it after it is deleted and restored, even twice", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const stranger = await person(t, "stranger@example.com");
  const formId = await form(t, owner.userId);
  const first = await response(t, formId, owner.userId, { respondentName: "Sam" });

  await owner.as.mutation(api.responses.restore, { ids: await owner.as.mutation(api.responses.remove, { ids: [first] }) });
  const second = (await t.run((ctx) => ctx.db.query("responses").collect()))[0]!._id;
  expect(second).not.toBe(first);
  expect(await owner.as.query(api.responses.get, { responseId: first })).toMatchObject({ _id: second });

  await owner.as.mutation(api.responses.restore, { ids: await owner.as.mutation(api.responses.remove, { ids: [second] }) });
  const third = (await t.run((ctx) => ctx.db.query("responses").collect()))[0]!._id;
  expect(await owner.as.query(api.responses.get, { responseId: first })).toMatchObject({ _id: third });
  expect(await owner.as.query(api.responses.get, { responseId: second })).toMatchObject({ _id: third });
  // The old id is no way around access.
  await expect(stranger.as.query(api.responses.get, { responseId: first })).rejects.toThrow();
});
