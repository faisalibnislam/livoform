import { ConvexError, v } from "convex/values";
import {
  getAuthSessionId,
  getAuthUserId,
  modifyAccountCredentials,
  retrieveAccount,
} from "@convex-dev/auth/server";
import {
  action,
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { currentUser, platformValue, requireRecentAuth, requireUser, setPlatformValue } from "./model/identity";
import { allow } from "./model/rateLimit";
import { breached, BREACHED_MESSAGE } from "./model/pwned";
import { newSecret, otpauthUri, verifyTotp } from "./model/totp";
import { eraseUser } from "./model/erase";
import { normaliseEmail } from "./email";
import { send } from "./notifications";
import { renderAuthCodeEmail } from "./emails/authCode";
import { renderSecurityChange, renderSignInAlert } from "./emails/response";
import { securityChange } from "./model/securityAlert";
import { auditAlways } from "./model/team";
import { notify } from "./model/inbox";
import { isSealed, seal, unseal } from "./model/sealed";

/** A security notice in the person's own bell, beside any email. */
async function securityNotice(ctx: MutationCtx, userId: Id<"users">, title: string, body: string) {
  await notify(ctx, userId, { kind: "security", title, body, href: "/app/settings", action: "Review security", icon: "shield" });
}

/**
 * Settings → Account → Password and Security.
 *
 * Two-factor is real: an authenticator app's six-digit code, checked on every
 * new session before `requireUser` lets that session read anything. Recovery
 * codes are stored hashed and each works once. Sessions are Convex Auth's own;
 * Livoform keeps a note of each one's device and when it was last seen, which
 * is what the sessions list, sign-in alerts and "Sign out everywhere" use.
 */

const SITE = process.env.SITE_URL ?? "https://livoform.com";
const DAY = 24 * 60 * 60 * 1000;
export const RESTORE_DAYS = 30;
const LOCK_AFTER = 5;
const LOCK_MS = 5 * 60 * 1000;

async function sha256(text: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function recoveryCodes(n = 8) {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: n }, () => {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
    return `${chars.slice(0, 4)}-${chars.slice(4)}`;
  });
}

async function infoFor(ctx: QueryCtx | MutationCtx, sessionId: Id<"authSessions">) {
  return ctx.db
    .query("sessionInfo")
    .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
    .first();
}

/** Ends sessions, keeping the ones listed. Returns how many ended. */
async function endSessions(ctx: MutationCtx, userId: Id<"users">, keep: (Id<"authSessions"> | null)[]) {
  const sessions = await ctx.db
    .query("authSessions")
    .withIndex("userId", (q) => q.eq("userId", userId))
    .collect();
  let n = 0;
  const forget = new Set<string>();
  for (const s of sessions) {
    if (keep.includes(s._id)) continue;
    const tokens = await ctx.db
      .query("authRefreshTokens")
      .withIndex("sessionId", (q) => q.eq("sessionId", s._id))
      .collect();
    for (const t of tokens) await ctx.db.delete(t._id);
    const info = await infoFor(ctx, s._id);
    if (info?.browser) forget.add(info.browser);
    if (info) await ctx.db.delete(info._id);
    await ctx.db.delete(s._id);
    n++;
  }
  // A browser signed out from here is a stranger again: its next sign-in alerts.
  if (forget.size) {
    const user = await ctx.db.get(userId);
    const known = (user?.knownBrowsers ?? []).filter((b) => !forget.has(b));
    await ctx.db.patch(userId, { knownBrowsers: known.length ? known : undefined });
  }
  return n;
}

/* ------------------------------------------------------------------ */
/* What Settings shows                                                 */
/* ------------------------------------------------------------------ */

