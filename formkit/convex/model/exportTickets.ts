import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { requireUser } from "./identity";
import { formFor } from "./forms";
import { auditAlways } from "./team";

/**
 * Export pages (responses.exportPage, contactsExportPage, jsonPage) hand out
 * a form's responses in bulk, so reading them needs a ticket, and taking a
 * ticket writes the export to the account's audit log. That way a download
 * is on record whether or not the browser reports it afterwards.
 */
const TICKET_MS = 15 * 60_000;

export async function issueExportTicket(ctx: MutationCtx, formId: Id<"forms"> | undefined, action: string, subject?: string) {
  const me = await requireUser(ctx);
  const form = formId ? await formFor(ctx, formId, "responses") : null;
  await auditAlways(ctx, form?.ownerId ?? me._id, me, "data", `${action}${form ? ` from ${form.title}` : ""}`, subject);
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  await ctx.db.insert("exportTickets", { userId: me._id, formId, token, expiresAt: Date.now() + TICKET_MS });
  return token;
}

export async function requireExportTicket(ctx: QueryCtx, ticket: string, formId: Id<"forms"> | undefined) {
  const me = await requireUser(ctx);
  const row = await ctx.db
    .query("exportTickets")
    .withIndex("by_token", (q) => q.eq("token", ticket))
    .first();
  if (!row || row.userId !== me._id || row.formId !== formId || row.expiresAt < Date.now()) {
    throw new ConvexError("Start the export again from the Export button.");
  }
}
