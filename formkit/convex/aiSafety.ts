import { v } from "convex/values";
import { internalMutation, internalQuery, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { STRIKES } from "./model/aiPolicy";
import { writeAudit } from "./model/identity";
import { notify } from "./model/inbox";
import { searchTextOf } from "./model/responseSearch";
import { button, paragraph, renderShell } from "./emails/kit";
import { send } from "./notifications";

/**
 * What happens after Livoform AI's content policy (model/aiPolicy.ts) acts.
 *
 * Strikes: each request refused as illegal or dangerous is recorded against
 * the account that asked. Three within a day turn Livoform AI off for it, and
 * the account shows under Admin → AI access → Flagged until staff turn it
 * back on, which clears them. Only a person's own requests count: never what
 * a respondent, a website visitor or a page's content made the model refuse,
 * so nobody else can get an owner's AI switched off.
 *
 * Crisis: when an answer suggests someone may be in danger, the response is
 * marked urgent and the owner is emailed straight away.
 */

const SITE = (process.env.SITE_URL ?? "https://livoform.com").replace(/\/$/, "");

/** Records one refused request. True when it turned Livoform AI off for the account. */
export const strike = internalMutation({
  args: { userId: v.id("users"), feature: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { userId, feature }) => {
    const now = Date.now();
    await ctx.db.insert("aiStrikes", { userId, at: now, feature });
    const access = await ctx.db
      .query("aiAccess")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (access?.enabled === false) return false;
    // Strikes from before staff last turned it back on don't count again.
    const since = Math.max(now - STRIKES.windowMs, access?.strikesClearedAt ?? 0);
    const recent = await ctx.db
      .query("aiStrikes")
      .withIndex("by_user_at", (q) => q.eq("userId", userId).gte("at", since))
      .take(STRIKES.max);
    if (recent.length < STRIKES.max) return false;
    const off = { enabled: false, review: true, strikes: recent.length, changedBy: undefined, changedAt: now };
    if (access) await ctx.db.patch(access._id, off);
    else await ctx.db.insert("aiAccess", { userId, ...off });
    const user = await ctx.db.get(userId);
    await writeAudit(ctx, null, "Turned off Livoform AI after refused requests", user?.email ?? user?.name, `${recent.length} within 24 hours`);
    await notify(ctx, userId, {
      kind: "ai",
      title: "Livoform AI is paused on your account",
      body: "Some recent requests were ones it can't help with. Someone from Livoform will take a look and turn it back on if all is well.",
      href: "/help",
      icon: "sparkles",
    });
    return true;
  },
});

/* ------------------------------------------------------------------ */
/* Someone who may be in danger                                        */

/** The inbox label an urgent response gets. */
export const URGENT = "Urgent";

/**
 * Marks a response urgent: urgency high, flagged for a person, and labelled
 * "Urgent" in the inbox, with a notice in the owner's bell. False when it
 * already was, so the owner hears once.
 */
export const markUrgent = internalMutation({
  args: { responseId: v.id("responses") },
  returns: v.boolean(),
  handler: async (ctx, { responseId }) => {
    const r = await ctx.db.get(responseId);
    const form = r && (await ctx.db.get(r.formId));
    if (!r || !form) return false;
    if ((r.tags ?? []).includes(URGENT)) return false;
    const tags = [URGENT, ...(r.tags ?? [])];
    await ctx.db.patch(responseId, {
      tags,
      searchText: searchTextOf({ ...r, tags }),
      insight: { sentiment: "negative", topics: [], ...r.insight, urgency: "high" },
      ...(r.aiReply ? { aiReply: { ...r.aiReply, needsHuman: true } } : {}),
    });
    await notify(ctx, form.ownerId, {
      kind: "ai",
      title: `A response to ${form.title} may need you now`,
      body: "What they wrote suggests they may be in danger. Livoform AI pointed them to emergency help and gave no advice.",
      href: `/app/forms/${form._id}?tab=responses&open=${responseId}`,
      action: "Open the response",
      icon: "sparkles",
      formId: form._id,
    });
    return true;
  },
});

export const ownerFor = internalQuery({
  args: { responseId: v.id("responses") },
  handler: async (ctx, { responseId }) => {
    const r = await ctx.db.get(responseId);
    const form = r && (await ctx.db.get(r.formId));
    const owner = form && (await ctx.db.get(form.ownerId));
    if (!r || !form || !owner) return null;
    return { ownerId: owner._id, email: owner.email ?? null, formId: form._id, title: form.title };
  },
});

/**
 * The owner hears straight away, by email as well as in the app. The email
 * says what happened and links to the response; it never carries the answers.
 */
export async function alertOwner(ctx: Pick<ActionCtx, "runQuery" | "runMutation">, responseId: Id<"responses">) {
  const fresh: boolean = await ctx.runMutation(internal.aiSafety.markUrgent, { responseId });
  if (!fresh) return;
  const c = await ctx.runQuery(internal.aiSafety.ownerFor, { responseId });
  if (!c?.email) return;
  const link = `${SITE}/app/forms/${c.formId}?tab=responses&open=${responseId}`;
  const subject = `Urgent: a response to ${c.title} may need you now`;
  const lede = "Someone's answers suggest they may be in danger or thinking about hurting themselves.";
  const text = `${lede}\n\nLivoform AI gave them no advice and pointed them to their local emergency number or a crisis line. The response is marked urgent in your inbox.\n\nOpen it: ${link}\n\nIf you think someone is at immediate risk, contact the emergency services where they are.`;
  const sent = await send({
    to: [c.email],
    subject,
    text,
    html: renderShell({
      eyebrow: "Urgent response",
      heading: `A response to ${c.title} may need you now`,
      lede,
      body: `${paragraph("Livoform AI gave them no advice and pointed them to their local emergency number or a crisis line. The response is marked urgent in your inbox.")}${button("Open the response", link)}${paragraph(
        "If you think someone is at immediate risk, contact the emergency services where they are.",
        { muted: true, top: 22 },
      )}`,
      reason: "Sent because Livoform AI reads the responses to this form.",
    }),
  });
  await ctx.runMutation(internal.notifications.record, {
    userId: c.ownerId,
    formId: c.formId,
    kind: "urgent alert",
    to: c.email,
    subject,
    ...sent,
  });
}