export const status = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const current = await getAuthSessionId(ctx);
    const now = Date.now();
    const sessions = (
      await ctx.db
        .query("authSessions")
        .withIndex("userId", (q) => q.eq("userId", user._id))
        .collect()
    ).filter((s) => s.expirationTime > now);
    const rows = await Promise.all(
      sessions.map(async (s) => {
        const info = await infoFor(ctx, s._id);
        return {
          _id: s._id,
          device: info?.device ?? "A browser",
          firstSeen: info?.firstSeen ?? s._creationTime,
          lastSeen: info?.lastSeen ?? s._creationTime,
          current: s._id === current,
        };
      }),
    );
    return {
      twoFactor: user.twoFactor
        ? { on: true, enabledAt: user.twoFactor.enabledAt, recoveryLeft: user.twoFactor.recovery.length }
        : { on: false, enabledAt: null, recoveryLeft: 0 },
      signInAlerts: user.signInAlerts !== false,
      emailChange: user.emailChange && user.emailChange.expiresAt > now ? { email: user.emailChange.email } : null,
      sessions: rows.sort((a, b) => Number(b.current) - Number(a.current) || b.lastSeen - a.lastSeen),
    };
  },
});

/**
 * Called by the app shell as it opens: remembers this session's device, and
 * the first time a session is seen for someone who has signed in before,
 * sends a sign-in alert unless they turned those off - or the session is in
 * a browser this account has signed in from before (users.knownBrowsers).
 */
export const touch = mutation({
  args: { device: v.string(), browser: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, { device, browser: raw }) => {
    const user = await currentUser(ctx);
    const browser = raw && /^[A-Za-z0-9-]{8,64}$/.test(raw) ? raw : undefined;
    const sessionId = await getAuthSessionId(ctx);
    if (!user || !sessionId || user.deactivatedAt) return null;
    const now = Date.now();
    const label = device.slice(0, 80) || "A browser";
    const info = await infoFor(ctx, sessionId);
    if (info && !info.pending) {
      if (now - info.lastSeen > 60_000 || info.device !== label || (browser && !info.browser)) {
        await ctx.db.patch(info._id, { lastSeen: now, device: label, ...(browser ? { browser } : {}) });
      }
      return null;
    }
    const before = await ctx.db
      .query("sessionInfo")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .filter((q) => q.neq(q.field("sessionId"), sessionId))
      .first();
    // A passkey sign-in made its row already; the app is seeing it for the first time now.
    if (info) await ctx.db.patch(info._id, { device: label, lastSeen: now, pending: undefined, ...(browser ? { browser } : {}) });
    else {
      await ctx.db.insert("sessionInfo", {
        sessionId,
        userId: user._id,
        device: label,
        browser,
        firstSeen: now,
        lastSeen: now,
      });
    }
    const known = !!browser && (user.knownBrowsers ?? []).includes(browser);
    if (browser) {
      // Most recent first, and only so many: an old one dropping off just alerts once more.
      await ctx.db.patch(user._id, {
        knownBrowsers: [browser, ...(user.knownBrowsers ?? []).filter((b) => b !== browser)].slice(0, 20),
      });
    }
    if (before && !known && user.signInAlerts !== false) {
      await securityNotice(
        ctx,
        user._id,
        `New sign-in: ${label}`,
        "If this was not you, change your password and sign out everywhere.",
      );
    }
    if (before && !known && user.signInAlerts !== false && user.email) {
      await ctx.scheduler.runAfter(0, internal.security.sendSignInAlert, {
        userId: user._id,
        to: user.email,
        device: label,
        at: now,
        zone: user.timezone ?? "UTC",
      });
    }
    return null;
  },
});

/** How long a new session has to open the app before Livoform alerts without it. */
const UNSEEN_MS = 10 * 60_000;
const UNSEEN_PAGE = 200;
const UNSEEN_DEVICE = "A sign-in that never opened the app";

/**
 * Every few minutes (crons.ts): sessions that signed in but never opened the
 * app, so `touch` never ran. A script using a stolen password does exactly
 * that, so these alert from here, with whatever is known of the device.
 */
