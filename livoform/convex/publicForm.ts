import { hasLimits, placesLeft, placesTaken, startPlaceCounts } from "./model/places";
import { liveLanguages } from "./translations";
import { announce } from "./connections";
import { isAudio, voiceLength } from "./model/voice";
import { owed, takesPayment } from "./payments";
import { ConvexError, v } from "convex/values";
import { answerArg, submitArgs, type SubmitArgs } from "./model/submitArgs";
import { action, internalAction, internalMutation, internalQuery, mutation, query, type MutationCtx } from "./_generated/server";
import { sendToRespondent } from "./notifications";
import { renderResumeLink } from "./emails/response";
import { validateAnswers } from "./model/validate";
import { servedForm } from "./model/served";
import type { Rule } from "./model/logicEval";
import { internal } from "./_generated/api";
import { closedReason, notifyResponse, tellFormTeam } from "./model/inbox";
import { queueClassify, queueReply, voiceToWrite } from "./model/aiReply";
import { chargeResponse, usesAiLogic } from "./model/aiMeter";
import { markAll, marked } from "./model/quiz";
import { Doc, Id } from "./_generated/dataModel";
import { QueryCtx } from "./_generated/server";
import { brandOf, formFor, identityOf, shouldAutoClose, themeLogos } from "./model/forms";
import { hashPassword, legacyPassword, passwordMatches, securityOf, weakHash } from "./model/security";
import { flagOn } from "./model/flags";
import { PLANS, hasFeature, planOfId } from "./model/plans";
import { computeAll } from "./model/calc";
import { accessOf } from "./model/access";
import { searchTextOf } from "./model/responseSearch";
import { countChange } from "./model/responseCounts";
import { RULES, allow, allowForm } from "./model/rateLimit";
import { checkRespondentFile } from "./model/uploads";
import { contactKeyOf, notePerson } from "./model/contacts";
import { formUrl, liveDomainOf } from "./model/handles";
import { formFiles, keepFiles, publicTheme } from "./model/keptFiles";

/**
 * The published form, as a respondent sees it.
 *
 * None of this requires a signed-in user. A form is reachable at
 * `/<handle>/<slug>` once its identity has claimed a handle, and at `/f/<slug>`
 * otherwise; both resolve here.
 *
 * The form's Security settings are enforced here, not in the browser: the
 * password, the spam check, one submission a minute per device, one response
 * per person when multiple submissions are off, and a required email.
 */

/** The smarter-form features the form's company plan includes. */
async function smartOf(ctx: QueryCtx, form: Doc<"forms">) {
  return {
    /** Hidden fields and pre-filled answers: on every plan. */
    hidden: true,
    piping: await hasFeature(ctx, form, "logic.piping"),
    calc: await hasFeature(ctx, form, "logic.calc"),
    redirect: await hasFeature(ctx, form, "forms.redirect"),
    /** AI conditions and facts read from answers. */
    ai: await hasFeature(ctx, form, "logic.ai"),
  };
}

/** Pro: the brand's own font file and custom CSS, dropped if the plan lapses. */
async function customLook(ctx: QueryCtx, form: Doc<"forms">) {
  const t = (form.theme ?? {}) as { customFont?: { name: string; storageId: Id<"_storage"> } | null; css?: string };
  const fontOk = !!t.customFont && (await hasFeature(ctx, form, "design.fonts"));
  const cssOk = !!t.css?.trim() && (await hasFeature(ctx, form, "design.css"));
  if (!fontOk && !cssOk) return null;
  const url = fontOk ? await ctx.storage.getUrl(t.customFont!.storageId) : null;
  return {
    font: fontOk && url ? { name: t.customFont!.name, url } : null,
    css: cssOk ? t.css!.slice(0, 20000) : null,
  };
}

/**
 * Partial responses are on every plan, behind the platform flag.
 */
async function partialsOn(ctx: QueryCtx, ownerId: Id<"users">) {
  return await flagOn(ctx, "forms.partials", ownerId);
}

/**
 * A file over the owner's plan cap is refused here as well as in the browser,
 * and the stored upload is removed rather than kept orphaned.
 *
 * A file must be a new upload or one already sent to this same form (a saved
 * partial, an edit): a storage id seen elsewhere, such as another form's logo,
 * is refused, and only a new upload is ever removed.
 */
async function checkUploads(
  ctx: MutationCtx,
  form: Doc<"forms">,
  answers: { blockId: Id<"blocks">; fileId?: Id<"_storage">; fileName?: string }[],
) {
  const capMb = PLANS[await planOfId(ctx, form)].uploadMb;
  for (const a of answers) {
    if (!a.fileId) continue;
    const block = await ctx.db.get(a.blockId);
    if (!block || block.formId !== form._id) throw new ConvexError("That answer isn’t for this form. Reload the page and try again.");
    const kept = await ctx.db
      .query("keptFiles")
      .withIndex("by_storage", (q) => q.eq("storageId", a.fileId!))
      .first();
    // Rows from before owners were recorded: only ones kept as answers.
    if (kept && (kept.owner ? kept.owner !== formFiles(form._id) : kept.kind !== "response")) {
      throw new ConvexError("That file can’t be used here. Upload it again.");
    }
    const fresh = !kept;
    await checkRespondentFile(ctx, a.fileId, a.fileName);
    const meta = await ctx.db.system.get(a.fileId);
    if (meta && meta.size > capMb * 1024 * 1024) {
      if (fresh) await ctx.storage.delete(a.fileId);
      throw new ConvexError(`That file is over ${capMb} MB. Try a smaller one.`);
    }
    // A voice question only ever takes a recording.
    if (block.type === "voice" && meta && !isAudio(meta.contentType)) {
      if (fresh) await ctx.storage.delete(a.fileId);
      throw new ConvexError("That recording could not be read. Try recording it again.");
    }
  }
}
const RATE_MS = 60_000;
const CLOSED_NOTE = "This form is closed. Thank you to everyone who answered.";

async function resolve(
  ctx: QueryCtx,
  slug: string,
  handle?: string,
): Promise<Doc<"forms"> | null> {
  const form = await ctx.db
    .query("forms")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .first();
  if (!form || form.deletedAt) return null;

  if (handle) {
    // The handle must actually belong to the identity the form publishes under,
    // or a form could be read from somebody else's link.
    const owner = await identityOf(ctx, form);
    if (owner?.handle !== handle) return null;
  }
  return form;
}


/** A quiz shortly over its time is still accepted, marked late, for slow networks. */
const LATE_GRACE_MS = 60_000;

/**
 * Whether a timed quiz arrived late. The clock is the server's attempt
 * (startQuiz), so a send without a valid one cannot prove it kept to the
 * limit: it is marked late rather than trusted. Changing a response already
 * sent keeps the mark it had; the builder's preview is never late.
 */
export function quizLate(
  timeLimit: number | undefined,
  attempt: { startedAt: number } | null,
  existing: Pick<Doc<"responses">, "partial" | "quiz"> | null,
  preview: boolean,
  now = Date.now(),
) {
  if (!timeLimit || preview) return false;
  if (attempt) return now > attempt.startedAt + timeLimit * 60_000 + LATE_GRACE_MS;
  if (existing && !existing.partial && existing.quiz) return !!existing.quiz.late;
  return true;
}

/**
 * Whether this person has already sent a complete answer to the form, matched
 * by device or by email. Read through the indexes, so the check costs the
 * same on a form with ten answers as on one with ten thousand.
 */
export async function answeredBefore(
  ctx: QueryCtx,
  formId: Id<"forms">,
  deviceId: string | undefined,
  email: string | undefined,
) {
  const sent = (rows: Doc<"responses">[]) => rows.some((r) => !r.partial && !r.preview);
  if (deviceId) {
    const mine = await ctx.db
      .query("responses")
      .withIndex("by_form_device", (q) => q.eq("formId", formId).eq("deviceId", deviceId))
      .take(50);
    if (sent(mine)) return true;
  }
  if (email) {
    const mine = await ctx.db
      .query("responses")
      .withIndex("by_form_email", (q) => q.eq("formId", formId).eq("respondentEmail", email))
      .take(50);
    if (sent(mine)) return true;
  }
  return false;
}

