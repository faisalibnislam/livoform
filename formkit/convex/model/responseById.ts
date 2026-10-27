import type { QueryCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

/**
 * A response by id, following it through the bin: a deleted response that
 * was restored is a new document, so the id an old link, email or API client
 * holds is looked up among the ids restored responses used to have
 * (responseAliases, written by responses.restore).
 */
export async function responseById(ctx: QueryCtx, id: Id<"responses">) {
  const found = await ctx.db.get(id);
  if (found) return found;
  const alias = await ctx.db
    .query("responseAliases")
    .withIndex("by_old", (q) => q.eq("oldId", id))
    .unique();
  return alias ? await ctx.db.get(alias.responseId) : null;
}