export const alertUnseenSessions = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const until = Date.now() - UNSEEN_MS;
    const from = await platformValue<number>(ctx, "sessions.checkedUntil");
    // The first run only marks where checking starts.
    if (from === null) {
      await setPlatformValue(ctx, "sessions.checkedUntil", until);
      return null;
    }
    const fresh = await ctx.db
      .query("authSessions")
      .withIndex("by_creation_time", (q) => q.gt("_creationTime", from).lte("_creationTime", until))
      .take(UNSEEN_PAGE);
    for (const s of fresh) {
      const info = await infoFor(ctx, s._id);
      if (info && !info.pending) continue;
      const user = await ctx.db.get(s.userId);
      if (!user || user.deactivatedAt) continue;
      const before = await ctx.db
        .query("sessionInfo")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .filter((q) => q.neq(q.field("sessionId"), s._id))
        .first();
      if (info) await ctx.db.patch(info._id, { pending: undefined, device: UNSEEN_DEVICE });
      else {
        await ctx.db.insert("sessionInfo", { sessionId: s._id, userId: user._id, device: UNSEEN_DEVICE, firstSeen: s._creationTime, lastSeen: s._creationTime });
      }
      if (!before || user.signInAlerts === false) continue;
      await securityNotice(ctx, user._id, `New sign-in: ${UNSEEN_DEVICE}`, "If this was not you, change your password and sign out everywhere.");
      if (user.email) {
        await ctx.scheduler.runAfter(0, internal.security.sendSignInAlert, {
          userId: user._id,
          to: user.email,
          device: UNSEEN_DEVICE,
          at: s._creationTime,
          zone: user.timezone ?? "UTC",
        });
      }
    }
    const full = fresh.length === UNSEEN_PAGE;
    await setPlatformValue(ctx, "sessions.checkedUntil", full ? fresh[fresh.length - 1]!._creationTime : until);
    if (full) await ctx.scheduler.runAfter(0, internal.security.alertUnseenSessions, {});
    return null;
  },
});

export const sendSignInAlert = internalAction({
  args: { userId: v.id("users"), to: v.string(), device: v.string(), at: v.number(), zone: v.string() },
  returns: v.null(),
  handler: async (ctx, { userId, to, device, at, zone }) => {
    let when: string;
    try {
      when = new Date(at).toLocaleString("en-GB", { timeZone: zone, dateStyle: "long", timeStyle: "short" });
    } catch {
      when = new Date(at).toUTCString();
    }
    const subject = "New sign-in to Livoform";
    const result = await send({
      to: [to],
      subject,
      html: renderSignInAlert({ device, when, link: `${SITE}/app/settings` }),
    });
    await ctx.runMutation(internal.notifications.record, { userId, kind: "security", to, subject, ...result });
    return null;
  },
});

export const sendSecurityEmail = internalAction({
  args: { userId: v.id("users"), to: v.string(), subject: v.string(), lede: v.string() },
  returns: v.null(),
  handler: async (ctx, { userId, to, subject, lede }) => {
    const result = await send({
      to: [to],
      subject,
      html: renderSecurityChange({ heading: subject, lede, link: `${SITE}/app/settings` }),
    });
    await ctx.runMutation(internal.notifications.record, { userId, kind: "security", to, subject, ...result });
    return null;
  },
});

/** Settings → Account: the last changes to how this account is reached, and who can get at its data. */
export const activity = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const rows = await ctx.db
      .query("accountAudit")
      .withIndex("by_owner_at", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .filter((q) => q.neq(q.field("kind"), undefined))
      .take(20);
    return rows.map((r) => ({ _id: r._id, at: r.at, who: r.actorName, action: r.action, subject: r.subject ?? null }));
  },
});

export const setSignInAlerts = mutation({
  args: { on: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { on }) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, { signInAlerts: on });
    return null;
  },
});

/* ------------------------------------------------------------------ */
/* Two-factor                                                          */
/* ------------------------------------------------------------------ */

export const startTwoFactor = mutation({
  args: {},
  returns: v.object({ secret: v.string(), uri: v.string() }),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    // Turned on by someone else, two-factor would lock the owner out.
    await requireRecentAuth(ctx, user);
    if (user.twoFactor) throw new Error("Two-factor is already on.");
    const secret = newSecret();
    await ctx.db.patch(user._id, { twoFactorPending: { secret: await seal(secret), at: Date.now() } });
    return { secret, uri: otpauthUri(secret, user.email ?? "you") };
  },
});

