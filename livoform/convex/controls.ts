import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { requireRecentAuth, requireUser } from "./model/identity";
import { hasFeature, requireFeature, type SpaceRef } from "./model/plans";
import { personalSpace, spaceForms } from "./model/spaces";
import { audit, auditAlways, managesAccount } from "./model/team";
import { sha256Hex } from "./model/apiKeys";
import { LEGACY_SCOPES, SCOPES, scopesOf } from "./model/apiAuth";
import { countChange } from "./model/responseCounts";
import { dropHooksOf, hooksOf } from "./apiV2";
import { dropFile, formFiles } from "./model/keptFiles";

/**
 * Business controls: the account's audit log, how long responses are kept,
 * and keys for the REST API.
 */

/** The account this person runs: their own, or one they are admin on. */
async function managed(ctx: Parameters<typeof requireUser>[0], ownerId: Id<"users"> | undefined) {
  const me = await requireUser(ctx);
  const target = ownerId ?? me._id;
  if (!(await managesAccount(ctx, target, me._id))) throw new ConvexError("Only the owner or a team admin can see that.");
  return { me, ownerId: target };
}

/* ------------------------------------------------------------------ */
/* Audit log                                                           */
/* ------------------------------------------------------------------ */

export const auditLog = query({
  args: { ownerId: v.optional(v.id("users")), before: v.optional(v.number()) },
  handler: async (ctx, { ownerId, before }) => {
    const { ownerId: owner } = await managed(ctx, ownerId);
    if (!(await hasFeature(ctx, owner, "audit"))) return { enabled: false, rows: [], more: false };
    const rows = await ctx.db
      .query("accountAudit")
      .withIndex("by_owner_at", (q) => (before ? q.eq("ownerId", owner).lt("at", before) : q.eq("ownerId", owner)))
      .order("desc")
      .take(51);
    return {
      enabled: true,
      more: rows.length > 50,
      rows: rows.slice(0, 50).map((r) => ({ _id: r._id, at: r.at, who: r.actorName, action: r.action, subject: r.subject ?? null })),
    };
  },
});

/** Kept for a year. */
export const purgeAudit = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const cutoff = Date.now() - 366 * 86_400_000;
    const old = await ctx.db
      .query("accountAudit")
      .withIndex("by_at", (q) => q.lt("at", cutoff))
      .take(500);
    for (const r of old) await ctx.db.delete(r._id);
    return null;
  },
});

/* ------------------------------------------------------------------ */
/* Data retention                                                      */
/* ------------------------------------------------------------------ */

export const RETENTION_CHOICES = [30, 90, 180, 365, 730];

export const retention = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUser(ctx);
    return { days: me.retentionDays ?? null, choices: RETENTION_CHOICES };
  },
});

export const setRetention = mutation({
  args: { days: v.union(v.number(), v.null()) },
  returns: v.null(),
  handler: async (ctx, { days }) => {
    const me = await requireUser(ctx);
    if (days !== null) {
      await requireFeature(ctx, me._id, "retention");
      if (!RETENTION_CHOICES.includes(days)) throw new ConvexError("Pick one of the listed periods.");
    }
    await ctx.db.patch(me._id, { retentionDays: days ?? undefined });
    await audit(
      ctx,
      me._id,
      me,
      days ? `Set responses to be erased after ${days} days` : "Turned off automatic erasing of responses",
    );
    return null;
  },
});

/** Accounts read per run of the retention job, and responses erased per run. */
export const RETENTION_PAGE = 50;
export const RETENTION_BUDGET = 400;

/** The companies an account owns that are on a plan with data retention: Business. */
async function retainedSpaces(ctx: MutationCtx, owner: Doc<"users">): Promise<SpaceRef[]> {
  const companies = await ctx.db
    .query("companies")
    .withIndex("by_owner", (q) => q.eq("ownerId", owner._id))
    .collect();
  const spaces: SpaceRef[] = [personalSpace(owner._id), ...companies.map((c) => ({ ownerId: owner._id, brand: c._id }))];
  const out: SpaceRef[] = [];
  for (const space of spaces) if (await hasFeature(ctx, space, "retention")) out.push(space);
  return out;
}

/** Erases one response, its files, comments and embeddings, and takes it off the form's totals. */
async function eraseResponse(ctx: MutationCtx, r: Doc<"responses">) {
  for (const a of r.answers) {
    await dropFile(ctx, a.fileId, formFiles(r.formId), "response");
  }
  await ctx.db.delete(r._id);
  for (const c of await ctx.db.query("comments").withIndex("by_response", (q) => q.eq("responseId", r._id)).take(200)) {
    await ctx.db.delete(c._id);
  }
  for (const e of await ctx.db.query("responseEmbeddings").withIndex("by_response", (q) => q.eq("responseId", r._id)).take(5)) {
    await ctx.db.delete(e._id);
  }
  // The form's totals drop by this one response; no recount of the rest.
  await countChange(ctx, r.formId, r, null);
}

