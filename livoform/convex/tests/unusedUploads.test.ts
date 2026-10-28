import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { backend, form, person, type Backend } from "./fixtures.helpers";
import { platformValue } from "../model/identity";

afterEach(() => vi.useRealTimers());

const store = (t: Backend) => t.run((ctx) => ctx.storage.store(new Blob([new Uint8Array(1000)])));
const exists = (t: Backend, id: Awaited<ReturnType<typeof store>>) => t.run(async (ctx) => (await ctx.db.system.get(id)) !== null);
const report = (t: Backend) => t.run((ctx) => platformValue<{ orphans: number; checked: number; deleted: boolean }>(ctx, "files.sweepReport"));
const DAY = 24 * 60 * 60_000;

test("uploads nothing kept are reported, then deleted only once deletion is switched on", async () => {
  vi.useFakeTimers();
  const t = backend();
  const old = await store(t); // before the sweep ever ran: never looked at
  vi.advanceTimersByTime(1000);
  await t.action(internal.files.sweep, {}); // first run marks the start
  vi.advanceTimersByTime(1000);

  // One upload sent with a response, one never attached.
  const kept = await store(t);
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId, { status: "draft", security: { spam: false, rateLimit: false, multiple: true } });
  const q = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "file", title: "CV" });
  await owner.as.mutation(api.forms.publish, { formId });
  await t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId: q, fileId: kept, fileName: "cv.pdf" }] });
  const abandoned = await store(t);

  // Within the grace period nothing is counted.
  vi.advanceTimersByTime(DAY);
  await t.action(internal.files.sweep, {});
  expect(await report(t)).toMatchObject({ orphans: 0, deleted: false });

  vi.advanceTimersByTime(8 * DAY);
  await t.action(internal.files.sweep, {});
  expect(await report(t)).toMatchObject({ orphans: 1, checked: 2, deleted: false });
  expect(await exists(t, abandoned)).toBe(true);

  await t.run((ctx) => ctx.db.insert("platform", { key: "files.sweepDelete", value: true }));
  await t.action(internal.files.sweep, {});
  expect(await report(t)).toMatchObject({ orphans: 1, deleted: true });
  expect(await exists(t, abandoned)).toBe(false);
  expect(await exists(t, kept)).toBe(true);
  expect(await exists(t, old)).toBe(true);
});