export const enableTwoFactor = mutation({
  args: { code: v.string() },
  returns: v.union(
    v.object({ ok: v.literal(true), recovery: v.array(v.string()) }),
    v.object({ ok: v.literal(false), message: v.string() }),
  ),
  handler: async (ctx, { code }) => {
    const user = await requireUser(ctx);
    const pending = user.twoFactorPending;
    if (!pending || Date.now() - pending.at > 30 * 60 * 1000) {
      return { ok: false as const, message: "That setup expired. Start again to get a fresh code." };
    }
    const step = verifyTotp(await unseal(pending.secret), code, Date.now());
    if (step === null) {
      return { ok: false as const, message: "That code did not match. Check the app and try the newest one." };
    }
    const codes = recoveryCodes();
    await ctx.db.patch(user._id, {
      twoFactor: {
        secret: pending.secret,
        enabledAt: Date.now(),
        lastStep: step,
        recovery: await Promise.all(codes.map((c) => sha256(`${user._id}:${c}`))),
      },
      twoFactorPending: undefined,
    });
    // The session that turned it on has just proved it.
    const sessionId = await getAuthSessionId(ctx);
    if (sessionId) {
      const info = await infoFor(ctx, sessionId);
      if (info) await ctx.db.patch(info._id, { twoFactorAt: Date.now() });
      else
        await ctx.db.insert("sessionInfo", {
          sessionId,
          userId: user._id,
          device: "This browser",
          firstSeen: Date.now(),
          lastSeen: Date.now(),
          twoFactorAt: Date.now(),
        });
    }
    await securityChange(ctx, user._id, "Two-factor is on", "Signing in now asks for a code from your authenticator app.");
    return { ok: true as const, recovery: codes };
  },
});

/** A six-digit code, or one of the recovery codes (which is then spent). */
async function checkSecondFactor(ctx: MutationCtx, user: Doc<"users">, code: string) {
  const tf = user.twoFactor;
  if (!tf) return true;
  const secret = await unseal(tf.secret);
  const step = verifyTotp(secret, code, Date.now(), tf.lastStep);
  if (step !== null) {
    // A secret kept from before encryption is sealed now it has been used.
    await ctx.db.patch(user._id, { twoFactor: { ...tf, lastStep: step, secret: isSealed(tf.secret) ? tf.secret : await seal(secret) } });
    return true;
  }
  const hash = await sha256(`${user._id}:${code.trim().toLowerCase()}`);
  if (tf.recovery.includes(hash)) {
    await ctx.db.patch(user._id, { twoFactor: { ...tf, recovery: tf.recovery.filter((r) => r !== hash) } });
    return true;
  }
  return false;
}

/**
 * checkSecondFactor, with wrong codes counted on the account rather than the
 * session, so starting new sessions does not buy more guesses. Every
 * LOCK_AFTER wrong codes lock the account's code entry, for LOCK_MS the first
 * time and twice as long each time after, up to a day. A right code clears it.
 */
async function guardedSecondFactor(ctx: MutationCtx, user: Doc<"users">, code: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const now = Date.now();
  const lock = user.twoFactorLock;
  if (lock?.until && lock.until > now) {
    const mins = Math.ceil((lock.until - now) / 60000);
    return { ok: false, message: `Too many tries. Wait ${mins} ${mins === 1 ? "minute" : "minutes"} and try again.` };
  }
  if (await checkSecondFactor(ctx, user, code)) {
    if (lock) await ctx.db.patch(user._id, { twoFactorLock: undefined });
    return { ok: true };
  }
  const failures = (lock?.failures ?? 0) + 1;
  const locks = lock?.locks ?? 0;
  if (failures >= LOCK_AFTER) {
    const until = now + Math.min(LOCK_MS * 2 ** locks, DAY);
    await ctx.db.patch(user._id, { twoFactorLock: { failures: 0, locks: locks + 1, until } });
    if (locks === 0) {
      await securityNotice(
        ctx,
        user._id,
        "Two-factor codes locked for now",
        "Someone entered several wrong codes for your account. If it was not you, change your password.",
      );
    }
  } else {
    await ctx.db.patch(user._id, { twoFactorLock: { failures, locks, until: lock?.until } });
  }
  return { ok: false, message: "That code did not match. Use the newest one from your app, or a recovery code." };
}

