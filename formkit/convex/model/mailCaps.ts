import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { allow, type Rule } from "./rateLimit";
import { planOfId, type PlanId } from "./plans";

/**
 * Daily caps on email to the people who answer forms (confirmations, AI
 * replies, quiz results, resume links and reminders). Every one of those goes
 * to an address someone typed into a form, so without a cap a form could be
 * used to send mail to strangers. Past a cap the email is skipped and logged;
 * the response itself is kept as usual.
 */

const DAY = 24 * 60 * 60_000;

/** One address, from every form on Livoform together. */
export const PER_RECIPIENT: Rule = { max: 5, windowMs: DAY };

/** One account's forms together, by plan. */
export const PER_ACCOUNT: Record<PlanId, Rule> = {
  free: { max: 200, windowMs: DAY },
  core: { max: 1000, windowMs: DAY },
  pro: { max: 2000, windowMs: DAY },
  business: { max: 10_000, windowMs: DAY },
};

export const CAPPED = "Skipped: the daily limit on emails to respondents was reached.";

/** Counts one email to `to` from `ownerId`'s forms; false when either cap is used up. */
export async function takeMail(ctx: MutationCtx, ownerId: Id<"users">, to: string) {
  const address = to.trim().toLowerCase();
  if (!(await allow(ctx, `mail:to:${address}`, PER_RECIPIENT))) return false;
  return await allow(ctx, `mail:account:${ownerId}`, PER_ACCOUNT[await planOfId(ctx, ownerId)]);
}
