import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, type MutationCtx } from "./_generated/server";
import { foldersOf } from "./model/folders";
import { requireUser } from "./model/identity";
import type { SpaceRef } from "./model/plans";
import { currentSpace, roleIn, spaceOfForm } from "./model/spaces";

/**
 * Making, naming, deleting and filling folders. Any member who can edit the
 * company's forms can organise them. The folders themselves are read with the
 * list they sort (forms.list).
 */

const MAX_NAME = 60;
const MAX_FOLDERS = 500;
/** Forms moved in one call; the page sends more in turns. */
const MAX_MOVE = 200;
/** Forms taken out of a deleted folder per step. */
const CLEAR_STEP = 200;

async function requireOrganizer(ctx: MutationCtx, space: SpaceRef, userId: Id<"users">) {
  const role = await roleIn(ctx, space, userId);
  if (!role) throw new ConvexError("You are not a member of that company.");
  if (role === "viewer") throw new ConvexError("Your role in this company is read-only.");
}

async function folderFor(ctx: MutationCtx, folderId: Id<"formFolders">) {
  const user = await requireUser(ctx);
  const folder = await ctx.db.get(folderId);
  if (!folder) throw new ConvexError("That folder is gone. Someone may have deleted it.");
  await requireOrganizer(ctx, folder, user._id);
  return folder;
}

const sameSpace = (a: SpaceRef, b: SpaceRef) => a.ownerId === b.ownerId && a.brand === b.brand;

/** A name as it is kept, or why it can't be. The same name can be used again, but not side by side. */
function checkedName(raw: string, all: Doc<"formFolders">[], parentId: Id<"formFolders"> | undefined, self?: Id<"formFolders">) {
  const name = raw.replace(/\s+/g, " ").trim();
  if (!name) throw new ConvexError("Give the folder a name.");
  if (name.length > MAX_NAME) throw new ConvexError(`Keep the name to ${MAX_NAME} characters.`);
  if (all.some((f) => f._id !== self && f.parentId === parentId && f.name.toLowerCase() === name.toLowerCase())) {
    throw new ConvexError(`There is already a folder called ${name} here.`);
  }
  return name;
}

export const create = mutation({
  args: { name: v.string(), parentId: v.optional(v.id("formFolders")) },
  returns: v.id("formFolders"),
  handler: async (ctx, { name, parentId }) => {
    const user = await requireUser(ctx);
    const parent = parentId ? await folderFor(ctx, parentId) : null;
    if (parent?.parentId) throw new ConvexError("Folders go two levels deep. Make this one a level up.");
    const space: SpaceRef = parent ? { ownerId: parent.ownerId, brand: parent.brand } : await currentSpace(ctx, user);
    await requireOrganizer(ctx, space, user._id);
    const all = await foldersOf(ctx, space);
    if (all.length >= MAX_FOLDERS) throw new ConvexError(`${MAX_FOLDERS} folders is the most a company can have.`);
    return await ctx.db.insert("formFolders", { ...space, name: checkedName(name, all, parentId), ...(parentId ? { parentId } : {}) });
  },
});

export const rename = mutation({
  args: { folderId: v.id("formFolders"), name: v.string() },
  returns: v.null(),
  handler: async (ctx, { folderId, name }) => {
    const folder = await folderFor(ctx, folderId);
    await ctx.db.patch(folderId, { name: checkedName(name, await foldersOf(ctx, folder), folder.parentId, folderId) });
    return null;
  },
});

/** Deletes a folder and nothing else: its forms are in no folder, its own folders move up a level. */
export const remove = mutation({
  args: { folderId: v.id("formFolders") },
  returns: v.null(),
  handler: async (ctx, { folderId }) => {
    const folder = await folderFor(ctx, folderId);
    for (const f of await foldersOf(ctx, folder)) if (f.parentId === folderId) await ctx.db.patch(f._id, { parentId: undefined });
    await ctx.db.delete(folderId);
    await ctx.scheduler.runAfter(0, internal.folders.clear, { folderId });
    return null;
  },
});

/** Forms still pointing at a deleted folder already show as in none; this tidies them, a step at a time. */
export const clear = internalMutation({
  args: { folderId: v.id("formFolders") },
  returns: v.null(),
  handler: async (ctx, { folderId }) => {
    const rows = await ctx.db
      .query("forms")
      .withIndex("by_folder", (q) => q.eq("folderId", folderId))
      .take(CLEAR_STEP);
    for (const f of rows) await ctx.db.patch(f._id, { folderId: undefined });
    if (rows.length === CLEAR_STEP) await ctx.scheduler.runAfter(0, internal.folders.clear, { folderId });
    return null;
  },
});

/** Puts forms in a folder, or in none. All of them or, if one can't go, none. */
export const move = mutation({
  args: { formIds: v.array(v.id("forms")), folderId: v.union(v.id("formFolders"), v.null()) },
  returns: v.null(),
  handler: async (ctx, { formIds, folderId }) => {
    const user = await requireUser(ctx);
    if (formIds.length > MAX_MOVE) throw new ConvexError(`Move up to ${MAX_MOVE} forms at a time.`);
    const folder = folderId ? await folderFor(ctx, folderId) : null;
    const checked = new Set<string>();
    for (const id of new Set(formIds)) {
      const form = await ctx.db.get(id);
      if (!form) throw new ConvexError("One of those forms is gone.");
      const space = spaceOfForm(form);
      const key = `${space.ownerId}:${space.brand}`;
      if (!checked.has(key)) await requireOrganizer(ctx, space, user._id);
      checked.add(key);
      if (folder && !sameSpace(folder, space)) throw new ConvexError("A form and its folder have to be in the same company.");
      // Not an edit: `updatedAt` stays, so the form keeps its place in the list.
      if (form.folderId !== (folderId ?? undefined)) await ctx.db.patch(id, { folderId: folderId ?? undefined });
    }
    return null;
  },
});
