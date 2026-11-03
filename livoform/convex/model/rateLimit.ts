import type { MutationCtx } from "../_generated/server";
import { flagOn } from "./flags";
import { ticketAddress } from "./visitor";
import { sha256Hex } from "./apiKeys";

/**
 * Limits on what anyone may do without signing in: open a form, start one,
 * ask for an upload, send answers, tell the help centre something.
 *
 * A mutation cannot see the visitor's address, so each limit is kept per form
 * and, where the browser sends one, per device (the random id a live form
 * keeps in local storage). A caller that sends no device id shares one
 * tighter allowance per form. Counts are kept per fixed window in
 * `rateLimits`; old windows are cleared daily (`clearOld`).
 */

export type Rule = { max: number; windowMs: number };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const RULES = {
  /** Views and starts counted per form; past this they are not counted. */
  viewsPerForm: { max: 3000, windowMs: MINUTE },
  viewsPerDevice: { max: 30, windowMs: HOUR },
  /** Quiz attempts started. */
  quizPerForm: { max: 600, windowMs: MINUTE },
  quizPerDevice: { max: 10, windowMs: HOUR },
  /** Upload addresses handed out. */
  uploadsPerForm: { max: 500, windowMs: HOUR },
  uploadsPerDevice: { max: 40, windowMs: HOUR },
  /**
   * Spam-check puzzles handed out (publicForm.puzzle): one per response sent
   * or form reported, so no more than the response allowance.
   */
  puzzlesPerForm: { max: 300, windowMs: MINUTE },
  puzzlesPerDevice: { max: 20, windowMs: HOUR },
  /** Turnstile tokens checked with Cloudflare (publicForm.verifyHuman), the same. */
  verifyPerForm: { max: 300, windowMs: MINUTE },
  verifyPerDevice: { max: 20, windowMs: HOUR },
  /** "Save and finish later" links emailed, per form. */
  resumeMailsPerForm: { max: 100, windowMs: HOUR },
  /** Password guesses on a protected form (publicForm.unlock). */
  unlocksPerForm: { max: 200, windowMs: HOUR },
  unlocksPerDevice: { max: 10, windowMs: 15 * MINUTE },
  /** New responses, complete or partial. */
  responsesPerForm: { max: 300, windowMs: MINUTE },
  responsesPerDevice: { max: 20, windowMs: HOUR },
  /** Responses from AI agents (agents.ts): per form, and per caller's address. */
  agentsPerForm: { max: 60, windowMs: HOUR },
  agentsPerCaller: { max: 10, windowMs: HOUR },
  /** Model calls by AI logic and follow-ups on a live form (aiLogic.ts). */
  aiLogicPerForm: { max: 300, windowMs: HOUR },
  aiLogicPerDevice: { max: 30, windowMs: HOUR },
  /** And a day's ceiling per form, since device ids are the browser's to choose. */
  aiLogicPerFormDay: { max: 2000, windowMs: DAY },
  /** Questions to Livoform AI on a live form (formHelper.ts). */
  helperPerForm: { max: 300, windowMs: HOUR },
  helperPerDevice: { max: 20, windowMs: HOUR },
  helperPerFormDay: { max: 1000, windowMs: DAY },
  /** Requests to Livoform AI in the app (ai.run), per person. */
  aiRunsPerUser: { max: 60, windowMs: 10 * MINUTE },
  /** Reports about a form (publicForm.report): per form and per device, and for everyone together. */
  reportsPerForm: { max: 30, windowMs: HOUR },
  reportsPerDevice: { max: 3, windowMs: HOUR },
  reportsEveryone: { max: 300, windowMs: HOUR },
  /** Help centre signals, for everyone together. */
  helpSignals: { max: 2000, windowMs: HOUR },
} satisfies Record<string, Rule>;

/**
 * Allowances per visitor address (from the page's ticket), per form. Roomier
 * than per device, since a school, an office or a venue's Wi-Fi puts many
 * people behind one address; password guesses stay under the form's own
 * hourly cap, so one address can't use it all up and lock everyone else out.
 */
export const ADDRESS_RULES: Record<string, Rule> = {
  unlock: { max: 30, windowMs: 15 * MINUTE },
  response: { max: 200, windowMs: HOUR },
  view: { max: 300, windowMs: HOUR },
  upload: { max: 400, windowMs: HOUR },
  quiz: { max: 100, windowMs: HOUR },
  puzzle: { max: 200, windowMs: HOUR },
  verify: { max: 200, windowMs: HOUR },
  report: { max: 10, windowMs: HOUR },
  aiLogic: { max: 300, windowMs: HOUR },
  helper: { max: 100, windowMs: HOUR },
};

/** Used when a caller sends no device id: one allowance per form, shared. */
export const NO_DEVICE = "-";

/** Counts one go against `key`; false once the window's allowance is used. */
export async function allow(ctx: MutationCtx, key: string, rule: Rule) {
  const now = Date.now();
  const row = await ctx.db
    .query("rateLimits")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  if (!row) {
    await ctx.db.insert("rateLimits", { key, windowStart: now, count: 1 });
    return true;
  }
  if (now - row.windowStart >= rule.windowMs) {
    await ctx.db.patch(row._id, { windowStart: now, count: 1 });
    return true;
  }
  if (row.count >= rule.max) return false;
  await ctx.db.patch(row._id, { count: row.count + 1 });
  return true;
}

/**
 * Who a per-visitor limit counts: the address in a valid visitor ticket
 * (model/visitor.ts), which a script can't change at will the way it can a
 * made-up device id. Without one, the device id as before; or, once the
 * "forms.ipLimits" flag is on (tickets confirmed working in production),
 * every caller without a ticket shares one small allowance per form.
 */
async function visitorKey(ctx: MutationCtx, deviceId: string | undefined, ticket: string | undefined) {
  const ip = await ticketAddress(ticket);
  // Counted under a hash: the address itself is never written down.
  if (ip) return `ip:${(await sha256Hex(`visitor:${ip}`)).slice(0, 24)}`;
  if (await flagOn(ctx, "forms.ipLimits", null)) return NO_DEVICE;
  return deviceId?.trim().slice(0, 64) || NO_DEVICE;
}

/** Both the form's allowance and the visitor's (or the shared one for callers who can't be told apart). */
export async function allowForm(
  ctx: MutationCtx,
  name: string,
  formId: string,
  deviceId: string | undefined,
  perForm: Rule,
  perDevice: Rule,
  ticket?: string,
) {
  const device = await visitorKey(ctx, deviceId, ticket);
  if (device.startsWith("ip:")) {
    if (!(await allow(ctx, `${name}:${formId}:${device}`, ADDRESS_RULES[name] ?? perDevice))) return false;
    return await allow(ctx, `${name}:${formId}`, perForm);
  }
  // Without a device id everyone shares one allowance a tenth of the form's.
  const deviceRule = device === NO_DEVICE ? { max: Math.max(1, Math.floor(perForm.max / 10)), windowMs: perForm.windowMs } : perDevice;
  if (!(await allow(ctx, `${name}:${formId}:${device}`, deviceRule))) return false;
  return await allow(ctx, `${name}:${formId}`, perForm);
}
