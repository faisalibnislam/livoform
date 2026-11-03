import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/**
 * Feature flags: a fixed set, each wired to something real in the product.
 *
 * A flag is on or off platform-wide, and when on it reaches a percentage of
 * accounts. Which accounts is decided by a stable hash of the flag and the
 * account, so raising the rollout from 20% to 50% keeps the first 20% and
 * adds more - nobody flickers in and out as the number moves.
 *
 * A flag nobody has touched in the console keeps its default, which is what
 * the product did before flags existed. Adding a key here without code that
 * reads it would put a switch in the console that does nothing, so the list
 * is closed: the console can change these, not invent new ones.
 */
export const FLAGS = [
  {
    key: "ai.live",
    label: "Live AI generation",
    description:
      "Livoform AI calls the model. Off, it still answers simple questions, but writes and changes nothing, and spends no credits.",
    defaultOn: true,
  },
  {
    key: "ai.brief",
    label: "Build from a brief",
    description: "Livoform AI can work from a pasted brief, an uploaded document or an existing form.",
    defaultOn: true,
  },
  {
    key: "forms.partials",
    label: "Save partial responses",
    description:
      "When somebody leaves a form half-way, what they answered is kept with a link to carry on. Decided by the form owner's account.",
    defaultOn: true,
  },
  {
    key: "app.dark",
    label: "Dark mode",
    description: "A dark theme for the app, chosen under Settings → General → Appearance.",
    defaultOn: false,
  },
  {
    key: "forms.strictAnswers",
    label: "Check answers on the server",
    description:
      "A submission whose answers the form would not allow (a required question left out, a choice that is not offered, a malformed email) is refused. Off, such submissions are stored and recorded for review (publicForm:validationReport).",
    defaultOn: true,
  },
  {
    key: "forms.ipLimits",
    label: "Limit live forms by address only",
    description:
      "Live forms count password guesses, submissions, uploads and the rest by the visitor's address, from the ticket their page carries. On, callers without a ticket (scripts talking to the backend directly) share one small allowance per form. Turn on once tickets are confirmed working.",
    defaultOn: false,
  },
  // Kill switches: each AI feature and outside connection, on unless turned off here.
  {
    key: "ai.followUp",
    label: "AI follow-up questions",
    description: "On written answers set to ask one. Off, forms carry on without asking.",
    defaultOn: true,
  },
  {
    key: "ai.classify",
    label: "Read every response with AI",
    description: "Sentiment, topics and urgency for forms with it on. Off, new responses are not read (and not charged).",
    defaultOn: true,
  },
  {
    key: "ai.transcribe",
    label: "Write out voice answers",
    description: "Voice recordings on questions set to be written out. Off, recordings are kept as they are.",
    defaultOn: true,
  },
  {
    key: "ai.search",
    label: "Search by meaning",
    description: "Indexing responses and searching them by meaning. Off, the inbox searches by words only.",
    defaultOn: true,
  },
  {
    key: "ai.translate",
    label: "AI translation of forms",
    description: "Drafting a form's translation with AI. Off, owners can still write translations themselves.",
    defaultOn: true,
  },
  {
    key: "api.connectedApps",
    label: "Connected apps (MCP and OAuth)",
    description: "Claude, ChatGPT and other apps people connected can use their Livoform. Off, those apps are refused; API keys still work.",
    defaultOn: true,
  },
  {
    key: "forms.agents",
    label: "Forms AI agents can fill in",
    description: "The /api/agent address for forms whose owners allowed agents. Off, it answers that agents are paused.",
    defaultOn: true,
  },
  {
    key: "notify.push",
    label: "Push notifications",
    description: "Notifications on people's phones and computers. Off, nothing is pushed; the bell and email carry on.",
    defaultOn: true,
  },
  {
    key: "connect.apps",
    label: "Google Sheets, Notion, Airtable and HubSpot",
    description: "Responses sent into those apps. Off, deliveries to them pause and are logged as paused.",
    defaultOn: true,
  },
  {
    key: "plan.core",
    label: "Sell the Core plan",
    description:
      "Core ($2 a month, no AI) on the pricing page, in Settings → Plan and at checkout, once its Polar products exist (Admin → Billing). Off, it is hidden and cannot be bought; companies already on it keep it.",
    defaultOn: false,
  },
  {
    key: "exports.xlsx",
    label: "Excel export",
    description: "Responses, contacts and analytics download as .xlsx as well as CSV.",
    defaultOn: true,
  },
] as const;

export type FlagKey = (typeof FLAGS)[number]["key"];

export function isFlagKey(key: string): key is FlagKey {
  return FLAGS.some((f) => f.key === key);
}

/** 0–99, the same for a given flag and account every time. */
export function bucketOf(key: string, id: string) {
  let h = 2166136261;
  for (const ch of `${key}:${id}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h % 100;
}

export async function flagOn(ctx: QueryCtx | MutationCtx, key: FlagKey, userId: Id<"users"> | null) {
  const def = FLAGS.find((f) => f.key === key)!;
  const row = await ctx.db
    .query("featureFlags")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  if (!row) return def.defaultOn;
  if (!row.enabled) return false;
  if (row.rollout >= 100) return true;
  if (!userId) return false;
  return bucketOf(key, userId) < row.rollout;
}

export async function flagsFor(ctx: QueryCtx | MutationCtx, userId: Id<"users"> | null) {
  const out = {} as Record<FlagKey, boolean>;
  for (const f of FLAGS) out[f.key] = await flagOn(ctx, f.key, userId);
  return out;
}

/**
 * Whether Core is on sale: its flag is on and both its Polar products exist.
 * The one check behind billing.onSale, the site and plan names in errors.
 */
export async function coreOnSale(ctx: QueryCtx | MutationCtx) {
  const row = await ctx.db
    .query("platform")
    .withIndex("by_key", (q) => q.eq("key", "polarProducts"))
    .unique();
  const products = (row?.value ?? {}) as Record<string, unknown>;
  const ready = !!products.core_month_seat && !!products.core_year_seat;
  return ready && (await flagOn(ctx, "plan.core", null));
}