/** The form's quiz settings, when it is a quiz and the owner's plan has quizzes. */
async function quizOf(ctx: QueryCtx | MutationCtx, form: Doc<"forms">) {
  if (!form.quiz?.enabled) return null;
  return (await hasFeature(ctx, form, "quiz")) ? form.quiz : null;
}

function publicCondition<C extends { source?: string; value?: string }>(c: C): C {
  return c.source === "ai" ? { ...c, value: undefined } : c;
}

/** Everything the runner needs to show the questions. */
async function payload(ctx: QueryCtx, live: Doc<"forms">, opts: { draft?: boolean } = {}) {
  // The published version for respondents; the draft for the builder's preview.
  const served = await servedForm(ctx, live, opts);
  const form = served.form;
  const blocks = served.blocks;
  const rules = served.rules.filter((r) => r.enabled);

  const s = securityOf(form.security);
  const smart = await smartOf(ctx, form);
  const thanks = form.thanks as { redirect?: string } | null | undefined;
  // Several endings, hidden options and limited places are Pro.
  const advanced = await hasFeature(ctx, form, "logic.advanced");
  const taken = advanced ? await placesTaken(ctx, form._id, blocks) : new Map<string, number[]>();
  const quiz = await quizOf(ctx, form);
  const quizPublic = quiz
    ? {
        timeLimit: quiz.timeLimit ?? null,
        shuffleQuestions: !!quiz.shuffleQuestions,
        shuffleOptions: !!quiz.shuffleOptions,
        results: quiz.results,
        passMark: quiz.passMark ?? null,
        oneAttempt: !!quiz.oneAttempt,
      }
    : null;

  return {
    state: "open" as const,
    formId: form._id,
    title: form.title,
    brand: await brandOf(ctx, form),
    logos: await themeLogos(ctx, form.theme),
    welcome: form.welcome ?? null,
    // Sending people on to a page of the owner's is Pro.
    thanks: thanks ? { ...thanks, redirect: smart.redirect ? thanks.redirect : undefined } : null,
    theme: publicTheme(form.theme),
    closedMessage: form.closing?.message || CLOSED_NOTE,
    /** Which smarter-form features the owner's plan turns on here. */
    smart,
    calc: smart.calc ? (form.calc ?? []) : [],
    /** Pro: people are sent to pay, through the owner's Stripe, after sending. */
    payment: await takesPayment(ctx, form),
    uploadCapMb: PLANS[await planOfId(ctx, form)].uploadMb,
    custom: await customLook(ctx, form),
    /** The form's language, and (Pro) every other language it is offered in. */
    ...liveLanguages(form, served.translations, await hasFeature(ctx, form, "forms.languages")),
    rules: {
      spam: s.spam,
      requireEmail: s.requireEmail,
      editAfter: s.editAfter,
      multiple: s.multiple,
      /** Unfinished answers are kept, with a link back - a flag on the owner's account. */
      partials: await partialsOn(ctx, form.ownerId),
    },
    blocks: await Promise.all(blocks.map(async (b) => ({
      _id: b._id,
      kind: b.kind,
      type: b.type ?? null,
      title: b.title ?? null,
      help: b.help ?? null,
      placeholder: b.placeholder ?? null,
      required: b.required ?? false,
      options: b.options ?? null,
      rows: b.type === "matrix" ? (b.rows ?? []) : null,
      matrixMulti: b.type === "matrix" ? !!b.matrixMulti : null,
      accept: b.accept ?? null,
      scaleMin: b.scaleMin ?? null,
      scaleMax: b.scaleMax ?? null,
      maxSeconds: b.type === "voice" ? voiceLength(b.maxSeconds) : null,
      pageName: b.pageName ?? null,
      key: b.key ?? null,
      scores: smart.calc ? (b.scores ?? null) : null,
      defaultValue: b.type === "hidden" ? (b.defaultValue ?? null) : null,
      /** Places left per option; null where an option has no limit. */
      left: advanced ? placesLeft(b, taken) : null,
      extract: smart.ai && b.extract ? { from: b.extract.from } : null,
      /** Pro: the AI may ask one follow-up to this answer (what to dig into stays with the owner). */
      followUp: smart.ai && b.followUp?.on ? true : null,
      /** Quiz: what the question is worth, when it counts. */
      marks: quiz && marked(b) ? (b.marks ?? 1) : null,
      scaleLabels: b.scaleLabels ?? null,
      allowOther: !!b.allowOther,
      validation: b.validation ?? null,
      /** Content blocks: a picture (with its description) or a video link. */
      imageUrl: b.kind === "content" && b.imageId ? await ctx.storage.getUrl(b.imageId) : null,
      alt: b.alt ?? null,
      videoUrl: b.kind === "content" ? (b.videoUrl ?? null) : null,
      bookingUrl: b.type === "booking" ? (b.bookingUrl ?? null) : null,
    }))),
    /** Business: the quiz's settings the form itself needs - never the answers. */
    quiz: quizPublic,
    /** Pro: Livoform AI answers questions about the form, when the owner turned it on. */
    helper: live.helper && (await hasFeature(ctx, live, "forms.helper")) ? true : null,
    /** Business: an AI-written reply follows, and where it goes. */
    aiReply:
      form.aiReply?.enabled && (await hasFeature(ctx, form, "ai.reply"))
        ? { delivery: form.aiReply.delivery }
        : null,
    endings: advanced
      ? (form.endings ?? []).map((e) => ({ ...e, redirect: smart.redirect ? e.redirect : undefined }))
      : [],
    logic: rules
      // Rules the owner's plan no longer covers stop, rather than half-working.
      .filter((r) => advanced || (r.action !== "hide-options" && r.action !== "ending"))
      .map((r) => ({
        _id: r._id,
        join: r.join,
        // What an AI condition asks stays with the owner; the form only needs its id.
        conditions: r.conditions.map(publicCondition),
        groups: r.groups?.map((g) => ({ ...g, conditions: g.conditions.map(publicCondition) })) ?? null,
        action: r.action,
        targetId: r.targetId ?? null,
        options: r.options ?? null,
        endingId: r.endingId ?? null,
      })),
  };
}

/**
 * Whether a public link still leads anywhere. An unpublished, archived or
 * deleted form's link is dead: the page sends people to the owner's own
 * domain when they have one (its home lists what is open), and is a 404
 * otherwise. A closed form is still there, saying it is closed.
 */
export const linkState = query({
  args: { slug: v.string(), handle: v.optional(v.string()) },
  handler: async (ctx, { slug, handle }) => {
    const form = await resolve(ctx, slug, handle);
    if (form && (form.status === "published" || form.status === "closed")) {
      // The browser tab and a shared link's card: the form's title as
      // published, its welcome line, and its owner's name, logo and colour.
      const brand = await brandOf(ctx, form);
      const shown = (await servedForm(ctx, form)).form;
      return {
        live: true as const,
        home: null,
        title: shown.title,
        name: brand.name,
        icon: brand.markUrl,
        color: brand.color ?? null,
        about: shown.welcome?.message?.trim().slice(0, 200) || null,
        /** AI agents may fill it in (agents.ts): the page says where. */
        agents: !!form.agents && form.status === "published" && (await flagOn(ctx, "forms.agents", form.ownerId)),
      };
    }
    let owner: { ownerId: Id<"users">; brand: "me" | Id<"companies"> } | null = form
      ? { ownerId: form.ownerId, brand: form.brand }
      : null;
    if (!owner && handle) {
      const claim = await ctx.db
        .query("handles")
        .withIndex("by_value", (q) => q.eq("value", handle))
        .first();
      if (claim) owner = { ownerId: claim.userId, brand: claim.ownerType === "company" && claim.companyId ? claim.companyId : "me" };
    }
    return {
      live: false as const,
      home: owner ? await liveDomainOf(ctx, owner.ownerId, owner.brand) : null,
      title: null,
      name: null,
      icon: null,
      color: null,
      about: null,
    };
  },
});

