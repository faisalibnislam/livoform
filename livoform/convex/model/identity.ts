import { getAuthSessionId, getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import { Doc, Id } from "../_generated/dataModel";
import { MutationCtx, QueryCtx } from "../_generated/server";

/** The signed-in person, or null. Never throws - callers decide what a guest sees. */
export async function currentUser(ctx: QueryCtx | MutationCtx): Promise<Doc<"users"> | null> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) return null;
  return await ctx.db.get(userId);
}

/**
 * Whether this session has given its two-factor code. Always true for an
 * account without two-factor. Checked in `requireUser`, which every signed-in
 * function goes through, so a session holding only a password reads nothing.
 */
export async function twoFactorPassed(ctx: QueryCtx | MutationCtx, user: Doc<"users">) {
  if (!user.twoFactor) return true;
  const sessionId = await getAuthSessionId(ctx);
  if (!sessionId) return false;
  const info = await ctx.db
    .query("sessionInfo")
    .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
    .first();
  return !!info?.twoFactorAt;
}

/** The signed-in person, or a refusal. Use wherever a guest has no business. */
export async function requireUser(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
  // Coded, so the app can send them to sign in (src/lib/signedOut.ts): no
  // sign-in reached us at all, or it names a session that is gone.
  const sessionId = await getAuthSessionId(ctx);
  if (!sessionId) throw new ConvexError({ code: "signed-out", message: "Sign in to do that." });
  const ended = () => new ConvexError({ code: "session-ended", message: "Sign in to do that." });
  const user = await currentUser(ctx);
  if (!user) throw ended();
  // A sign-in token lasts an hour; a session signed out (from "Sign out
  // everywhere", a password reset) ends now rather than when it runs out.
  if (!(await ctx.db.get(sessionId))) throw ended();
  if (user.deactivatedAt) throw new Error("This account is deactivated. Reactivate it to continue.");
  if (!(await twoFactorPassed(ctx, user))) {
    throw new ConvexError({ code: "2fa", message: "Enter the code from your authenticator app to continue." });
  }
  return user;
}

/** How long signing in, or confirming it's you, lets sensitive changes through. */
export const RECENT_AUTH_MS = 10 * 60_000;

/**
 * Changes that would let someone keep an account they took over (a new
 * sign-in email, a passkey, two-factor, where responses go, API keys, apps),
 * or that destroy a lot at once, ask the person to prove it's them: a
 * session signed in within the last ten minutes counts, as does confirming
 * with a password or authenticator code (security.reauthWith*). A stolen
 * session cookie alone is not enough.
 */
export async function requireRecentAuth(ctx: QueryCtx | MutationCtx, user: Doc<"users">) {
  const sessionId = await getAuthSessionId(ctx);
  const session = sessionId ? await ctx.db.get(sessionId) : null;
  if (!session || session.userId !== user._id) throw new Error("Sign in to do that.");
  const now = Date.now();
  if (now - session._creationTime < RECENT_AUTH_MS) return;
  const info = await ctx.db
    .query("sessionInfo")
    .withIndex("by_session", (q) => q.eq("sessionId", session._id))
    .first();
  if (info?.reauthAt && now - info.reauthAt < RECENT_AUTH_MS) return;
  throw new ConvexError({ code: "reauth", message: "Confirm it’s you to make this change." });
}

/**
 * livoform.com/admin is gated by who you are: staff get the console, a signed-in
 * customer is offered their dashboard, a stranger is sent to the marketing site.
 * Staff without two-factor on are refused until they turn it on.
 */
export async function requireStaff(
  ctx: QueryCtx | MutationCtx,
  permission?: string,
): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (!user.staffRole) throw new Error("That is staff-only.");
  // Staff can see every account, so their own needs two-factor on (and,
  // through requireUser, given in this session) before the console opens.
  if (!user.twoFactor) {
    throw new ConvexError({ code: "staff2fa", message: "Turn on two-factor in Settings → Account before using the admin console." });
  }
  if (permission && user.staffRole !== "owner") {
    const allowed = await staffPermissions(ctx, user);
    if (!allowed.includes(permission)) {
      throw new Error(`Your role does not include "${permission}".`);
    }
  }
  return user;
}

export const PERMS = [
  "users.view",
  "users.suspend",
  "users.delete",
  "ai.access",
  "moderation",
  "support",
  "announcements",
  "flags",
  "billing",
  "team",
] as const;

export const ROLE_DEFAULTS: Record<string, string[]> = {
  owner: [...PERMS],
  admin: PERMS.filter((p) => p !== "team"),
  support: ["users.view", "support"],
};

/**
 * Two layers: `rolePerms` sets what a role can do, and a per-person override
 * snapshots the role grant at the moment of the first change - once somebody is
 * customised, later role changes no longer reach them.
 */
export async function staffPermissions(
  ctx: QueryCtx | MutationCtx,
  user: Doc<"users">,
): Promise<string[]> {
  if (user.staffRole === "owner") return [...PERMS];
  const override = await platformValue<Record<string, string[]>>(ctx, "staffPerms");
  const mine = override?.[user._id];
  if (mine) return mine;
  const roles = await platformValue<Record<string, string[]>>(ctx, "rolePerms");
  return roles?.[user.staffRole ?? ""] ?? ROLE_DEFAULTS[user.staffRole ?? ""] ?? [];
}

export async function platformValue<T>(
  ctx: QueryCtx | MutationCtx,
  key: string,
): Promise<T | null> {
  const row = await ctx.db
    .query("platform")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  return (row?.value as T) ?? null;
}

export async function setPlatformValue(ctx: MutationCtx, key: string, value: unknown) {
  const row = await ctx.db
    .query("platform")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  if (row) await ctx.db.patch(row._id, { value });
  else await ctx.db.insert("platform", { key, value });
}

export async function writeAudit(
  ctx: MutationCtx,
  actor: Doc<"users"> | null,
  action: string,
  subject?: string,
  detail?: string,
) {
  await ctx.db.insert("auditLog", {
    actorId: actor?._id,
    actorName: actor?.name ?? actor?.email ?? "Livoform",
    action,
    subject,
    detail,
    at: Date.now(),
  });
}

/**
 * Livoform AI is on for every account, with monthly credits set by its plan.
 * Staff can still turn it off for one account (an `aiAccess` row with
 * `enabled: false`), and a platform pause suspends everyone at once.
 */
export async function aiAllowed(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  const paused = (await platformValue<boolean>(ctx, "aiPaused")) ?? false;
  if (paused) return false;
  const row = await ctx.db
    .query("aiAccess")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
  return row?.enabled !== false;
}


