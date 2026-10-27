import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { looksActive } from "./model/uploads";
import { platformValue, setPlatformValue } from "./model/identity";

/**
 * Uploads nothing kept. A file is uploaded first and attached after (to a
 * response, an avatar, a logo, an image, a theme), so some are never
 * attached: a form left before sending, a picture picked and then
 * cancelled, or someone uploading without sending. Once a day this finds
 * them: files uploaded since the sweep first ran, more than GRACE_MS ago,
 * that no `keptFiles` row names.
 *
 * It only reports until the platform value `files.sweepDelete` is true
 * (set it in the Convex dashboard, table `platform`). The report is kept in
 * `files.sweepReport` and logged. Files from before the first run are
 * never looked at, since nothing recorded whether they were kept.
 */

/** How long an upload may wait to be attached: a partial can be finished days later, so generously. */
const GRACE_MS = 7 * 24 * 60 * 60_000;
const PAGE = 200;

export const sweepPage = internalMutation({
  args: { from: v.number(), until: v.number(), cursor: v.union(v.string(), v.null()), remove: v.boolean() },
  returns: v.object({ checked: v.number(), orphans: v.number(), bytes: v.number(), cursor: v.string(), done: v.boolean() }),
  handler: async (ctx, { from, until, cursor, remove }) => {
    const page = await ctx.db.system
      .query("_storage")
      .withIndex("by_creation_time", (q) => q.gt("_creationTime", from).lt("_creationTime", until))
      .paginate({ cursor, numItems: PAGE });
    let orphans = 0;
    let bytes = 0;
    for (const file of page.page) {
      const kept = await ctx.db
        .query("keptFiles")
        .withIndex("by_storage", (q) => q.eq("storageId", file._id))
        .first();
      if (kept) continue;
      orphans++;
      bytes += file.size;
      if (remove) await ctx.storage.delete(file._id);
    }
    return { checked: page.page.length, orphans, bytes, cursor: page.continueCursor, done: page.isDone };
  },
});

export const sweepStart = internalMutation({
  args: {},
  returns: v.union(v.object({ from: v.number(), remove: v.boolean() }), v.null()),
  handler: async (ctx) => {
    const from = await platformValue<number>(ctx, "files.sweepFrom");
    // The first run only marks where uploads start being tracked.
    if (from === null) {
      await setPlatformValue(ctx, "files.sweepFrom", Date.now());
      return null;
    }
    return { from, remove: (await platformValue<boolean>(ctx, "files.sweepDelete")) === true };
  },
});

export const sweepReport = internalMutation({
  args: { report: v.any() },
  returns: v.null(),
  handler: async (ctx, { report }) => {
    await setPlatformValue(ctx, "files.sweepReport", report);
    return null;
  },
});

/** Daily (crons.ts). */
export const sweep = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const start: { from: number; remove: boolean } | null = await ctx.runMutation(internal.files.sweepStart, {});
    if (!start) return null;
    const until = Date.now() - GRACE_MS;
    const total = { checked: 0, orphans: 0, bytes: 0 };
    let cursor: string | null = null;
    if (until > start.from) {
      for (;;) {
        const page: { checked: number; orphans: number; bytes: number; cursor: string; done: boolean } = await ctx.runMutation(
          internal.files.sweepPage,
          { from: start.from, until, cursor, remove: start.remove },
        );
        total.checked += page.checked;
        total.orphans += page.orphans;
        total.bytes += page.bytes;
        if (page.done) break;
        cursor = page.cursor;
      }
    }
    const report = { at: Date.now(), deleted: start.remove, ...total };
    console.log(`Unused uploads: ${total.orphans} of ${total.checked} (${Math.round(total.bytes / 1024)} KB)${start.remove ? ", deleted" : ", reported only"}`);
    await ctx.runMutation(internal.files.sweepReport, { report });
    return null;
  },
});

/* ---------- What answer files really are ----------

   A respondent's file is refused at sending when its type or name is a web
   page or script (model/uploads.ts). Both come from the browser, so right
   after a response is saved its files' first bytes are read too: one that is
   really HTML, SVG, XML or script is deleted and the answer says so. */

const SNIFF_BYTES = 512;

export const answerFiles = internalQuery({
  args: { responseId: v.id("responses") },
  returns: v.array(v.id("_storage")),
  handler: async (ctx, { responseId }) => {
    const r = await ctx.db.get(responseId);
    return (r?.answers ?? []).flatMap((a) => (a.fileId ? [a.fileId] : []));
  },
});

export const removeAnswerFile = internalMutation({
  args: { responseId: v.id("responses"), fileId: v.id("_storage") },
  returns: v.null(),
  handler: async (ctx, { responseId, fileId }) => {
    const r = await ctx.db.get(responseId);
    if (!r) return null;
    await ctx.db.patch(responseId, {
      answers: r.answers.map((a) =>
        a.fileId === fileId ? { ...a, fileId: undefined, fileName: `${a.fileName ?? "File"} (removed: it was a web page or script)` } : a,
      ),
    });
    await ctx.storage.delete(fileId);
    return null;
  },
});

export const sniffAnswers = internalAction({
  args: { responseId: v.id("responses") },
  returns: v.null(),
  handler: async (ctx, { responseId }) => {
    const files: Id<"_storage">[] = await ctx.runQuery(internal.files.answerFiles, { responseId });
    for (const fileId of files) {
      const blob = await ctx.storage.get(fileId);
      if (!blob) continue;
      const head = new Uint8Array(await blob.slice(0, SNIFF_BYTES).arrayBuffer());
      if (looksActive(head)) await ctx.runMutation(internal.files.removeAnswerFile, { responseId, fileId });
    }
    return null;
  },
});