export const disableTwoFactor = mutation({
  args: { code: v.string() },
  returns: v.object({ ok: v.boolean(), message: v.optional(v.string()) }),
  handler: async (ctx, { code }) => {
    const user = await requireUser(ctx);
    if (!user.twoFactor) return { ok: true };
    const checked = await guardedSecondFactor(ctx, user, code);
    if (!checked.ok) return { ok: false, message: checked.message };
    await ctx.db.patch(user._id, { twoFactor: undefined });
    await securityChange(ctx, user._id, "Two-factor is off", "Signing in now asks only for your password.");
    return { ok: true };
  },
});

export const newRecoveryCodes = mutation({
  args: { code: v.string() },
  returns: v.union(
    v.object({ ok: v.literal(true), recovery: v.array(v.string()) }),
    v.object({ ok: v.literal(false), message: v.string() }),
  ),
  handler: async (ctx, { code }) => {
    const user = await requireUser(ctx);
    if (!user.twoFactor) return { ok: false as const, message: "Two-factor is off." };
    const checked = await guardedSecondFactor(ctx, user, code);
    if (!checked.ok) return { ok: false as const, message: checked.message };
    const fresh = (await ctx.db.get(user._id))!.twoFactor!;
    const codes = recoveryCodes();
    await ctx.db.patch(user._id, {
      twoFactor: { ...fresh, recovery: await Promise.all(codes.map((c) => sha256(`${user._id}:${c}`))) },
    });
    await auditAlways(ctx, user._id, user, "security", "Made new recovery codes");
    return { ok: true as const, recovery: codes };
  },
});

/* ------------------------------------------------------------------ */
/* Confirming it's you (requireRecentAuth)                             */
/* ------------------------------------------------------------------ */

/** What this account can confirm it's them with. */
export const reauthMethods = query({
  args: {},
  returns: v.object({ password: v.boolean(), code: v.boolean() }),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const password = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", user._id).eq("provider", "password"))
      .first();
    return { password: !!password, code: !!user.twoFactor };
  },
});

async function markReauth(ctx: MutationCtx, user: Doc<"users">) {
  const sessionId = await getAuthSessionId(ctx);
  if (!sessionId) throw new ConvexError("Sign in again to continue.");
  const now = Date.now();
  const info = await infoFor(ctx, sessionId);
  if (info) await ctx.db.patch(info._id, { reauthAt: now });
  else await ctx.db.insert("sessionInfo", { sessionId, userId: user._id, device: "A browser", firstSeen: now, lastSeen: now, reauthAt: now, pending: true });
}

/** Confirming with the authenticator app's code (or a recovery code), under the same lockout as signing in. */
export const reauthWithCode = mutation({
  args: { code: v.string() },
  returns: v.object({ ok: v.boolean(), message: v.optional(v.string()) }),
  handler: async (ctx, { code }) => {
    const user = await requireUser(ctx);
    if (!user.twoFactor) return { ok: false, message: "Two-factor is off on this account. Use your password." };
    const checked = await guardedSecondFactor(ctx, user, code);
    if (!checked.ok) return { ok: false, message: checked.message };
    await markReauth(ctx, user);
    return { ok: true };
  },
});

export const reauthMark = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await markReauth(ctx, await requireUser(ctx));
    return null;
  },
});

/** Confirming with the account's password. Wrong ones count toward the sign-in limit. */
export const reauthWithPassword = action({
  args: { password: v.string() },
  returns: v.object({ ok: v.boolean(), message: v.optional(v.string()) }),
  handler: async (ctx, { password }): Promise<{ ok: boolean; message?: string }> => {
    const who: { userId: Id<"users">; email: string | null } = await ctx.runQuery(internal.security.me, {});
    if (!who.email) return { ok: false, message: "This account has no password. Sign out and sign in again instead." };
    try {
      await retrieveAccount(ctx, { provider: "password", account: { id: who.email, secret: password } });
    } catch {
      return { ok: false, message: "That password is not right." };
    }
    await ctx.runMutation(internal.security.reauthMark, {});
    return { ok: true };
  },
});

