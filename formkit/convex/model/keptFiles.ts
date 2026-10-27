import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/**
 * Every uploaded file that something keeps: a response's answers, an
 * avatar, a company logo, a question's image, a theme's font or logo.
 * The daily sweep (files.ts) treats any upload that never shows up here as
 * abandoned. Rows are never removed, so a file once kept is never swept.
 *
 * Each row also says whose the file is, so nobody can take a file that is
 * someone else's (its storage id can be seen on a live form) and attach it,
 * or have it deleted when they replace or delete their own copy:
 *
 * - `user:<id>`: a person's own pictures and fonts, or a company's (its
 *   owner's id), for avatars, logos, question images and themes;
 * - `form:<id>`: the files sent in answers to that form;
 * - `shared`: a file more than one owner holds (a template copied to a
 *   teammate, say). It is never deleted through anyone's copy.
 *
 * Rows from before owners were recorded have none until `files.stampOwners`
 * has run. They can still be attached where they already were, and are never
 * deleted.
 */
export type FileOwner = `user:${string}` | `form:${string}` | "shared";

export const userFiles = (userId: Id<"users">): FileOwner => `user:${userId}`;
export const formFiles = (formId: Id<"forms">): FileOwner => `form:${formId}`;

async function rowOf(ctx: QueryCtx | MutationCtx, storageId: Id<"_storage">) {
  return await ctx.db
    .query("keptFiles")
    .withIndex("by_storage", (q) => q.eq("storageId", storageId))
    .first();
}

/**
 * Keeps each file for `owner`. A file nothing kept yet becomes theirs; one
 * that is already theirs (or from before owners were recorded) is fine; one
 * that is somebody else's is refused.
 */
export async function keepFiles(ctx: MutationCtx, ids: (string | null | undefined)[], kind: string, owner: FileOwner) {
  for (const raw of ids) {
    const storageId = raw ? ctx.db.system.normalizeId("_storage", raw) : null;
    if (!storageId) continue;
    const row = await rowOf(ctx, storageId);
    if (!row) await ctx.db.insert("keptFiles", { storageId, kind, owner, at: Date.now() });
    else if (row.owner && row.owner !== owner) {
      throw new ConvexError("That file can’t be used here. Upload it again.");
    }
  }
}

/**
 * Keeps files that were already in place before this change (a theme saved
 * again with the same logo, a block whose image is unchanged): recorded if
 * somehow missing, never refused, never claimed from another owner.
 */
export async function keepExisting(ctx: MutationCtx, ids: (string | null | undefined)[], kind: string, owner: FileOwner) {
  for (const raw of ids) {
    const storageId = raw ? ctx.db.system.normalizeId("_storage", raw) : null;
    if (storageId && !(await rowOf(ctx, storageId))) await ctx.db.insert("keptFiles", { storageId, kind, owner, at: Date.now() });
  }
}

/** Whether a file is still nobody's: uploaded, and not yet kept by anything. */
export async function unclaimed(ctx: QueryCtx | MutationCtx, storageId: Id<"_storage">) {
  return !(await rowOf(ctx, storageId));
}

/**
 * Deletes a stored file only when it is `owner`'s. Somebody else's or a
 * shared one is left in place. Erasing a whole form or account may also pass
 * `legacyKind`, so a row from before owners were recorded goes too when it
 * was kept as that kind of file; replacing one picture never does.
 */
export async function dropFile(
  ctx: MutationCtx,
  storageId: Id<"_storage"> | null | undefined,
  owner: FileOwner,
  legacyKind?: string,
) {
  if (!storageId) return;
  const row = await rowOf(ctx, storageId);
  const mine = row?.owner === owner || (!!legacyKind && !!row && !row.owner && row.kind === legacyKind);
  if (!mine) return;
  await ctx.storage.delete(storageId).catch(() => undefined);
}

/** The files a form theme holds: its brand font and extra logos. */
export function themeFiles(theme: unknown): string[] {
  const t = (theme ?? {}) as { customFont?: { storageId?: unknown } | null; logos?: { storageId?: unknown }[] };
  return [t.customFont?.storageId, ...(Array.isArray(t.logos) ? t.logos.map((l) => l?.storageId) : [])].filter(
    (x): x is string => typeof x === "string",
  );
}

/**
 * A theme as a live form may see it: without the storage ids of its font and
 * logos, which the page gets as addresses instead (`custom`, `logos`).
 */
export function publicTheme(theme: unknown) {
  if (!theme || typeof theme !== "object") return null;
  const { customFont, logos, ...rest } = theme as { customFont?: { name?: string } | null; logos?: { name?: string }[] };
  return {
    ...rest,
    ...(customFont !== undefined ? { customFont: customFont ? { name: customFont.name ?? "" } : null } : {}),
    ...(Array.isArray(logos) ? { logos: logos.map((l) => ({ name: l?.name ?? "" })) } : {}),
  };
}
