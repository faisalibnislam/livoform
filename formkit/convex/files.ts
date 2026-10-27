import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { looksActive } from "./model/uploads";
import { platformValue, setPlatformValue } from "./model/identity";
import { formFiles, themeFiles, userFiles, type FileOwner } from "./model/keptFiles";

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

/* ---------- Owners for files kept before owners were recorded ----------

   `keptFiles.owner` (model/keptFiles.ts) says whose a file is. Rows from
   before it have none, so they cannot be deleted through anyone's copy. This
   walks everything that holds a file and records its owner; a file held by
   two owners becomes "shared". Run once after deploying, from the Convex
   dashboard: `files:stampOwners` with no arguments. Safe to run again. */

const STAMP_TABLES = ["users", "companies", "forms", "blocks", "responses"] as const;
type StampTable = (typeof STAMP_TABLES)[number];

async function stamp(ctx: MutationCtx, raw: unknown, kind: string, owner: FileOwner) {
  const storageId = typeof raw === "string" ? ctx.db.system.normalizeId("_storage", raw) : null;
  if (!storageId) return;
  const row = await ctx.db
    .query("keptFiles")
    .withIndex("by_storage", (q) => q.eq("storageId", storageId))
    .first();
  if (!row) await ctx.db.insert("keptFiles", { storageId, kind, owner, at: Date.now() });
  else if (!row.owner) await ctx.db.patch(row._id, { owner });
  else if (row.owner !== owner && row.owner !== "shared") await ctx.db.patch(row._id, { owner: "shared" });
}

export const stampPage = internalMutation({
  args: { table: v.union(...STAMP_TABLES.map((t) => v.literal(t))), cursor: v.union(v.string(), v.null()) },
  returns: v.object({ cursor: v.string(), done: v.boolean() }),
  handler: async (ctx, { table, cursor }) => {
    const page = await ctx.db.query(table as StampTable).paginate({ cursor, numItems: PAGE });
    for (const doc of page.page) {
      if (table === "users") {
        const u = doc as Doc<"users">;
        await stamp(ctx, u.avatarId, "avatar", userFiles(u._id));
      } else if (table === "companies") {
        const c = doc as Doc<"companies">;
        await stamp(ctx, c.logoId, "logo", userFiles(c.ownerId));
        await stamp(ctx, c.markId, "logo", userFiles(c.ownerId));
      } else if (table === "forms") {
        const f = doc as Doc<"forms">;
        for (const id of themeFiles(f.theme)) await stamp(ctx, id, "theme", userFiles(f.ownerId));
      } else if (table === "blocks") {
        const b = doc as Doc<"blocks">;
        const form = b.imageId ? await ctx.db.get(b.formId) : null;
        if (form) await stamp(ctx, b.imageId, "image", userFiles(form.ownerId));
      } else {
        const r = doc as Doc<"responses">;
        for (const a of r.answers) await stamp(ctx, a.fileId, "response", formFiles(r.formId));
      }
    }
    return { cursor: page.continueCursor, done: page.isDone };
  },
});

export const stampOwners = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    for (const table of STAMP_TABLES) {
      let cursor: string | null = null;
      for (;;) {
        const page: { cursor: string; done: boolean } = await ctx.runMutation(internal.files.stampPage, { table, cursor });
        if (page.done) break;
        cursor = page.cursor;
      }
    }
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