/**
 * The sign-in step after the password, for an account with two-factor on.
 * Reached through `currentUser`, since `requireUser` is exactly what refuses
 * this session until it succeeds. Wrong codes lock the account's code entry
 * for a while that grows each time (guardedSecondFactor).
 */
export const verifySession = mutation({
  args: { code: v.string() },
  returns: v.object({ ok: v.boolean(), message: v.optional(v.string()) }),
  handler: async (ctx, { code }) => {
    const user = await currentUser(ctx);
    const sessionId = await getAuthSessionId(ctx);
    if (!user || !sessionId) return { ok: false, message: "Sign in again to continue." };
    if (!user.twoFactor) return { ok: true };
    const now = Date.now();
    let info = await infoFor(ctx, sessionId);
    if (!info) {
      const id = await ctx.db.insert("sessionInfo", {
        sessionId,
        userId: user._id,
        device: "A browser",
        firstSeen: now,
        lastSeen: now,
        // The code step comes before the app opens; its first touch still runs the sign-in alert check.
        pending: true,
      });
      info = (await ctx.db.get(id))!;
    }
    const checked = await guardedSecondFactor(ctx, user, code);
    if (!checked.ok) return { ok: false, message: checked.message };
    await ctx.db.patch(info._id, { twoFactorAt: now, failures: 0, lockedUntil: undefined });
    return { ok: true };
  },
});

/* ------------------------------------------------------------------ */
/* Sessions and password                                               */
/* ------------------------------------------------------------------ */

export const signOutOthers = mutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const current = await getAuthSessionId(ctx);
    const n = await endSessions(ctx, user._id, [current]);
    await auditAlways(ctx, user._id, user, "security", "Signed out everywhere else", `${n} ${n === 1 ? "session" : "sessions"}`);
    return n;
  },
});

export const signOutSession = mutation({
  args: { sessionId: v.id("authSessions") },
  returns: v.null(),
  handler: async (ctx, { sessionId }) => {
    const user = await requireUser(ctx);
    const session = await ctx.db.get(sessionId);
    if (!session || session.userId !== user._id) return null;
    const others = (
      await ctx.db
        .query("authSessions")
        .withIndex("userId", (q) => q.eq("userId", user._id))
        .collect()
    )
      .filter((s) => s._id !== sessionId)
      .map((s) => s._id);
    await endSessions(ctx, user._id, others);
    return null;
  },
});

export const me = internalQuery({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return { userId: user._id, email: user.email ?? null };
  },
});

export const endOtherSessions = internalMutation({
  args: { userId: v.id("users"), keep: v.optional(v.id("authSessions")) },
  returns: v.number(),
  handler: async (ctx, { userId, keep }) => {
    const n = await endSessions(ctx, userId, [keep ?? null]);
    await securityChange(
      ctx,
      userId,
      "Your password was changed",
      n ? `${n} other ${n === 1 ? "device was" : "devices were"} signed out.` : "If this was not you, reset it now.",
    );
    return n;
  },
});

/**
 * Changing the password needs the current one. Every other session is signed
 * out afterwards; this one stays.
 */
export const changePassword = action({
  args: { current: v.string(), next: v.string() },
  returns: v.object({ signedOut: v.number() }),
  handler: async (ctx, { current, next }): Promise<{ signedOut: number }> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Sign in to do that.");
    const who: { userId: Id<"users">; email: string | null } = await ctx.runQuery(internal.security.me, {});
    if (!who.email) throw new ConvexError("This account has no email to sign in with.");
    if (next.length < 10) throw new ConvexError("Use at least 10 characters.");
    if (next === current) throw new ConvexError("That is the password you already have.");
    if (await breached(next)) throw new ConvexError(BREACHED_MESSAGE);
    try {
      await retrieveAccount(ctx, { provider: "password", account: { id: who.email, secret: current } });
    } catch {
      throw new ConvexError("Your current password is not right.");
    }
    await modifyAccountCredentials(ctx, { provider: "password", account: { id: who.email, secret: next } });
    const keep = (await getAuthSessionId(ctx)) ?? undefined;
    const signedOut: number = await ctx.runMutation(internal.security.endOtherSessions, { userId, keep });
    return { signedOut };
  },
});