/** How long opening a password-protected form lasts, before it is asked for again. */
const UNLOCK_MS = 12 * 60 * 60_000;

/**
 * Whether this visit may see and answer the form: it has no password, or the
 * visit holds an unlock from `unlock` made since the password was last set.
 */
async function unlocked(ctx: QueryCtx, form: Doc<"forms">, token: string | undefined) {
  const s = securityOf(form.security);
  if (!s.password || !s.passwordHash || !s.passwordSalt) return true;
  if (!token || legacyPassword(form.security)) return false;
  const row = await ctx.db
    .query("formUnlocks")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  return !!row && row.formId === form._id && row.salt === s.passwordSalt && Date.now() - row.at < UNLOCK_MS;
}

/**
 * Trades a form's password for an unlock this visit keeps. Guesses are
 * limited per device and per form; the check itself is slow by design
 * (model/security.ts), and a password stored the old way opens nothing.
 */
const UNLOCK_PROBLEM = v.union(v.literal("wrong"), v.literal("reset"), v.literal("slow"));

export const unlock = action({
  args: { slug: v.string(), handle: v.optional(v.string()), password: v.string(), deviceId: v.optional(v.string()), ticket: v.optional(v.string()) },
  returns: v.object({ token: v.optional(v.string()), problem: v.optional(UNLOCK_PROBLEM) }),
  handler: async (ctx, { slug, handle, password, deviceId, ticket }): Promise<{ token?: string; problem?: "wrong" | "reset" | "slow" }> => {
    // The guess is counted first, then checked here, where the slow hash has room.
    const start: { problem: "wrong" | "reset" | "slow" } | { formId: Id<"forms">; security: unknown } = await ctx.runMutation(
      internal.publicForm.unlockAttempt,
      { slug, handle, deviceId, ticket },
    );
    if ("problem" in start) return { problem: start.problem };
    const attempt = password.slice(0, 200);
    if (!(await passwordMatches(start.security, attempt))) return { problem: "wrong" };
    const s = securityOf(start.security);
    // Made again at today's strength while the right password is in hand.
    const stronger = weakHash(start.security) ? await hashPassword(attempt, s.passwordSalt!) : undefined;
    const token: string = await ctx.runMutation(internal.publicForm.unlockGrant, { formId: start.formId, salt: s.passwordSalt!, stronger });
    return { token };
  },
});

export const unlockAttempt = internalMutation({
  args: { slug: v.string(), handle: v.optional(v.string()), deviceId: v.optional(v.string()), ticket: v.optional(v.string()) },
  handler: async (ctx, { slug, handle, deviceId, ticket }): Promise<{ problem: "wrong" | "reset" | "slow" } | { formId: Id<"forms">; security: unknown }> => {
    const form = await resolve(ctx, slug, handle);
    if (!form) return { problem: "wrong" };
    const s = securityOf(form.security);
    if (legacyPassword(form.security)) return { problem: "reset" };
    if (!(await allowForm(ctx, "unlock", form._id, deviceId, RULES.unlocksPerForm, RULES.unlocksPerDevice, ticket))) {
      return { problem: "slow" };
    }
    if (!s.passwordSalt || !s.passwordHash) return { problem: "wrong" };
    return { formId: form._id, security: form.security };
  },
});

export const unlockGrant = internalMutation({
  args: { formId: v.id("forms"), salt: v.string(), stronger: v.optional(v.string()) },
  returns: v.string(),
  handler: async (ctx, { formId, salt, stronger }) => {
    const form = await ctx.db.get(formId);
    const s = securityOf(form?.security);
    // Upgraded only if the password wasn't changed in the meantime.
    if (form && stronger && s.passwordSalt === salt) await ctx.db.patch(formId, { security: { ...s, passwordHash: stronger } });
    const token = crypto.randomUUID();
    await ctx.db.insert("formUnlocks", { formId, token, salt, at: Date.now() });
    return token;
  },
});

export const bySlug = query({
  args: {
    slug: v.string(),
    handle: v.optional(v.string()),
    /** No longer read: older pages sent the password itself. */
    password: v.optional(v.string()),
    /** From `unlock`, for a form with a password. */
    unlock: v.optional(v.string()),
  },
  handler: async (ctx, { slug, handle, unlock: token }) => {
    const form = await resolve(ctx, slug, handle);
    if (!form) return null;
    // Scheduled to open: the link says when, rather than that it is unavailable.
    if (form.opensAt && form.opensAt > Date.now() && !form.deletedAt && (form.status === "draft" || form.status === "closed")) {
      return {
        state: "soon" as const,
        title: form.title,
        brand: await brandOf(ctx, form),
        logos: await themeLogos(ctx, form.theme),
        theme: publicTheme(form.theme),
        opensAt: form.opensAt,
        timezone: form.closing?.timezone ?? null,
        language: form.language ?? "en",
      };
    }
    if (form.status === "draft" || form.status === "archived") return { state: "draft" as const };

    const closed = form.status === "closed" || shouldAutoClose(form, Date.now());
    if (closed) {
      return {
        state: "closed" as const,
        title: form.title,
        brand: await brandOf(ctx, form),
        logos: await themeLogos(ctx, form.theme),
        theme: publicTheme(form.theme),
        message: form.closing?.message || CLOSED_NOTE,
        language: form.language ?? "en",
      };
    }

    if (!(await unlocked(ctx, form, token))) {
      return {
        state: "locked" as const,
        title: form.title,
        brand: await brandOf(ctx, form),
        logos: await themeLogos(ctx, form.theme),
        theme: publicTheme(form.theme),
        /** The password was stored the old way: only the owner setting it again opens the form. */
        reset: legacyPassword(form.security),
        language: form.language ?? "en",
      };
    }

    return payload(ctx, form);
  },
});

/**
 * The builder's preview: the same form, in whatever state it is in, for
 * anyone who can see the form in the editor.
 */
export const preview = query({
  args: { formId: v.id("forms") },
  handler: async (ctx, { formId }) => {
    const { form } = await accessOf(ctx, formId);
    return {
      ...(await payload(ctx, form, { draft: true })),
      status: form.status,
      url: await formUrl(ctx, form),
    };
  },
});

/**
 * Business: starting a timed quiz. The server keeps the start time, so the
 * limit holds however the browser's clock is set; a late send is marked late.
 */
export const startQuiz = mutation({
  args: { formId: v.id("forms"), deviceId: v.optional(v.string()), ticket: v.optional(v.string()) },
  returns: v.object({ attemptId: v.id("quizAttempts"), startedAt: v.number(), endsAt: v.union(v.number(), v.null()) }),
  handler: async (ctx, { formId, deviceId, ticket }) => {
    const form = await ctx.db.get(formId);
    if (!form || form.status !== "published") throw new ConvexError("That quiz is not open.");
    const quiz = await quizOf(ctx, form);
    if (!quiz) throw new ConvexError("That form is not a quiz.");
    if (!(await allowForm(ctx, "quiz", formId, deviceId, RULES.quizPerForm, RULES.quizPerDevice, ticket))) {
      throw new ConvexError("Too many attempts started from here. Try again later.");
    }
    if (quiz.oneAttempt && deviceId) {
      const done = await ctx.db
        .query("responses")
        .withIndex("by_form_device", (q) => q.eq("formId", formId).eq("deviceId", deviceId))
        .take(50);
      if (done.some((r) => !r.partial && !r.preview)) throw new ConvexError("You’ve already taken this quiz. It allows one attempt.");
    }
    const startedAt = Date.now();
    const attemptId = await ctx.db.insert("quizAttempts", { formId, startedAt, deviceId });
    return { attemptId, startedAt, endsAt: quiz.timeLimit ? startedAt + quiz.timeLimit * 60_000 : null };
  },
});

