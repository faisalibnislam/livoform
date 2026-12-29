import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { SpaceRef } from "./plans";

/**
 * Folders for a company's forms, two levels at most. A form's `folderId` only
 * counts while the folder exists in the form's own company, so a folder can go
 * at once and its forms be tidied behind it.
 */

/** Every folder in a company: by name, each one's own folders straight after it. */
export async function foldersOf(ctx: QueryCtx | MutationCtx, space: SpaceRef) {
  const rows = (
    await ctx.db
      .query("formFolders")
      .withIndex("by_space", (q) => q.eq("ownerId", space.ownerId).eq("brand", space.brand))
      .collect()
  ).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true, sensitivity: "base" }));
  const ids = new Set(rows.map((r) => r._id));
  const top = (r: Doc<"formFolders">) => !r.parentId || !ids.has(r.parentId);
  return rows.filter(top).flatMap((r) => [{ ...r, parentId: undefined }, ...rows.filter((c) => c.parentId === r._id)]);
}

/** Takes a company's folders away with it. Its forms are the caller's to move or delete. */
export async function dropFolders(ctx: MutationCtx, ownerId: Id<"users">, brand?: SpaceRef["brand"]) {
  const rows = await ctx.db
    .query("formFolders")
    .withIndex("by_space", (q) => (brand === undefined ? q.eq("ownerId", ownerId) : q.eq("ownerId", ownerId).eq("brand", brand)))
    .collect();
  for (const r of rows) await ctx.db.delete(r._id);
}