/* ------------------------------------------------------------------ */
/* Changing the sign-in email                                          */
/* ------------------------------------------------------------------ */

export const requestEmailChange = mutation({
  args: { email: v.string() },
  returns: v.null(),
  handler: async (ctx, { email }) => {
    const user = await requireUser(ctx);
    await requireRecentAuth(ctx, user);
    const next = normaliseEmail(email);
    if (!next || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) throw new ConvexError("That does not look like an email address.");
    if (next === user.email) throw new ConvexError("That is already your email.");
    const taken =
      (await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", next))
        .first()) ??
      (await ctx.db
        .query("authAccounts")
        .withIndex("providerAndAccountId", (q) => q.eq("provider", "password").eq("providerAccountId", next))
        .first());
    if (taken) throw new ConvexError("Another Livoform account already uses that email.");
    if (!(await allow(ctx, `emailChange:${user._id}`, { max: 5, windowMs: 60 * 60_000 }))) {
      throw new ConvexError("You have asked for several codes already. Wait an hour, then try again.");
    }
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    const code = String(bytes[0]! % 1_000_000).padStart(6, "0");
    const expiresAt = Date.now() + 15 * 60 * 1000;
    await ctx.db.patch(user._id, {
      emailChange: { email: next, codeHash: await sha256(`${user._id}:${code}`), expiresAt, tries: 0 },
    });
    await ctx.scheduler.runAfter(0, internal.security.sendEmailCode, {
      userId: user._id,
      to: next,
      code,
      expiresAt,
    });
    return null;
  },
});

export const sendEmailCode = internalAction({
  args: { userId: v.id("users"), to: v.string(), code: v.string(), expiresAt: v.number() },
  returns: v.null(),
  handler: async (ctx, { userId, to, code, expiresAt }) => {
    const subject = `${code} is your Livoform code`;
    const result = await send({
      to: [to],
      subject,
      html: renderAuthCodeEmail({
        token: code,
        expires: new Date(expiresAt),
        heading: "Confirm your new email",
        lede: "Enter this code in Settings to make this your Livoform sign-in address.",
      }),
    });
    await ctx.runMutation(internal.notifications.record, { userId, kind: "security", to, subject, ...result });
    return null;
  },
});

export const confirmEmailChange = mutation({
  args: { code: v.string() },
  returns: v.object({ ok: v.boolean(), message: v.optional(v.string()) }),
  handler: async (ctx, { code }) => {
    const user = await requireUser(ctx);
    const pending = user.emailChange;
    if (!pending || pending.expiresAt < Date.now()) {
      return { ok: false, message: "That code has expired. Ask for a new one." };
    }
    if (pending.tries >= 5) return { ok: false, message: "Too many tries. Ask for a new code." };
    if ((await sha256(`${user._id}:${code.trim()}`)) !== pending.codeHash) {
      await ctx.db.patch(user._id, { emailChange: { ...pending, tries: pending.tries + 1 } });
      return { ok: false, message: "That code did not match." };
    }
    const clash = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) => q.eq("provider", "password").eq("providerAccountId", pending.email))
      .first();
    if (clash) return { ok: false, message: "Another Livoform account took that email in the meantime." };
    const accounts = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", user._id).eq("provider", "password"))
      .collect();
    for (const a of accounts) await ctx.db.patch(a._id, { providerAccountId: pending.email });
    await ctx.db.patch(user._id, {
      email: pending.email,
      emailVerificationTime: Date.now(),
      emailChange: undefined,
    });
    // The old address hears too: it is the one a person who lost control of
    // their account still reads.
    await securityChange(ctx, user._id, "Your sign-in email changed", `You sign in with ${pending.email} from now on.`, {
      to: user.email ?? undefined,
    });
    return { ok: true };
  },
});

export const cancelEmailChange = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, { emailChange: undefined });
    return null;
  },
});

/* ------------------------------------------------------------------ */
/* Deleting and restoring the account                                  */
/* ------------------------------------------------------------------ */

/**
 * Deleting deactivates straight away: every collecting form closes, every
 * session ends, and the data waits 30 days in case they change their mind.
 */