/** A view, counted once per opened form. */
export const recordView = mutation({
  args: {
    formId: v.id("forms"),
    started: v.optional(v.boolean()),
    source: v.optional(v.string()),
    deviceId: v.optional(v.string()),
    /** The signed visitor ticket from the form's page (model/visitor.ts). */
    ticket: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, { formId, started, source, deviceId, ticket }) => {
    const form = await ctx.db.get(formId);
    if (!form || form.status !== "published") return null;
    // Past the limit a view is simply not counted.
    if (!(await allowForm(ctx, "view", formId, deviceId, RULES.viewsPerForm, RULES.viewsPerDevice, ticket))) return null;
    await ctx.db.patch(formId, {
      views: (form.views ?? 0) + (started ? 0 : 1),
      starts: (form.starts ?? 0) + (started ? 1 : 0),
    });
    await ctx.db.insert("formEvents", {
      formId,
      ownerId: form.ownerId,
      kind: started ? "start" : "view",
      at: Date.now(),
      source: source?.slice(0, 80) || undefined,
    });
    return null;
  },
});

/**
 * Where a respondent's upload goes. The cap follows the owner's plan, stated
 * on the field, and is checked when the answer is sent (checkUploads). Only
 * handed out for a form that asks for a file or a recording, and that is
 * either live or open to the caller in the builder (its preview), so the
 * storage is not an open drop box.
 */
export const uploadUrl = mutation({
  args: { formId: v.id("forms"), deviceId: v.optional(v.string()), ticket: v.optional(v.string()) },
  returns: v.string(),
  handler: async (ctx, { formId, deviceId, ticket }) => {
    const form = await ctx.db.get(formId);
    if (!form || form.deletedAt) throw new ConvexError("That form is not here any more.");
    if (form.status !== "published") await formFor(ctx, formId, "read");
    const { blocks } = await servedForm(ctx, form, { draft: form.status !== "published" });
    if (!blocks.some((b) => b.type === "file" || b.type === "voice")) {
      throw new ConvexError("This form does not take uploads.");
    }
    if (!(await allowForm(ctx, "upload", formId, deviceId, RULES.uploadsPerForm, RULES.uploadsPerDevice, ticket))) {
      throw new ConvexError("Too many uploads from here for now. Try again later.");
    }
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Coming back to a response: a partial the person left, or - when the form
 * allows editing after submit - one they finished.
 */
export const resume = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const row = await ctx.db
      .query("responses")
      .withIndex("by_resume", (q) => q.eq("resumeToken", token))
      .first();
    if (!row || row.preview) return null;

    const form = await ctx.db.get(row.formId);
    if (!form || form.deletedAt) return null;
    if (!row.partial && !securityOf(form.security).editAfter) return null;

    // The resume page has only a token, so it needs the link back as well.
    const identity = await identityOf(ctx, form);

    return {
      formId: row.formId,
      editing: !row.partial,
      slug: form.slug,
      handle: identity?.handle ?? null,
      answers: row.answers.map((a) => ({
        blockId: a.blockId,
        value: a.value ?? null,
        values: a.values ?? null,
        fileId: a.fileId ?? null,
        fileName: a.fileName ?? null,
      })),
    };
  },
});


export type AnswerIn = {
  blockId: Id<"blocks">;
  value?: string;
  values?: string[];
  fileId?: Id<"_storage">;
  fileName?: string;
  followUp?: { question: string; answer: string };
};

/** Build and store the record; shared by the public link and the preview. */
/** utm_ tags, trimmed, or nothing when none were given. */
function cleanUtm(utm?: { source?: string; medium?: string; campaign?: string; term?: string; content?: string }) {
  if (!utm) return undefined;
  const out: Record<string, string> = {};
  for (const k of ["source", "medium", "campaign", "term", "content"] as const) {
    const v = utm[k]?.trim();
    if (v) out[k] = v.slice(0, 80);
  }
  return Object.keys(out).length ? out : undefined;
}

