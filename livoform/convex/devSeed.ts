import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction, internalMutation } from "./_generated/server";
import { dropFile, keepFiles, userFiles } from "./model/keptFiles";

/**
 * Faces for local testing: the dev account and a few made-up teammates get the
 * demo photos from /public/people, so avatars show up on localhost. Run by
 * `scripts/dev-faces.mjs`, never by the app. It refuses to run unless the
 * deployment has LF_DEV_SEED=1, which only the dev deployment is given.
 */

function devOnly() {
  if (process.env.LF_DEV_SEED !== "1") throw new Error("devSeed runs only on a deployment with LF_DEV_SEED=1.");
}

const person = v.object({
  name: v.string(),
  email: v.string(),
  /** The photo as base64 WebP. */
  photo: v.string(),
  /** A teammate's role on the owner's forms; absent for the owner. */
  role: v.optional(v.union(v.literal("editor"), v.literal("commenter"), v.literal("viewer"))),
});

export const faces = internalAction({
  args: { ownerEmail: v.string(), people: v.array(person) },
  returns: v.null(),
  handler: async (ctx, { ownerEmail, people }) => {
    devOnly();
    const placed = [];
    for (const p of people) {
      const bytes = Uint8Array.from(atob(p.photo), (c) => c.charCodeAt(0));
      const storageId = await ctx.storage.store(new Blob([bytes], { type: "image/webp" }));
      placed.push({ name: p.name, email: p.email, role: p.role, storageId });
    }
    await ctx.runMutation(internal.devSeed.place, { ownerEmail, people: placed });
    return null;
  },
});

export const place = internalMutation({
  args: {
    ownerEmail: v.string(),
    people: v.array(
      v.object({
        name: v.string(),
        email: v.string(),
        role: v.optional(v.union(v.literal("editor"), v.literal("commenter"), v.literal("viewer"))),
        storageId: v.id("_storage"),
      }),
    ),
  },
  returns: v.null(),
  handler: async (ctx, { ownerEmail, people }) => {
    devOnly();
    const owner = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", ownerEmail))
      .first();
    if (!owner) throw new Error(`No user with the email ${ownerEmail}.`);
    const forms = await ctx.db
      .query("forms")
      .withIndex("by_owner", (q) => q.eq("ownerId", owner._id))
      .collect()
      .then((all) => all.filter((f) => !f.deletedAt));
    const now = Date.now();
    const teammates: Id<"users">[] = [];

    for (const p of people) {
      const found = p.role
        ? await ctx.db
            .query("users")
            .withIndex("email", (q) => q.eq("email", p.email))
            .first()
        : owner;
      const userId = found?._id ?? (await ctx.db.insert("users", { name: p.name, email: p.email, emailVerificationTime: now }));
      const previous = found?.avatarId;
      await keepFiles(ctx, [p.storageId], "avatar", userFiles(userId));
      await ctx.db.patch(userId, { avatarId: p.storageId, image: undefined, ...(found ? {} : { onboardedAt: now }) });
      if (previous && previous !== p.storageId) await dropFile(ctx, previous, userFiles(userId));
      if (!p.role) continue;
      teammates.push(userId);

      // On every form of the owner's, once.
      for (const form of forms) {
        const there = (await ctx.db
          .query("collaborators")
          .withIndex("by_form", (q) => q.eq("formId", form._id))
          .collect()).some((c) => c.email === p.email);
        if (!there) {
          await ctx.db.insert("collaborators", {
            formId: form._id,
            email: p.email,
            userId,
            role: p.role,
            status: "active",
            invitedAt: now - 3 * 24 * 60 * 60 * 1000,
            invitedBy: owner._id,
          });
        }
      }
    }

    // A short thread and some activity on the newest form, so faces show in
    // the comments drawer and the activity list. Added only the first time.
    const form = forms.sort((a, b) => b._creationTime - a._creationTime)[0];
    if (form && teammates.length >= 2) {
      const already = await ctx.db
        .query("comments")
        .withIndex("by_form", (q) => q.eq("formId", form._id))
        .first();
      if (!already) {
        const [a, b] = teammates as [Id<"users">, Id<"users">];
        const first = await ctx.db.insert("comments", {
          formId: form._id,
          authorId: a,
          body: "Should the first question be optional? Most people skip it.",
          resolved: false,
          createdAt: now - 2 * 60 * 60 * 1000,
        });
        await ctx.db.insert("comments", {
          formId: form._id,
          parentId: first,
          authorId: owner._id,
          body: "Good call, I'll make it optional.",
          resolved: false,
          createdAt: now - 90 * 60 * 1000,
        });
        await ctx.db.insert("comments", {
          formId: form._id,
          authorId: b,
          body: "Looks ready from my side.",
          resolved: false,
          createdAt: now - 30 * 60 * 1000,
        });
        await ctx.db.insert("activity", { formId: form._id, userId: a, what: "left a comment", icon: "message-square", at: now - 2 * 60 * 60 * 1000 });
        await ctx.db.insert("activity", { formId: form._id, userId: b, what: "edited a question", icon: "pencil", at: now - 40 * 60 * 1000 });
      }
    }
    return null;
  },
});
