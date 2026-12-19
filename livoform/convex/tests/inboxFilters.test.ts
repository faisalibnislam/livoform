import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { backend, form, person, response } from "./fixtures.helpers";

test("the inbox narrows by status, tag and time", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId);
  const day = 86_400_000;
  const now = Date.now();
  await response(t, formId, owner.userId, { status: "new", tags: ["Lead"], submittedAt: now - 1000 });
  await response(t, formId, owner.userId, { status: "reviewed", tags: ["lead", "vip"], submittedAt: now - 2 * day });
  await response(t, formId, owner.userId, { status: "read", submittedAt: now - 40 * day });
  const rows = async (extra: Record<string, unknown>) =>
    (await owner.as.query(api.responses.rows, { formId, kind: "all", order: "desc", limit: 50, ...extra })).rows.length;
  expect(await rows({})).toBe(3);
  expect(await rows({ status: "new" })).toBe(1);
  expect(await rows({ tag: "LEAD" })).toBe(2);
  expect(await rows({ since: now - 7 * day })).toBe(2);
  expect(await rows({ tag: "lead", status: "reviewed", since: now - 7 * day })).toBe(1);
});

test("the list counts files, and opening a response gives their links", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId);
  const answers = await t.run(async (ctx) => {
    const blockId = await ctx.db.insert("blocks", { formId, kind: "field", type: "voice", title: "Say hello", order: 0 } as never);
    const fileId = await ctx.storage.store(new Blob(["hello"], { type: "audio/webm" }));
    return [{ blockId, question: "Say hello", fileId, fileName: "hello.webm" }];
  });
  const id = await response(t, formId, owner.userId, { answers });
  const { rows } = await owner.as.query(api.responses.rows, { formId, kind: "all", order: "desc", limit: 50 });
  expect(rows[0]).toMatchObject({ fileCount: 1, files: [], statusInfo: { label: "New", tone: "info" } });
  const opened = await owner.as.query(api.responses.get, { responseId: id });
  expect(opened?.files).toHaveLength(1);
  expect(opened?.files[0]).toMatchObject({ name: "hello.webm", url: expect.any(String) });
});