export async function store(
  ctx: MutationCtx,
  live: Doc<"forms">,
  args: {
    partial: boolean;
    device?: string;
    source?: string;
    durationMs?: number;
    deviceId?: string;
    ending?: string;
    attemptId?: Id<"quizAttempts">;
    timedOut?: boolean;
    answers: AnswerIn[];
    utm?: { source?: string; medium?: string; campaign?: string; term?: string; content?: string };
    /** Pay first: the payment Stripe has confirmed (payments.settle). */
    paid?: NonNullable<Doc<"responses">["payment"]>;
  },
  existing: Doc<"responses"> | null,
  preview: boolean,
) {
  // Everything the response is checked and marked against is the version
  // the person was shown: published, or the draft for a preview.
  const served = await servedForm(ctx, live, { draft: preview });
  const form = served.form;
  const blocks = served.blocks.filter((b) => b.kind === "field");
  const byId = new Map(blocks.map((b) => [b._id as string, b]));

  const answers = args.answers
    .filter((a) => byId.has(a.blockId))
    .map((a) => ({
      ...a,
      question: byId.get(a.blockId)!.title ?? "Question",
      // An AI follow-up only on a question that asks one, kept short.
      followUp:
        a.followUp && byId.get(a.blockId)!.followUp?.on
          ? { question: a.followUp.question.slice(0, 300), answer: a.followUp.answer.slice(0, 4000) }
          : undefined,
    }));

  // The respondent's name and email come from whichever fields collect them.
  const typed = (t: string) => answers.find((a) => byId.get(a.blockId)!.type === t && a.value);
  const named = typed("name") ?? typed("short-text");
  const mailed = typed("email");
  const phoned = typed("phone");
  const firm = typed("company");

  const record = {
    formId: form._id,
    ownerId: form.ownerId,
    submittedAt: Date.now(),
    partial: args.partial,
    answeredCount: answers.filter((a) => a.value || a.values?.length || a.fileId).length,
    totalCount: blocks.filter((b) => b.type !== "hidden").length,
    answers,
    respondentName: named?.value,
    // Only the form's own email question gives the address confirmations go to.
    respondentEmail: mailed?.value?.trim().toLowerCase() || existing?.respondentEmail,
    resumeEmail: existing?.resumeEmail,
    respondentPhone: phoned?.value?.trim(),
    respondentCompany: firm?.value?.trim(),
    device: args.device,
    source: preview ? "Preview" : args.source,
    utm: preview ? undefined : cleanUtm(args.utm),
    durationMs: args.durationMs,
    status: "new" as const,
    resumeToken: existing?.resumeToken ?? crypto.randomUUID(),
    // The respondent's own copy, once it is sent.
    receiptToken: existing?.receiptToken ?? (args.partial || preview ? undefined : crypto.randomUUID()),
    versionNumber: form.liveVersion,
    deviceId: args.deviceId,
    preview: preview || undefined,
    // Editing an answer keeps what the owner already added to it.
    note: existing?.note,
    tags: existing?.tags,
    // An AI reply already written is kept when the answers are edited.
    aiReply: existing?.aiReply,
    insight: existing?.insight,
    // Webhook events keep counting from where they were.
    revision: existing?.revision,
    // Only an ending the form actually has.
    ending: args.ending && (form.endings ?? []).some((e) => e.id === args.ending) ? args.ending : undefined,
  };

  // The server's own working-out of the calculations is the one kept.
  const calcVars = form.calc ?? [];
  const calc =
    calcVars.length && (await hasFeature(ctx, form, "logic.calc"))
      ? computeAll(
          calcVars,
          blocks.map((b) => ({ _id: b._id, kind: b.kind, type: b.type, key: b.key, options: b.options, scores: b.scores })),
          Object.fromEntries(answers.map((a) => [a.blockId as string, { value: a.value, values: a.values }])),
        )
      : undefined;
  const withCalc = calc ? { ...record, calc } : record;
  // A payment already made stays made; otherwise work out what is owed now.
  const payment = args.paid
    ? args.paid
    : existing?.payment?.status === "paid"
      ? existing.payment
      : !args.partial && !preview
        ? await owed(ctx, form, calc)
        : null;
  const withPay = payment ? { ...withCalc, payment } : withCalc;
  // Business: a quiz is marked as it arrives; written answers wait for the owner.
  const quizOn = !args.partial ? await quizOf(ctx, form) : null;
  const found = quizOn && args.attemptId ? await ctx.db.get(args.attemptId) : null;
  // Only this form's attempt, and one not already spent on another response.
  const attempt =
    found && found.formId === form._id && (!found.responseId || found.responseId === existing?._id) ? found : null;
  const full = quizOn
    ? {
        ...withPay,
        quiz: {
          ...markAll(blocks, answers, quizOn.passMark),
          ...(attempt ? { startedAt: attempt.startedAt } : {}),
          timedOut: args.timedOut || undefined,
          late: quizLate(quizOn.timeLimit, attempt, existing, preview) || undefined,
        },
      }
    : withPay;
  const searchable = { ...full, searchText: searchTextOf(full), contactKey: contactKeyOf(full) };

  const responseId = existing
    ? (await ctx.db.replace(existing._id, searchable), existing._id)
    : await ctx.db.insert("responses", searchable);
  await keepFiles(ctx, answers.map((a) => a.fileId), "response", formFiles(form._id));
  // The type is the browser's word for it: the file's own first bytes are checked too.
  if (answers.some((a) => a.fileId)) await ctx.scheduler.runAfter(0, internal.files.sniffAnswers, { responseId });
  if (attempt && !attempt.responseId) await ctx.db.patch(attempt._id, { responseId });

  // The form's running totals move by this one response, rather than being
  // counted again from every response the form has ever had.
  await countChange(ctx, form._id, existing ?? null, searchable);
  if (!preview && searchable.contactKey) await notePerson(ctx, form.ownerId, searchable.contactKey, searchable.submittedAt);

  // A response limit closes the form as soon as it is reached.
  const after = await ctx.db.get(form._id);
  if (after && after.status === "published" && shouldAutoClose(after, Date.now())) {
    await ctx.db.patch(form._id, {
      status: "closed",
      closing: { ...(after.closing ?? {}), closedBy: "automatically", closedAt: Date.now() },
    });
    await tellFormTeam(ctx, after, {
      kind: "closed",
      title: `${after.title} closed itself`,
      body: closedReason(after, Date.now()),
      href: `/app/forms/${after._id}`,
      action: "Open the form",
      icon: "lock",
    });
  }

  // Changing a response that was already sent: its integrations hear about
  // the change, and nothing that greets a new response runs again.
  if (!args.partial && !preview && existing && !existing.partial) {
    await announce(ctx, responseId, "response.updated");
    if (form.semantic) await ctx.scheduler.runAfter(0, internal.semantic.index, { responseIds: [responseId] });
    return { responseId, resumeToken: record.resumeToken, pay: payment?.status === "pending" };
  }

  if (!args.partial && !preview) {
    const saved = await ctx.db.get(responseId);
    if (saved && after) await notifyResponse(ctx, after, saved);
    // AI logic read this response while it was filled in: it counts once
    // against the company's AI, whether or not a reply is written too.
    // usesAiLogic checks the plan and AI switches too: rules left over from a
    // plan with AI, which no longer run, cost nothing.
    if (await usesAiLogic(ctx, form)) await chargeResponse(ctx, form, responseId);
    // Pro: voice answers are written out first, so the AI reply and reading
    // that follow can use what was said. They wait for it.
    const hold = !!saved && (await voiceToWrite(ctx, form, saved));
    // The AI reply is queued first, so the confirmation knows to wait for it.
    const reply = !existing?.aiReply && (await queueReply(ctx, form, responseId, { hold }));
    // Pro: reading every response without a reply (sentiment, topics, urgency).
    const classify = !existing?.insight && (await queueClassify(ctx, form, responseId, { hold }));
    if (hold) await ctx.scheduler.runAfter(0, internal.transcribe.run, { responseId, reply, classify });
    // Pro: searchable by meaning (it checks the plan and AI switches itself).
    if (form.semantic) await ctx.scheduler.runAfter(hold ? 90_000 : 0, internal.semantic.index, { responseIds: [responseId] });
    // Instant quiz results go out by email as soon as the mark is in.
    if (quizOn?.results === "instant" && quizOn.emailResults && "quiz" in full && !full.quiz.pending) {
      await ctx.scheduler.runAfter(0, internal.quiz.emailResult, { responseId });
    }
    await ctx.scheduler.runAfter(0, internal.notifications.onResponse, { responseId });
    await announce(ctx, responseId, "response.created");
  }
  return { responseId, resumeToken: record.resumeToken, pay: payment?.status === "pending" };
}

/* ---------- Reporting a form ----------

   Anyone who opens a form can report it (the live form's "Report this form").
   A report needs a spam pass like a submission, is limited per device and per
   form, and lands in the console's moderation queue (admin.reports), where
   staff dismiss it or lock the form. Reports about a form that is already
   waiting add to that one, so the queue shows how many came in. */

const REPORT_REASONS = { phishing: "Phishing or asks for passwords", scam: "Spam or a scam", harmful: "Illegal or harmful", other: "Something else" } as const;

export const report = mutation({
  args: {
    formId: v.id("forms"),
    reason: v.union(v.literal("phishing"), v.literal("scam"), v.literal("harmful"), v.literal("other")),
    detail: v.optional(v.string()),
    contact: v.optional(v.string()),
    pass: v.id("humanPasses"),
    deviceId: v.optional(v.string()),
    /** The signed visitor ticket from the form's page (model/visitor.ts). */
    ticket: v.optional(v.string()),
  },
  returns: v.union(v.literal("sent"), v.literal("slow")),
  handler: async (ctx, { formId, reason, detail, contact, pass, deviceId, ticket }) => {
    const form = await ctx.db.get(formId);
    if (!form || form.deletedAt) throw new ConvexError("That form is no longer here.");
    if (!(await spendPass(ctx, pass, formId))) throw new ConvexError("Livoform couldn't check that you're a person. Try again.");
    if (!(await allowForm(ctx, "report", formId, deviceId, RULES.reportsPerForm, RULES.reportsPerDevice, ticket))) return "slow";
    if (!(await allow(ctx, "report", RULES.reportsEveryone))) return "slow";

    const now = Date.now();
    const line = `${REPORT_REASONS[reason]}${detail?.trim() ? `: ${detail.trim().slice(0, 1000)}` : ""}`;
    const email = contact?.trim().toLowerCase().slice(0, 200);
    const replyTo = email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined;
    const waiting = await ctx.db
      .query("moderation")
      .withIndex("by_form_state", (q) => q.eq("formId", formId).eq("state", "open"))
      .first();
    if (waiting) {
      await ctx.db.patch(waiting._id, {
        reason: `${waiting.reason}\n${line}`.slice(-4000),
        count: (waiting.count ?? 1) + 1,
        lastReportedAt: now,
        ...(replyTo && !waiting.contact ? { contact: replyTo } : {}),
      });
      return "sent";
    }
    const owner = await ctx.db.get(form.ownerId);
    const reportId = await ctx.db.insert("moderation", {
      formId,
      formTitle: form.title.slice(0, 200),
      ownerName: owner?.name ?? owner?.email ?? "Unknown",
      reason: line,
      state: "open",
      reportedAt: now,
      lastReportedAt: now,
      count: 1,
      ...(replyTo ? { contact: replyTo } : {}),
    });
    await ctx.scheduler.runAfter(0, internal.moderationMail.tellStaff, { reportId });
    return "sent";
  },
});

/** How long a passed Turnstile check can be used to send. */
const PASS_MS = 10 * 60_000;

