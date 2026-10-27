import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { allow, type Rule } from "./model/rateLimit";

const DAY = 24 * 60 * 60 * 1000;
const AUTH_MAIL: Rule = { max: 5, windowMs: 60 * 60_000 };
const BATCH = 500;

/** Daily: drops rate-limit windows that ended over a day ago, a batch at a time. */
export const clearOld = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const old = await ctx.db
      .query("rateLimits")
      .withIndex("by_window", (q) => q.lt("windowStart", Date.now() - DAY))
      .take(BATCH);
    for (const r of old) await ctx.db.delete(r._id);
    if (old.length === BATCH) await ctx.scheduler.runAfter(0, internal.rateLimits.clearOld, {});
    return null;
  },
});

/**
 * Emails with a sign-in code (a reset, or confirming a new account): a few an
 * hour to any one address, so nobody can flood someone's inbox with them.
 */
export const allowAuthMail = internalMutation({
  args: { email: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { email }) => await allow(ctx, `authMail:${email}`, AUTH_MAIL),
});