export const deleteAccount = mutation({
  args: { confirm: v.string() },
  returns: v.object({ purgeAt: v.number() }),
  handler: async (ctx, { confirm }) => {
    const user = await requireUser(ctx);
    if (confirm.trim().toLowerCase() !== "delete") throw new ConvexError('Type "delete" to confirm.');
    await requireRecentAuth(ctx, user);
    const now = Date.now();
    const forms = await ctx.db
      .query("forms")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .collect();
    for (const f of forms) {
      if (f.status !== "published") continue;
      await ctx.db.patch(f._id, {
        status: "closed",
        closing: { ...(f.closing ?? {}), closedBy: "account", closedAt: now },
      });
    }
    await ctx.db.patch(user._id, { deactivatedAt: now, selfDeletedAt: now });
    await endSessions(ctx, user._id, []);
    await auditAlways(ctx, user._id, user, "security", "Deleted the account", "It can be brought back for 30 days");
    // Paid plans end now, with the unused part refunded: nobody is charged
    // for an account they deleted, even inside the 30 days it can come back.
    await ctx.scheduler.runAfter(0, internal.billing.endForDeletion, { userId: user._id, why: "deleted their account" });
    return { purgeAt: now + RESTORE_DAYS * DAY };
  },
});

/** Inside the 30 days, one click brings it all back the way it was left. */
export const reactivate = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    // Only a person who deleted their own account can bring it back; a
    // suspension is lifted by staff, never from here.
    if (!user?.selfDeletedAt) return null;
    if (Date.now() - user.selfDeletedAt > RESTORE_DAYS * DAY) {
      throw new ConvexError("The 30 days have passed, so this account can no longer be restored.");
    }
    await ctx.db.patch(user._id, { deactivatedAt: undefined, selfDeletedAt: undefined });
    const forms = await ctx.db
      .query("forms")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .collect();
    for (const f of forms) {
      if (f.status === "closed" && f.closing?.closedBy === "account") {
        const { closedBy: _by, closedAt: _at, ...rest } = f.closing;
        void _by;
        void _at;
        await ctx.db.patch(f._id, { status: "published", closing: rest });
      }
    }
    return null;
  },
});

/**
 * Accounts their owners deleted more than 30 days ago are erased for good. A
 * suspension by staff is never erased by this.
 */
export const purgeDeactivated = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const cutoff = Date.now() - RESTORE_DAYS * DAY;
    const users = (
      await ctx.db
        .query("users")
        .withIndex("by_self_deleted", (q) => q.gt("selfDeletedAt", 0).lt("selfDeletedAt", cutoff))
        .take(20)
    ).filter((u) => !u.staffRole && u.deactivatedAt !== undefined);
    // One account per run keeps each transaction small; the cron comes back.
    const user = users[0];
    if (!user) return 0;
    await eraseUser(ctx, user);
    return users.length - 1;
  },
});

/**
 * Accounts where a Google sign-in was linked onto an account
 * that already existed with a password: the pattern an address-spoofing
 * sign-in would leave. For staff to review once, after the nOAuth fix:
 * `npx convex run security:oauthLinkAudit` (add --prod for production).
 * An empty list means nothing to look into.
 */
export const oauthLinkAudit = internalQuery({
  args: {},
  handler: async (ctx) => {
    const found: { userId: Id<"users">; email: string | null; provider: string; linkedAt: number; passwordSince: number }[] =
      [];
    for (const provider of ["google"]) {
      const linked = await ctx.db
        .query("authAccounts")
        .withIndex("providerAndAccountId", (q) => q.eq("provider", provider))
        .collect();
      for (const acc of linked) {
        const password = await ctx.db
          .query("authAccounts")
          .withIndex("userIdAndProvider", (q) => q.eq("userId", acc.userId).eq("provider", "password"))
          .first();
        if (!password || password._creationTime >= acc._creationTime) continue;
        const user = await ctx.db.get(acc.userId);
        found.push({
          userId: acc.userId,
          email: user?.email ?? null,
          provider,
          linkedAt: acc._creationTime,
          passwordSince: password._creationTime,
        });
      }
    }
    return found.sort((a, b) => b.linkedAt - a.linkedAt);
  },
});