/**
 * Hourly: erase responses older than the owner's retention period, uploaded
 * files with them, in the forms of the owner's companies that are on Business
 * (each company's own plan; another company the same person owns on a lower
 * plan is never touched).
 *
 * Every account with a period is worked through, a page at a time: each run
 * erases at most RETENTION_BUDGET responses and then schedules the next, on
 * the same page while it ran out partway and on the next page once that one
 * is done, until every page has been read.
 */
export const applyRetention = internalMutation({
  args: { cursor: v.optional(v.union(v.string(), v.null())) },
  returns: v.null(),
  handler: async (ctx, { cursor }) => {
    const page = await ctx.db
      .query("users")
      .withIndex("by_retention", (q) => q.gt("retentionDays", 0))
      .paginate({ cursor: cursor ?? null, numItems: RETENTION_PAGE });
    let budget = RETENTION_BUDGET;
    for (const owner of page.page) {
      if (!owner.retentionDays) continue;
      const cutoff = Date.now() - owner.retentionDays * 86_400_000;
      let erased = 0;
      for (const space of await retainedSpaces(ctx, owner)) {
        for (const f of await spaceForms(ctx, space)) {
          if (budget <= 0) break;
          const old = await ctx.db
            .query("responses")
            .withIndex("by_form_submitted", (q) => q.eq("formId", f._id).lt("submittedAt", cutoff))
            .take(budget);
          for (const r of old) await eraseResponse(ctx, r);
          if (old.length) await ctx.scheduler.runAfter(0, internal.connections.forgetEvents, { responseIds: old.map((r) => r._id) });
          budget -= old.length;
          erased += old.length;
        }
      }
      if (erased) await audit(ctx, owner._id, null, `Erased ${erased} response${erased === 1 ? "" : "s"} past the retention period`);
      if (budget <= 0) {
        // Out of budget partway through this page: the next run picks it up again.
        await ctx.scheduler.runAfter(0, internal.controls.applyRetention, { cursor: cursor ?? null });
        return null;
      }
    }
    if (!page.isDone) await ctx.scheduler.runAfter(0, internal.controls.applyRetention, { cursor: page.continueCursor });
    return null;
  },
});

/* ------------------------------------------------------------------ */
/* API keys                                                            */
/* ------------------------------------------------------------------ */

export const apiKeys = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUser(ctx);
    const rows = await ctx.db
      .query("apiKeys")
      .withIndex("by_owner", (q) => q.eq("ownerId", me._id))
      .collect();
    return await Promise.all(rows
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(async (k) => ({
        _id: k._id,
        name: k.name,
        prefix: k.prefix,
        scopes: scopesOf(k.scopes),
        createdAt: k.createdAt,
        lastUsedAt: k.lastUsedAt ?? null,
        expiresAt: k.expiresAt ?? null,
        expired: !!k.expiresAt && k.expiresAt < Date.now(),
        webhooks: (await hooksOf(ctx, me._id, `key:${k._id}`)).length,
      })));
  },
});

/**
 * Every plan: a key for the API and AI assistants, with only the permissions
 * picked. Both API versions hold a key to them.
 */
export const createApiKey = mutation({
  /** `expiresInDays`: 30, 90 or 365; left out, the key lasts until revoked. */
  args: { name: v.string(), scopes: v.optional(v.array(v.string())), expiresInDays: v.optional(v.union(v.literal(30), v.literal(90), v.literal(365))) },
  returns: v.string(),
  handler: async (ctx, { name, scopes, expiresInDays }) => {
    const me = await requireUser(ctx);
    await requireRecentAuth(ctx, me);
    const picked = scopes ? SCOPES.filter((s) => scopes.includes(s)) : LEGACY_SCOPES;
    if (!picked.length) throw new ConvexError("Pick at least one thing the key may do.");
    const existing = await ctx.db
      .query("apiKeys")
      .withIndex("by_owner", (q) => q.eq("ownerId", me._id))
      .collect();
    if (existing.length >= 20) throw new ConvexError("Twenty keys is the most an account can have. Revoke one first.");
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const secret = `lf_live_${[...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
    await ctx.db.insert("apiKeys", {
      ownerId: me._id,
      name: name.trim().slice(0, 60) || "API key",
      prefix: secret.slice(0, 12),
      hash: await sha256Hex(secret),
      createdAt: Date.now(),
      createdBy: me._id,
      scopes: picked,
      ...(expiresInDays ? { expiresAt: Date.now() + expiresInDays * 86_400_000 } : {}),
    });
    await auditAlways(ctx, me._id, me, "access", "Created an API key", name.trim() || "API key");
    return secret;
  },
});

export const revokeApiKey = mutation({
  args: { keyId: v.id("apiKeys") },
  returns: v.null(),
  handler: async (ctx, { keyId }) => {
    const me = await requireUser(ctx);
    const key = await ctx.db.get(keyId);
    if (!key || key.ownerId !== me._id) return null;
    await ctx.db.delete(keyId);
    await dropHooksOf(ctx, me._id, `key:${keyId}`, key.createdAt);
    await auditAlways(ctx, me._id, me, "access", "Revoked an API key", key.name);
    return null;
  },
});
