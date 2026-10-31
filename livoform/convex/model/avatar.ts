import type { Doc, Id } from "../_generated/dataModel";

type Storage = { storage: { getUrl: (id: Id<"_storage">) => Promise<string | null> } };

/** A person's picture: the one they uploaded, else their sign-in provider's, else none. */
export async function avatarUrl(ctx: Storage, user: Doc<"users"> | null | undefined) {
  if (!user) return null;
  return user.avatarId ? await ctx.storage.getUrl(user.avatarId) : (user.image ?? null);
}