async function spendPass(ctx: MutationCtx, id: Id<"humanPasses">, formId: Id<"forms">) {
  const pass = await ctx.db.get(id);
  if (!pass || pass.used || pass.formId !== formId || Date.now() - pass.at > PASS_MS) return false;
  // A puzzle handed out but not yet solved is no pass.
  if (pass.puzzle && !pass.solved) return false;
  await ctx.db.patch(id, { used: true });
  return true;
}

/** The `action` the live form's Turnstile widget is rendered with (components/live/Turnstile.tsx). */
export const TURNSTILE_ACTION = "livoform-form";

/** Livoform's own hosts, where a form's Turnstile widget may run. */
function ownHosts() {
  const hosts = new Set(["livoform.com", "www.livoform.com"]);
  for (const raw of [process.env.SITE_URL, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (!raw) continue;
    try {
      hosts.add(new URL(raw).hostname.toLowerCase());
    } catch {
      // Not a URL: ignored.
    }
  }
  return hosts;
}

/**
 * Before Cloudflare is asked: the form must exist and be published, and the
 * call counts against limits per form and per visitor. Hands back the hosts
 * a token for this form may come from: Livoform's own, and the form's
 * verified custom domain while the plan still has custom domains.
 */
export const admitVerify = internalMutation({
  args: { formId: v.id("forms"), deviceId: v.optional(v.string()), ticket: v.optional(v.string()) },
  returns: v.union(v.array(v.string()), v.null()),
  handler: async (ctx, { formId, deviceId, ticket }) => {
    const form = await ctx.db.get(formId);
    if (!form || form.deletedAt || form.status !== "published") return null;
    if (!(await allowForm(ctx, "verify", formId, deviceId, RULES.verifyPerForm, RULES.verifyPerDevice, ticket))) return null;
    const hosts = ownHosts();
    const domain = await liveDomainOf(ctx, form.ownerId, form.brand);
    if (domain) hosts.add(domain.toLowerCase());
    return [...hosts];
  },
});

/** Cloudflare's verdict: passed, on one of the form's own hosts, from the live form's widget. */
export function turnstilePassed(out: { success?: boolean; hostname?: string; action?: string }, hosts: string[]) {
  if (out.success !== true) return false;
  const host = (out.hostname ?? "").toLowerCase().replace(/\.$/, "");
  if (!host || !hosts.includes(host)) return false;
  // The live form renders its widget with this action, so a token from
  // another Livoform widget (sign-in, the site assistant) is not one.
  // A page loaded before the action was set falls back to the puzzle.
  return out.action === TURNSTILE_ACTION;
}

/**
 * Checks a Cloudflare Turnstile token and, when it passes, hands back a
 * one-time pass the submission spends. Null when Turnstile is not set up,
 * the form is not open, the caller has asked too often, or the check failed
 * (not passed, another site's token, another widget's); the form then solves
 * a puzzle instead.
 */
export const verifyHuman = action({
  args: { formId: v.id("forms"), token: v.string(), deviceId: v.optional(v.string()), ticket: v.optional(v.string()) },
  returns: v.union(v.id("humanPasses"), v.null()),
  handler: async (ctx, { formId, token, deviceId, ticket }): Promise<Id<"humanPasses"> | null> => {
    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret || !token) return null;
    const hosts = await ctx.runMutation(internal.publicForm.admitVerify, { formId, deviceId, ticket });
    if (!hosts) return null;
    try {
      const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ secret, response: token.slice(0, 2048) }).toString(),
        signal: AbortSignal.timeout(8000),
      });
      const out = (await res.json()) as { success?: boolean; hostname?: string; action?: string };
      if (!turnstilePassed(out, hosts)) return null;
    } catch {
      return null;
    }
    return await ctx.runMutation(internal.publicForm.issuePass, { formId });
  },
});

/**
 * Leading zero bits a puzzle's answer needs: about a million tries, a second
 * or two on a phone with the solver in components/live/puzzle.ts, and the
 * same again for every response a script wants to send.
 */
export const PUZZLE_BITS = 20;

/** PUZZLE_BITS, or fewer where tests ask (LIVOFORM_PUZZLE_BITS), so solving one stays quick on a slow machine. */
export function puzzleBits() {
  return Math.min(PUZZLE_BITS, Number(process.env.LIVOFORM_PUZZLE_BITS) || PUZZLE_BITS);
}

/**
 * The fallback when Turnstile cannot run: a proof-of-work. The server hands
 * out a random challenge; the browser finds a number whose SHA-256 with it
 * starts with PUZZLE_BITS zero bits (solvePuzzle checks it). A second or two
 * for one person, costly for a script sending thousands, and limited per
 * form and per visitor besides.
 */
export const puzzle = mutation({
  args: { formId: v.id("forms"), deviceId: v.optional(v.string()), ticket: v.optional(v.string()) },
  returns: v.object({ id: v.id("humanPasses"), challenge: v.string(), bits: v.number() }),
  handler: async (ctx, { formId, deviceId, ticket }) => {
    const form = await ctx.db.get(formId);
    if (!form || form.deletedAt || form.status !== "published") throw new ConvexError("That form is not accepting answers.");
    if (!(await allowForm(ctx, "puzzle", formId, deviceId, RULES.puzzlesPerForm, RULES.puzzlesPerDevice, ticket))) {
      throw new ConvexError("This form is taking a lot of answers right now. Try again in a minute.");
    }
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const challenge = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    const bits = puzzleBits();
    const id = await ctx.db.insert("humanPasses", { formId, at: Date.now(), puzzle: challenge, bits });
    return { id, challenge, bits };
  },
});

/** Turns a puzzle into a pass when the answer is right; each puzzle can be tried once. */
export const solvePuzzle = mutation({
  args: { id: v.id("humanPasses"), nonce: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { id, nonce }) => {
    const pass = await ctx.db.get(id);
    if (!pass?.puzzle || pass.solved || pass.used || Date.now() - pass.at > PASS_MS) return false;
    const ok = await puzzleSolved(pass.puzzle, nonce.slice(0, 32), pass.bits ?? PUZZLE_BITS);
    await ctx.db.patch(id, ok ? { solved: true } : { used: true });
    return ok;
  },
});

