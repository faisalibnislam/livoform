import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { notify } from "./inbox";
import { auditAlways } from "./team";

/**
 * A change to how an account is reached (a password, two-factor, a passkey,
 * the sign-in email, where responses are copied): a notice in the app and an
 * email, always, so a person whose session was taken hears about it even if
 * they never open Livoform. `to` sends the email somewhere other than the
 * account's address, such as the old address after the email changed.
 */
export async function securityChange(
  ctx: MutationCtx,
  userId: Id<"users">,
  title: string,
  body: string,
  opts: { to?: string; icon?: string } = {},
) {
  await notify(ctx, userId, { kind: "security", title, body, href: "/app/settings", action: "Review security", icon: opts.icon ?? "shield" });
  const user = await ctx.db.get(userId);
  await auditAlways(ctx, userId, user, "security", title, body);
  const to = opts.to ?? user?.email;
  if (to) await ctx.scheduler.runAfter(0, internal.security.sendSecurityEmail, { userId, to, subject: title, lede: body });
}
