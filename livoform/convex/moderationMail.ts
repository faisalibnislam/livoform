import { v } from "convex/values";
import { internalAction, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { staffPermissions } from "./model/identity";
import { renderReportAlert } from "./emails/response";
import { send } from "./notifications";

/**
 * Staff hear when a form lands in the moderation queue (a public report, or
 * a phishing hold at publish), by email, so a phishing form doesn't wait
 * until someone happens to open the console. Once per queue entry: more
 * reports about the same form add to it without another email.
 */

const SITE = process.env.SITE_URL ?? "https://livoform.com";

export const whoToTell = internalQuery({
  args: { reportId: v.id("moderation") },
  handler: async (ctx, { reportId }) => {
    const report = await ctx.db.get(reportId);
    if (!report) return null;
    const staff = [];
    for (const role of ["owner", "admin", "support"] as const) {
      for (const u of await ctx.db.query("users").withIndex("by_staff", (q) => q.eq("staffRole", role)).collect()) {
        if (u.email && (await staffPermissions(ctx, u)).includes("moderation")) staff.push(u.email);
      }
    }
    return { formTitle: report.formTitle, reason: report.reason, to: [...new Set(staff)] };
  },
});

export const tellStaff = internalAction({
  args: { reportId: v.id("moderation") },
  returns: v.null(),
  handler: async (ctx, { reportId }) => {
    const job: { formTitle: string; reason: string; to: string[] } | null = await ctx.runQuery(internal.moderationMail.whoToTell, { reportId });
    if (!job?.to.length) return null;
    await send({
      to: job.to,
      subject: `Reported on Livoform: ${job.formTitle.slice(0, 80)}`,
      html: renderReportAlert({ formTitle: job.formTitle, reason: job.reason, link: `${SITE}/admin` }),
    });
    return null;
  },
});