export async function puzzleSolved(challenge: string, nonce: string, bits: number) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${challenge}:${nonce}`)));
  let zeros = 0;
  for (const byte of digest) {
    if (byte === 0) {
      zeros += 8;
      if (zeros >= bits) return true;
      continue;
    }
    zeros += Math.clz32(byte) - 24;
    break;
  }
  return zeros >= bits;
}

export const issuePass = internalMutation({
  args: { formId: v.id("forms") },
  returns: v.id("humanPasses"),
  handler: async (ctx, { formId }) => ctx.db.insert("humanPasses", { formId, at: Date.now() }),
});

export const prunePasses = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const stale = await ctx.db
      .query("formUnlocks")
      .withIndex("by_at", (q) => q.lt("at", Date.now() - UNLOCK_MS))
      .take(1000);
    for (const u of stale) await ctx.db.delete(u._id);
    const old = await ctx.db
      .query("humanPasses")
      .withIndex("by_at", (q) => q.lt("at", Date.now() - 3_600_000))
      .take(1000);
    for (const p of old) await ctx.db.delete(p._id);
    return null;
  },
});

/**
 * The answers checked against the form on the server (model/validate.ts).
 * While the forms.strictAnswers flag is off for the owner, what would be
 * refused is only recorded, so false alarms can be found first.
 */
/** The form's calculations for a set of answers, as store works them out (Pro). */
export async function calcFor(ctx: QueryCtx, live: Doc<"forms">, answers: AnswerIn[]) {
  const served = await servedForm(ctx, live);
  const calcVars = served.form.calc ?? [];
  if (!calcVars.length || !(await hasFeature(ctx, served.form, "logic.calc"))) return undefined;
  const blocks = served.blocks.filter((b) => b.kind === "field");
  return computeAll(
    calcVars,
    blocks.map((b) => ({ _id: b._id, kind: b.kind, type: b.type, key: b.key, options: b.options, scores: b.scores })),
    Object.fromEntries(answers.map((a) => [a.blockId as string, { value: a.value, values: a.values }])),
  );
}

/** Everything wrong with a set of answers, against the published form and its rules. */
export async function answerProblems(
  ctx: MutationCtx,
  form: Doc<"forms">,
  args: { partial: boolean; ending?: string; answers: AnswerIn[] },
) {
  const served = await servedForm(ctx, form);
  const advanced = await hasFeature(ctx, form, "logic.advanced");
  const rules = served.rules.filter(
    (r) => r.enabled && (advanced || (r.action !== "hide-options" && r.action !== "ending")),
  );
  return validateAnswers(served.form, served.blocks, rules as unknown as Rule[], args.answers, {
    partial: args.partial,
    ending: args.ending,
  });
}

async function checkAnswers(
  ctx: MutationCtx,
  form: Doc<"forms">,
  args: { partial: boolean; ending?: string; answers: AnswerIn[] },
) {
  const problems = await answerProblems(ctx, form, args);
  if (!problems.length) return;
  if (await flagOn(ctx, "forms.strictAnswers", form.ownerId)) {
    throw new ConvexError({ code: "invalid", message: problems[0]!.message, blockId: problems[0]!.blockId ?? null });
  }
  await ctx.db.insert("validationLog", {
    formId: form._id,
    at: Date.now(),
    partial: args.partial,
    problems: problems.slice(0, 12).map((p) => ({ code: p.code, ...(p.blockId ? { blockId: p.blockId } : {}) })),
  });
}

/**
 * What log-only checking found in the last `days` days, by kind: the review
 * before switching on forms.strictAnswers. `npx convex run publicForm:validationReport`.
 */
export const validationReport = internalQuery({
  args: { days: v.optional(v.number()) },
  handler: async (ctx, { days }) => {
    const since = Date.now() - (days ?? 7) * 86_400_000;
    const rows = await ctx.db
      .query("validationLog")
      .withIndex("by_at", (q) => q.gt("at", since))
      .take(5000);
    const byCode: Record<string, number> = {};
    const forms = new Set<string>();
    for (const r of rows) {
      forms.add(r.formId);
      for (const p of r.problems) byCode[p.code] = (byCode[p.code] ?? 0) + 1;
    }
    return { submissions: rows.length, forms: forms.size, byCode, latest: rows.slice(-20) };
  },
});

export const pruneValidationLog = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const old = await ctx.db
      .query("validationLog")
      .withIndex("by_at", (q) => q.lt("at", Date.now() - 30 * 86_400_000))
      .take(500);
    for (const r of old) await ctx.db.delete(r._id);
    return null;
  },
});

/**
 * Submitting. A partial is a real record - it keeps what was answered before
 * the person left, and carries a token so they can be sent back to it. The
 * token, not a response id, is what lets a record be replaced.
 */
/**
 * What a complete response must clear before it is kept, from a browser or
 * from an AI agent: a limited place still free, the email the form needs,
 * one answer per person, one quiz attempt. Throws what to tell them.
 */
export async function admit(
  ctx: MutationCtx,
  form: Doc<"forms">,
  args: { deviceId?: string; answers: AnswerIn[] },
  existing: Doc<"responses"> | null,
) {
  const s = securityOf(form.security);
  const { blocks } = await servedForm(ctx, form);
  const emailIds = new Set(blocks.filter((b) => b.type === "email").map((b) => b._id as string));
  const email = args.answers
    .find((a) => emailIds.has(a.blockId) && a.value?.trim())
    ?.value?.trim()
    .toLowerCase();

  // Limited places: a place is only taken if it is still free when sent.
  if (blocks.some(hasLimits) && (await hasFeature(ctx, form, "logic.advanced"))) {
    await startPlaceCounts(ctx, form._id, blocks);
    const taken = await placesTaken(ctx, form._id, blocks, existing);
    for (const a of args.answers) {
      const b = blocks.find((x) => x._id === a.blockId);
      if (!b || !hasLimits(b)) continue;
      const left = placesLeft(b, taken) ?? [];
      for (const picked of a.values ?? (a.value ? [a.value] : [])) {
        const i = (b.options ?? []).indexOf(picked);
        if (i >= 0 && left[i] !== null && left[i]! <= 0) {
          throw new ConvexError(`“${picked}” has just filled up. Pick another and send again.`);
        }
      }
    }
  }

  if (s.requireEmail && !email) {
    throw new ConvexError("This form needs your email address before it can be sent.");
  }

  if (!s.multiple && !existing) {
    if (await answeredBefore(ctx, form._id, args.deviceId, email)) {
      throw new ConvexError("You have already answered this form. Thank you.");
    }
  }

  // Business: a quiz taken once per person - by device and by email.
  const quiz = await quizOf(ctx, form);
  if (quiz && existing && !existing.partial) throw new ConvexError("Answers to a quiz can’t be changed once sent.");
  if (quiz?.oneAttempt && !existing) {
    if (await answeredBefore(ctx, form._id, args.deviceId, email)) {
      throw new ConvexError("You’ve already taken this quiz. It allows one attempt.");
    }
  }
}



/**
 * Every check a submission must pass before it is kept - or, on a form that
 * takes payment first, held until it is paid. Returns the form and the
 * response it continues, or the reply to give straight away.
 */
export async function vet(
  ctx: MutationCtx,
  args: SubmitArgs,
): Promise<{ form: Doc<"forms">; existing: Doc<"responses"> | null } | { early: { responseId: Id<"responses">; resumeToken: string; pay: boolean } }> {
  const form = await ctx.db.get(args.formId);
  if (!form || form.deletedAt) throw new ConvexError("That form is no longer available.");
  if (form.status !== "published") throw new ConvexError("That form is not accepting answers.");
  if (shouldAutoClose(form, Date.now())) throw new ConvexError("That form has closed.");
  if (!(await unlocked(ctx, form, args.unlock))) {
    throw new ConvexError("This form needs its password.");
  }

  const s = securityOf(form.security);
  await checkUploads(ctx, form, args.answers);
  if (args.partial && !(await partialsOn(ctx, form.ownerId))) {
    throw new ConvexError("This form does not keep unfinished answers.");
  }
  await checkAnswers(ctx, form, args);

  const existing = args.resumeToken
    ? await ctx.db
        .query("responses")
        .withIndex("by_resume", (q) => q.eq("resumeToken", args.resumeToken!))
        .first()
    : null;
  if (existing && existing.formId !== form._id) throw new ConvexError("That link belongs to another form.");
  if (existing && !existing.partial && !s.editAfter) {
    throw new ConvexError("This form does not allow changing an answer once it is sent.");
  }
  // Leaving the page while changing a sent response saves nothing: what
  // was sent stays sent, rather than turning back into a partial.
  if (existing && !existing.partial && args.partial) {
    return { early: { responseId: existing._id, resumeToken: existing.resumeToken ?? args.resumeToken!, pay: false } };
  }
  // A new response, complete or partial, counts against the form's limits;
  // saving more answers into one already started does not.
  if (
    !existing &&
    !(await allowForm(ctx, "response", form._id, args.deviceId, RULES.responsesPerForm, RULES.responsesPerDevice, args.ticket))
  ) {
    throw new ConvexError("This form is taking a lot of answers right now. Try again in a minute.");
  }

  if (!args.partial) {
    if (s.spam) {
      if (args.trap) throw new ConvexError("That did not send. Try again in a moment.");
      // Every finished submission carries a one-time pass: from Turnstile, or
      // from the puzzle the browser solves when Turnstile cannot run for it.
      // Finishing a partial is checked like a new one; only changing a
      // response that was already sent (and proven then) is not.
      const proven = !!args.pass && (await spendPass(ctx, args.pass, form._id));
      if (!proven && !(existing && !existing.partial)) {
        throw new ConvexError({ code: "prove", message: "That did not send. Try again in a moment." });
      }
    }

    if (s.rateLimit && args.deviceId && !existing) {
      const recent = await ctx.db
        .query("responses")
        .withIndex("by_form_device", (q) => q.eq("formId", form._id).eq("deviceId", args.deviceId))
        .take(50);
      if (recent.some((r) => !r.partial && Date.now() - r.submittedAt < RATE_MS)) {
        throw new ConvexError("One submission a minute from each device. Try again in a moment.");
      }
    }

    await admit(ctx, form, args, existing);
  }

  return { form, existing };
}

export const submit = mutation({
  args: submitArgs,
  returns: v.object({ responseId: v.id("responses"), resumeToken: v.string(), pay: v.boolean() }),
  handler: async (ctx, args) => {
    const checked = await vet(ctx, args);
    if ("early" in checked) return checked.early;
    const { form, existing } = checked;
    // Pay first: a form that takes payment keeps the answers once they are paid for (payments.start).
    if (!args.partial && (!existing || existing.partial) && (await takesPayment(ctx, form))) {
      throw new ConvexError({ code: "pay", message: "This form takes payment before it is sent." });
    }
    return store(ctx, form, args, existing, false);
  },
});

/**
 * The builder's preview sends through the real form too - the answers land in
 * the inbox marked as a preview - whatever state the form is in.
 */
export const submitPreview = mutation({
  args: {
    formId: v.id("forms"),
    device: v.optional(v.string()),
    durationMs: v.optional(v.number()),
    ending: v.optional(v.string()),
    answers: v.array(answerArg),
  },
  returns: v.object({ responseId: v.id("responses"), resumeToken: v.string(), pay: v.boolean() }),
  handler: async (ctx, args) => {
    const { form } = await accessOf(ctx, args.formId);
    return store(ctx, form, { ...args, partial: false }, null, true);
  },
});

/**
 * "Save and finish later": the person leaves an email address on a form
 * they started, and gets their own link back to it. The response must be
 * a partial they hold the token for; once every two minutes at most.
 */
export const emailResumeLink = mutation({
  args: { formId: v.id("forms"), resumeToken: v.string(), email: v.string() },
  returns: v.null(),
  handler: async (ctx, { formId, resumeToken, email }) => {
    const to = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to) || to.length > 254) {
      throw new ConvexError("That does not look like an email address.");
    }
    const r = await ctx.db
      .query("responses")
      .withIndex("by_resume", (q) => q.eq("resumeToken", resumeToken))
      .first();
    if (!r || r.formId !== formId || !r.partial) throw new ConvexError("Those answers are not saved any more.");
    if (r.resumeEmailedAt && Date.now() - r.resumeEmailedAt < 2 * 60_000) {
      throw new ConvexError("We have just sent it. Give it a minute, then check your spam folder.");
    }
    if (!(await allow(ctx, `resumeMail:${formId}`, RULES.resumeMailsPerForm))) {
      throw new ConvexError("This form is sending a lot of links right now. Try again later.");
    }
    // Kept apart from respondentEmail: confirmations go only to an answer of
    // the form's own email question, never to an address given here.
    await ctx.db.patch(r._id, { resumeEmailedAt: Date.now(), resumeEmail: to });
    await ctx.scheduler.runAfter(0, internal.publicForm.mailResumeLink, { responseId: r._id, to });
    return null;
  },
});

/**
 * Hourly: one reminder to each person who left an email on a form with
 * reminders on, stopped partway, and has not come back in the hours set.
 * Never more than one per response, and a bounded number per form per hour.
 */
export const remindPartials = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const now = Date.now();
    let sent = 0;
    const forms = await ctx.db
      .query("forms")
      .withIndex("by_remind", (q) => q.gt("remind.hours", 0))
      .take(500);
    for (const form of forms) {
      if (form.deletedAt || form.status !== "published" || !form.remind) continue;
      if (!(await hasFeature(ctx, form, "forms.reminders"))) continue;
      const due = now - form.remind.hours * 3_600_000;
      // Partials last saved in the three days before they became due; older ones are left alone.
      const rows = await ctx.db
        .query("responses")
        .withIndex("by_form_preview_submitted", (q) =>
          q.eq("formId", form._id).eq("preview", undefined).gte("submittedAt", due - 72 * 3_600_000).lte("submittedAt", due),
        )
        .take(400);
      let here = 0;
      for (const r of rows) {
        if (here >= 50) break;
        const to = r.resumeEmail ?? r.respondentEmail;
        if (!r.partial || r.remindedAt || !r.resumeToken || !to) continue;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) continue;
        await ctx.db.patch(r._id, { remindedAt: now });
        await ctx.scheduler.runAfter(0, internal.publicForm.mailResumeLink, { responseId: r._id, to, reminder: true });
        here++;
      }
      sent += here;
    }
    return sent;
  },
});

export const resumeMail = internalQuery({
  args: { responseId: v.id("responses") },
  handler: async (ctx, { responseId }) => {
    const r = await ctx.db.get(responseId);
    const form = r && (await ctx.db.get(r.formId));
    if (!r?.resumeToken || !form) return null;
    return { title: form.title, token: r.resumeToken, brand: await brandOf(ctx, form), ownerId: form.ownerId, formId: form._id };
  },
});

export const mailResumeLink = internalAction({
  args: { responseId: v.id("responses"), to: v.string(), reminder: v.optional(v.boolean()) },
  returns: v.null(),
  handler: async (ctx, { responseId, to, reminder }) => {
    const m: {
      title: string;
      token: string;
      brand: { name: string; logoUrl: string | null; color: string | null; badge: boolean };
      ownerId: Id<"users">;
      formId: Id<"forms">;
    } | null = await ctx.runQuery(internal.publicForm.resumeMail, { responseId });
    if (!m) return null;
    const site = (process.env.SITE_URL ?? "https://livoform.com").replace(/\/$/, "");
    const link = `${site}/r/${m.token}`;
    const subject = reminder ? `You started ${m.title}` : `Finish ${m.title} when you are ready`;
    const result = await sendToRespondent(ctx, m.ownerId, {
      to: [to],
      subject,
      html: renderResumeLink({ title: m.title, link, brand: m.brand, reminder }),
      text: `Everything you answered so far on ${m.title} is saved. Carry on here: ${link}\n\nAnyone with this link can see and change your answers, so keep it to yourself.`,
    });
    await ctx.runMutation(internal.notifications.record, {
      userId: m.ownerId,
      formId: m.formId,
      kind: reminder ? "reminder" : "resume link",
      to,
      subject,
      ...result,
    });
    return null;
  },
});

/**
 * A respondent's receipt, from the link in their confirmation: what they
 * sent, when, and a reference, in the form's own look. Nothing is shown that
 * they did not type or pick themselves (hidden fields stay hidden).
 */
export const receipt = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (!/^[0-9a-f-]{36}$/.test(token)) return null;
    const r = await ctx.db
      .query("responses")
      .withIndex("by_receipt", (q) => q.eq("receiptToken", token))
      .first();
    if (!r || r.partial || r.preview) return null;
    const form = await ctx.db.get(r.formId);
    if (!form || form.deletedAt) return null;
    const hidden = new Set(
      (
        await ctx.db
          .query("blocks")
          .withIndex("by_form_order", (q) => q.eq("formId", form._id))
          .collect()
      )
        .filter((b) => b.type === "hidden")
        .map((b) => b._id as string),
    );
    return {
      title: form.title,
      brand: await brandOf(ctx, form),
      logos: await themeLogos(ctx, form.theme),
      theme: publicTheme(form.theme),
      submittedAt: r.submittedAt,
      reference: r._id.slice(-8).toUpperCase(),
      answers: r.answers
        .filter((a) => !hidden.has(a.blockId))
        .map((a) => ({
          question: a.question,
          answer: a.values?.length ? a.values.join(", ") : a.fileName ? `${a.value ? `${a.value} · ` : ""}${a.fileName}` : (a.value ?? ""),
        }))
        .filter((a) => a.answer.trim()),
    };
  },
});
