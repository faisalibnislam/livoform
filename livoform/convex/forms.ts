import { internal } from "./_generated/api";
import { remember } from "./model/history";
import { fromPortable, type PortableRule } from "./model/logicCopy";
import { ConvexError, v } from "convex/values";
import { action, internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { aiAllowed, requireRecentAuth, requireUser } from "./model/identity";
import { SECURITY_KEYS, cleanThanks, webUrl } from "./model/safeInput";
import { accessOf } from "./model/access";
import { approvalView, audit, needsApproval, teamTemplate } from "./model/team";
import { PLANS, planHasAi, planOfId, requireFeature } from "./model/plans";
import { currentSpace, personalSpace, resolveSpace, roleIn, spaceForms, spaceOfForm, spacePlan } from "./model/spaces";
import { validKey } from "./model/calc";
import { applyToDraft, isSnapshotted, servedForm, snapshotOf } from "./model/served";
import { describeSignals, phishingSignals, worthFlagging, worthHolding } from "./model/phishing";
import {
  completionRate,
  formFor,
  formIdentity,
  shouldAutoClose,
  themeLogos,
  storedBlock,
  uniqueSlug,
  purgeFormData,
  purgeStep,
  countBlocks,
  recount,
  ownersOf,
} from "./model/forms";
import { builtinTemplate, type BuiltinTemplate } from "./model/builtinTemplates";
import { applyTemplate } from "./model/templateSetup";
import { closedReason, nameOf, notify, tellFormTeam } from "./model/inbox";
import { livoformUrl, formUrl } from "./model/handles";
import { foldersOf } from "./model/folders";
import { hashPassword, newSalt, publicSecurity, securityOf } from "./model/security";
import { keepExisting, keepFiles, themeFiles, userFiles } from "./model/keptFiles";

const DELETED_WINDOW_DAYS = 60;

/** Version numbers only ever go up, whatever restoring has inserted. */
async function nextVersion(ctx: MutationCtx, formId: Id<"forms">) {
  // The index is (formId, number): read the largest number without loading
  // every historical copy of the form's blocks, rules and content.
  const latest = await ctx.db
    .query("versions")
    .withIndex("by_form", (q) => q.eq("formId", formId))
    .order("desc")
    .first();
  return Math.max(0, latest?.number ?? 0) + 1;
}

async function decorate(ctx: Parameters<typeof formUrl>[0], form: Doc<"forms">) {
  // Stored counts; a form not yet counted (made before they were kept) is
  // counted from its blocks until `backfillCounts` reaches it.
  const { questions, pages } =
    form.questionCount !== undefined && form.pageCount !== undefined
      ? { questions: form.questionCount, pages: form.pageCount }
      : countBlocks(
          await ctx.db
            .query("blocks")
            .withIndex("by_form_order", (q) => q.eq("formId", form._id))
            .collect(),
        );

  return {
    _id: form._id,
    title: form.title,
    slug: form.slug,
    description: form.description ?? null,
    status: form.status,
    brand: form.brand,
    url: await formUrl(ctx, form),
    questions,
    pages,
    responses: form.responsesCount,
    completed: form.completedCount,
    completionRate: completionRate(form),
    liveVersion: form.liveVersion ?? null,
    closesAt: form.closing?.closeAt ?? null,
    opensAt: form.opensAt ?? null,
    remindHours: form.remind?.hours ?? null,
    /** Livoform AI answers people's questions on the live form. */
    helper: !!form.helper,
    closesAfter: form.closing?.closeAfter ?? null,
    deletedAt: form.deletedAt ?? null,
    /** Days left before the bin empties, for the red chip on a deleted row. */
    daysLeft: form.deletedAt
      ? Math.max(
          0,
          DELETED_WINDOW_DAYS -
            Math.floor((Date.now() - form.deletedAt) / (24 * 60 * 60 * 1000)),
        )
      : null,
    createdAt: form.createdAt,
    updatedAt: form.updatedAt,
  };
}

function countsOf(all: Doc<"forms">[], shared: number) {
  return {
    all: all.filter((f) => !f.deletedAt).length,
    draft: all.filter((f) => !f.deletedAt && f.status === "draft").length,
    published: all.filter((f) => !f.deletedAt && f.status === "published").length,
    closed: all.filter((f) => !f.deletedAt && f.status === "closed").length,
    archived: all.filter((f) => !f.deletedAt && f.status === "archived").length,
    deleted: all.filter((f) => !!f.deletedAt).length,
    shared,
  };
}

export const list = query({
  args: {
    filter: v.optional(
      v.union(
        v.literal("all"),
        v.literal("draft"),
        v.literal("published"),
        v.literal("closed"),
        v.literal("archived"),
        v.literal("deleted"),
        v.literal("shared"),
      ),
    ),
    search: v.optional(v.string()),
    sort: v.optional(v.union(v.literal("updated"), v.literal("responses"), v.literal("title"), v.literal("completion"))),
    /** A folder's id, or "none" for forms in no folder. One that has gone counts as every form. */
    folder: v.optional(v.string()),
    /** How many to send, from the top. Pages opened before this existed leave it out and get them all. */
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { filter = "all", search, sort = "updated", folder: asked, limit }) => {
    const user = await requireUser(ctx);
    // The company being worked in; "shared" is forms elsewhere this person is a guest on.
    const space = await currentSpace(ctx, user);
    const all = await spaceForms(ctx, space);

    const tree = await foldersOf(ctx, space);
    const byId = new Map<string, (typeof tree)[number]>(tree.map((f) => [f._id, f]));
    // Where a form is: its folder while that exists, otherwise none.
    const at = (f: Doc<"forms">) => (f.folderId ? byId.get(f.folderId) : undefined);
    const folder = asked === "none" || (asked && byId.has(asked)) ? asked : "all";
    const inside = (f: Doc<"forms">, id: string) => at(f)?._id === id || at(f)?.parentId === id;
    const scoped = folder === "all" ? all : all.filter((f) => (folder === "none" ? !at(f) : inside(f, folder)));
    const kept = all.filter((f) => !f.deletedAt);
    const filed = new Map<string, number>();
    let unfiled = 0;
    for (const f of kept) {
      const where = at(f);
      if (!where) unfiled += 1;
      else for (const id of where.parentId ? [where._id, where.parentId] : [where._id]) filed.set(id, (filed.get(id) ?? 0) + 1);
    }
    const shape = {
      folder,
      folders: tree.map((f) => ({ _id: f._id, name: f.name, parentId: f.parentId ?? null, count: filed.get(f._id) ?? 0 })),
      unfiled,
      canOrganize: (await roleIn(ctx, space, user._id)) !== "viewer",
      /** Only a company's owner can empty its bin. */
      owns: space.ownerId === user._id,
    };
    const nameOfFolder = (f: Doc<"forms">) => {
      const where = at(f);
      if (!where) return null;
      const parent = where.parentId ? byId.get(where.parentId) : undefined;
      return { _id: where._id, name: parent ? `${parent.name} / ${where.name}` : where.name };
    };
    const order = (a: Doc<"forms">, b: Doc<"forms">) => {
      if (sort === "responses") return b.responsesCount - a.responsesCount || b.updatedAt - a.updatedAt;
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "completion") return completionRate(b) - completionRate(a) || b.updatedAt - a.updatedAt;
      return b.updatedAt - a.updatedAt;
    };
    const size = limit === undefined ? Infinity : Math.max(1, Math.floor(limit));

    // Forms other people put this person on, live ones only.
    const shares = (
      await ctx.db
        .query("collaborators")
        .withIndex("by_email", (q) => q.eq("email", (user.email ?? "").toLowerCase()))
        .collect()
    ).filter((r) => r.status === "active" && r.userId === user._id);
    const sharedForms: { form: Doc<"forms">; role: string; owner: string }[] = [];
    for (const r of shares) {
      const f = await ctx.db.get(r.formId);
      if (!f || f.deletedAt || f.ownerId === user._id) continue;
      const owner = await ctx.db.get(f.ownerId);
      sharedForms.push({ form: f, role: r.role, owner: owner?.name ?? owner?.email ?? "Someone" });
    }

    const term = search?.trim().toLowerCase();
    if (filter === "shared") {
      const picked = sharedForms
        .filter((s) =>
          term ? `${s.form.title} ${s.form.description ?? ""} ${s.owner}`.toLowerCase().includes(term) : true,
        )
        .sort((a, b) => order(a.form, b.form));
      return {
        ...shape,
        counts: countsOf(all, sharedForms.length),
        total: picked.length,
        more: picked.length > size,
        forms: await Promise.all(
          picked.slice(0, size).map(async (s) => ({
            ...(await decorate(ctx, s.form)),
            folder: null as { _id: Id<"formFolders">; name: string } | null,
            sharedAs: { role: s.role, owner: s.owner } as { role: string; owner: string } | null,
          })),
        ),
      };
    }
    // The bin is the whole company's, and a search looks in every folder.
    const rows = (filter === "deleted" || term ? all : scoped)
      .filter((f) => (filter === "deleted" ? !!f.deletedAt : !f.deletedAt))
      .filter((f) => (filter === "all" || filter === "deleted" ? true : f.status === filter))
      .filter((f) =>
        term ? `${f.title} ${f.description ?? ""}`.toLowerCase().includes(term) : true,
      )
      .sort(order);

    return {
      ...shape,
      counts: { ...countsOf(term ? all : scoped, sharedForms.length), deleted: all.length - kept.length },
      total: rows.length,
      more: rows.length > size,
      forms: await Promise.all(
        rows.slice(0, size).map(async (f) => ({
          ...(await decorate(ctx, f)),
          folder: nameOfFolder(f),
          sharedAs: null as { role: string; owner: string } | null,
        })),
      ),
    };
  },
});

/**
 * Stores the question and page counts on this person's forms made before the
 * counts were kept. The app calls it once on load; with nothing to do it only
 * reads the form rows.
 */
export const backfillCounts = mutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const forms = await ctx.db
      .query("forms")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .collect();
    let done = 0;
    for (const f of forms) {
      if (f.questionCount !== undefined && f.pageCount !== undefined) continue;
      await recount(ctx, f._id);
      done++;
    }
    return done;
  },
});

/**
 * What the app's header needs on every page: how many forms in each state and
 * the lifetime response total. Read from the form rows alone - never their
 * questions - so editing a question does not make every page recount.
 */
export const summary = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const all = await spaceForms(ctx, await currentSpace(ctx, user));
    const shared = (
      await ctx.db
        .query("collaborators")
        .withIndex("by_email", (q) => q.eq("email", (user.email ?? "").toLowerCase()))
        .collect()
    ).filter((r) => r.status === "active" && r.userId === user._id).length;
    const live = all.filter((f) => !f.deletedAt);
    return {
      counts: countsOf(all, shared),
      responses: live.reduce((n, f) => n + f.responsesCount, 0),
    };
  },
});

/** Titles to pick from - Livoform AI's menus - without reading any questions. */
export const picker = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const forms = (await spaceForms(ctx, await currentSpace(ctx, user)))
      .filter((f) => !f.deletedAt)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    const owners = await ownersOf(ctx, forms);
    return forms.map((f) => ({
      _id: f._id,
      title: f.title,
      status: f.status,
      responses: f.responsesCount,
      questions: f.questionCount ?? 0,
      owner: owners.get(f._id)!,
    }));
  },
});

/** The form's company plan: what this form can do, whoever is editing it. */
async function ownerPlanOf(ctx: Parameters<typeof decorate>[0], form: Doc<"forms">) {
  const p = await spacePlan(ctx, spaceOfForm(form));
  return { id: p.id, name: p.name, features: p.features, limits: p.limits };
}

export const get = query({
  args: { formId: v.id("forms") },
  handler: async (ctx, { formId }) => {
    const form = await formFor(ctx, formId, "read");
    const blocks = await ctx.db
      .query("blocks")
      .withIndex("by_form_order", (q) => q.eq("formId", formId))
      .collect();
    const rules = await ctx.db
      .query("logicRules")
      .withIndex("by_form", (q) => q.eq("formId", formId))
      .collect();

    return {
      ...(await decorate(ctx, form)),
      welcome: form.welcome ?? null,
      thanks: form.thanks ?? null,
      theme: form.theme ?? null,
      logos: await themeLogos(ctx, form.theme),
      identity: await formIdentity(ctx, form),
      /** Every address the form answers at: its own domain first, when it has one. */
      links: await (async () => {
        const primary = await formUrl(ctx, form);
        const fallback = await livoformUrl(ctx, form);
        return { primary, livoform: fallback === primary ? null : fallback };
      })(),
      /** The person whose account the form sits in, whoever is editing it. */
      ownerName: (await ctx.db.get(form.ownerId))?.name?.trim() || null,
      /** Whether the person looking is the owner: only they can move it between their names. */
      mine: (await requireUser(ctx))._id === form.ownerId,
      /** A Commenter sees the form, not what people sent (model/forms.ts formFor). */
      seesResponses: (await accessOf(ctx, formId)).role !== "commenter",
      /** AI agents may fill it in through /api/agent (agents.ts). */
      agents: !!form.agents,
      calc: form.calc ?? [],
      endings: form.endings ?? [],
      aiReply: form.aiReply ?? null,
      quiz: form.quiz ?? null,
      /** The owner's plan: what this form can do, whoever is editing it. */
      ownerPlan: await ownerPlanOf(ctx, form),
      /**
       * Whether AI may be used on this form: its company's plan has AI (never
       * Core) and AI is not switched off for the person looking. Not the
       * company they happen to be working in.
       */
      aiOn: planHasAi(await planOfId(ctx, spaceOfForm(form))) && (await aiAllowed(ctx, (await requireUser(ctx))._id)),
      /** Business approvals: whether this person must ask, and what is waiting. */
      approval: await approvalView(ctx, form),
      notify: form.notify ?? null,
      security: publicSecurity(form.security),
      closing: form.closing ?? null,
      blocks: blocks.sort((a, b) => a.order - b.order),
      rules: rules.sort((a, b) => a.order - b.order),
      /** Content blocks' pictures, by block id. */
      images: Object.fromEntries(
        await Promise.all(
          blocks.filter((b) => b.kind === "content" && b.imageId).map(async (b) => [b._id, await ctx.storage.getUrl(b.imageId!)] as const),
        ),
      ) as Record<string, string | null>,
    };
  },
});

export const create = mutation({
  args: {
    title: v.optional(v.string()),
    templateSlug: v.optional(v.string()),
    brand: v.optional(v.union(v.literal("me"), v.id("companies"))),
    /** Made inside this folder, if it is still there and in the same company. */
    folderId: v.optional(v.id("formFolders")),
  },
  returns: v.id("forms"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const now = Date.now();

    // A saved template is a row; the six Livoform ships with live in code, so
    // they exist on a brand-new deployment with nothing seeded.
    // The person's own saved templates, one shared on their team, or a built-in one.
    const own = args.templateSlug
      ? (
          await ctx.db
            .query("templates")
            .withIndex("by_slug", (q) => q.eq("slug", args.templateSlug!))
            .collect()
        ).find((t) => t.ownerId === user._id)
      : undefined;
    const saved = own ?? (args.templateSlug ? ((await teamTemplate(ctx, args.templateSlug, user._id)) ?? undefined) : undefined);
    const template = args.templateSlug ? (saved ?? builtinTemplate(args.templateSlug)) : null;

    const title = args.title?.trim() || template?.name || "Untitled form";

    // A new form belongs to the company being worked in (or the one named),
    // whoever of its members makes it.
    const space = args.brand
      ? (args.brand === "me" ? personalSpace(user._id) : await resolveSpace(ctx, args.brand)) ?? personalSpace(user._id)
      : await currentSpace(ctx, user);
    const role = await roleIn(ctx, space, user._id);
    if (!role) throw new ConvexError("You are not a member of that company.");
    if (role === "viewer") throw new ConvexError("Your role in this company is read-only.");

    const folder = args.folderId ? await ctx.db.get(args.folderId) : null;
    const formId = await ctx.db.insert("forms", {
      ownerId: space.ownerId,
      brand: space.brand,
      folderId: folder?.ownerId === space.ownerId && folder.brand === space.brand ? folder._id : undefined,
      createdBy: space.ownerId === user._id ? undefined : user._id,
      title,
      slug: await uniqueSlug(ctx, title),
      status: "draft",
      welcome: template?.welcome ?? {
        title: "Let's start your project",
        message: "A few questions. It should take about two minutes.",
        button: "Start",
      },
      thanks: template?.thanks ?? {
        title: "Thank you",
        message: "Your answers are in. We will be in touch.",
      },
      theme: (template && "theme" in template ? template.theme : null) ?? null,
      responsesCount: 0,
      completedCount: 0,
      views: 0,
      starts: 0,
      createdAt: now,
      updatedAt: now,
    });

    const blocks = (template?.blocks as unknown[] | undefined) ?? [];
    const ids: Id<"blocks">[] = [];
    for (const [i, block] of blocks.entries()) {
      ids.push(await ctx.db.insert("blocks", { ...storedBlock(block), formId, order: i }));
    }

    // A saved template's logic travels by position, and is re-pointed at the
    // new questions. A built-in one sets up its logic, scoring, payment and AI.
    if (template && !saved) {
      await applyTemplate(ctx, formId, template as BuiltinTemplate, ids, space);
    } else {
      const rules = ((template && "rules" in template ? template.rules : undefined) ?? []) as PortableRule[];
      for (const [i, r] of rules.entries()) {
        await ctx.db.insert("logicRules", fromPortable(r, ids, formId, i));
      }
    }

    await recount(ctx, formId);

    await ctx.db.insert("activity", {
      formId,
      userId: user._id,
      what: template ? `created the form from the ${template.name} template` : "created the form",
      at: now,
    });

    return formId;
  },
});

export const update = mutation({
  args: {
    formId: v.id("forms"),
    patch: v.object({
      title: v.optional(v.string()),
      description: v.optional(v.string()),
      brand: v.optional(v.union(v.literal("me"), v.id("companies"))),
      welcome: v.optional(v.any()),
      thanks: v.optional(v.any()),
      theme: v.optional(v.any()),
      notify: v.optional(v.any()),
      closing: v.optional(v.any()),
    }),
  },
  returns: v.null(),
  handler: async (ctx, { formId, patch }) => {
    const form = await formFor(ctx, formId);
    if (patch.brand !== undefined && patch.brand !== form.brand) {
      // Only the owner moves a form, and only between their own names: a
      // company's name, logo, link, plan and members are its owner's.
      const me = await requireUser(ctx);
      if (form.ownerId !== me._id) throw new ConvexError("Only the form’s owner can move it.");
      if (patch.brand !== "me") {
        const company = await ctx.db.get(patch.brand);
        if (company?.ownerId !== form.ownerId) throw new ConvexError("You can only publish under your own companies.");
      }
    }
    // Checked against the company the form ends up in.
    if (patch.theme) await themeAllowed(ctx, { ...form, brand: patch.brand ?? form.brand }, patch.theme, form.theme);
    if (patch.thanks) patch = { ...patch, thanks: cleanThanks(patch.thanks) };
    // Folders belong to a company, so a form that changes company leaves its folder.
    const left = patch.brand !== undefined && patch.brand !== form.brand ? { folderId: undefined } : {};
    await ctx.db.patch(formId, { ...patch, ...left, updatedAt: Date.now() });
    return null;
  },
});

/**
 * A brand font file and custom CSS are paid features, on the form's company
 * plan (not the owner's best plan across companies). Only a change to them is
 * checked, so a form that kept them after a downgrade can still have its
 * colours changed.
 */
async function themeAllowed(ctx: MutationCtx, form: Doc<"forms">, next: unknown, prev: unknown) {
  const ownerId = form.ownerId;
  // Files already in the theme stay; only ones added now must be the owner's own.
  const before = new Set(themeFiles(prev));
  const files = themeFiles(next);
  await keepExisting(ctx, files.filter((id) => before.has(id)), "theme", userFiles(ownerId));
  await keepFiles(ctx, files.filter((id) => !before.has(id)), "theme", userFiles(ownerId));
  const n = (next ?? {}) as { customFont?: { storageId?: string } | null; css?: string };
  const p = (prev ?? {}) as { customFont?: { storageId?: string } | null; css?: string };
  if ("customFont" in n && n.customFont && n.customFont.storageId !== p.customFont?.storageId) {
    await requireFeature(ctx, spaceOfForm(form), "design.fonts");
  }
  if ("css" in n && n.css?.trim() && n.css !== p.css) await requireFeature(ctx, spaceOfForm(form), "design.css");
}

/**
 * Merge keys into one of a form's settings objects - theme, notify, welcome,
 * thanks - on the server, so two quick changes to different keys never
 * overwrite each other the way two whole-object writes would.
 */
export const patchSettings = mutation({
  args: {
    formId: v.id("forms"),
    key: v.union(
      v.literal("theme"),
      v.literal("notify"),
      v.literal("welcome"),
      v.literal("thanks"),
      v.literal("security"),
    ),
    patch: v.any(),
  },
  returns: v.null(),
  handler: async (ctx, { formId, key, patch }) => {
    const form = await formFor(ctx, formId);
    if (key === "security") {
      // Only the known switches, as true or false. The password goes through
      // setPassword, which hashes it.
      const p = patch as Record<string, unknown>;
      patch = Object.fromEntries(SECURITY_KEYS.filter((k) => typeof p[k] === "boolean").map((k) => [k, p[k]]));
    }
    if (key === "thanks") patch = cleanThanks(patch);
    if (key === "theme") await themeAllowed(ctx, form, patch, form.theme);
    const current = ((form as Record<string, unknown>)[key] ?? {}) as Record<string, unknown>;
    await ctx.db.patch(formId, {
      [key]: { ...current, ...(patch as Record<string, unknown>) },
      updatedAt: Date.now(),
    });
    return null;
  },
});

/** Pro: the form's other endings. Rules that point at a removed one simply stop. */
export const setEndings = mutation({
  args: {
    formId: v.id("forms"),
    endings: v.array(
      v.object({
        id: v.string(),
        name: v.string(),
        title: v.string(),
        message: v.string(),
        buttonLabel: v.optional(v.string()),
        buttonUrl: v.optional(v.string()),
        redirect: v.optional(v.string()),
      }),
    ),
  },
  returns: v.null(),
  handler: async (ctx, { formId, endings }) => {
    const form = await formFor(ctx, formId);
    if (endings.length) await requireFeature(ctx, form, "logic.advanced");
    if (endings.some((e) => e.redirect?.trim())) await requireFeature(ctx, form, "forms.redirect");
    await ctx.db.patch(formId, {
      endings: endings.slice(0, 12).map((e) => ({
        id: e.id.slice(0, 40),
        name: e.name.trim().slice(0, 60) || "Ending",
        title: e.title.slice(0, 200),
        message: e.message.slice(0, 2000),
        buttonLabel: e.buttonLabel?.trim() || undefined,
        buttonUrl: webUrl(e.buttonUrl),
        redirect: webUrl(e.redirect),
      })),
      updatedAt: Date.now(),
    });
    return null;
  },
});

/** Pro: the form's calculations, in order. Each name must be new on the form. */
export const setCalc = mutation({
  args: { formId: v.id("forms"), calc: v.array(v.object({ name: v.string(), formula: v.string() })) },
  returns: v.null(),
  handler: async (ctx, { formId, calc }) => {
    const form = await formFor(ctx, formId);
    if (calc.length) await requireFeature(ctx, form, "logic.calc");
    const keys = new Set(
      (
        await ctx.db
          .query("blocks")
          .withIndex("by_form_order", (q) => q.eq("formId", formId))
          .collect()
      )
        .map((b) => b.key)
        .filter(Boolean),
    );
    const seen = new Set<string>();
    const clean = calc.slice(0, 20).map((c) => {
      const name = c.name.trim().toLowerCase();
      if (!validKey(name)) {
        throw new ConvexError("A name is lowercase letters, numbers and underscores, starting with a letter, like total.");
      }
      if (keys.has(name)) throw new ConvexError(`“${name}” is already a question's key.`);
      if (seen.has(name)) throw new ConvexError(`Two calculations are called “${name}”.`);
      seen.add(name);
      return { name, formula: c.formula.slice(0, 500) };
    });
    await ctx.db.patch(formId, { calc: clean, updatedAt: Date.now() });
    return null;
  },
});

/** Set, change or clear the password a form asks for. Only its hash is kept. */
/** Pro: Livoform AI on the live form, for people answering it. Off unless switched on. */
export const setHelper = mutation({
  args: { formId: v.id("forms"), on: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { formId, on }) => {
    const form = await formFor(ctx, formId);
    if (on) await requireFeature(ctx, form, "forms.helper");
    await ctx.db.patch(formId, { helper: on || undefined, updatedAt: Date.now() });
    return null;
  },
});

/** Sets or clears a form's password. An action: the slow hash runs here, then storePassword saves it. */
export const setPassword = action({
  args: { formId: v.id("forms"), password: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, { formId, password }) => {
    const clean = password?.trim();
    if (clean !== undefined && clean.length < 4) {
      throw new Error("Use at least four characters, so it is not guessed on the first try.");
    }
    if (!clean) {
      await ctx.runMutation(internal.forms.storePassword, { formId });
      return null;
    }
    const salt = newSalt();
    await ctx.runMutation(internal.forms.storePassword, { formId, salt, hash: await hashPassword(clean, salt) });
    return null;
  },
});

export const storePassword = internalMutation({
  args: { formId: v.id("forms"), salt: v.optional(v.string()), hash: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, { formId, salt, hash }) => {
    const form = await formFor(ctx, formId);
    const current = securityOf(form.security);
    await ctx.db.patch(formId, {
      security:
        salt && hash
          ? { ...current, password: true, passwordSalt: salt, passwordHash: hash }
          : { ...current, password: false, passwordHash: undefined, passwordSalt: undefined },
      updatedAt: Date.now(),
    });
    return null;
  },
});

/**
 * Publishing snapshots the questions. Closing is a separate thing: it stops new
 * answers but keeps the form live. Unpublishing takes it back to draft and
 * keeps every response.
 */
export const publish = mutation({
  args: { formId: v.id("forms") },
  returns: v.null(),
  handler: async (ctx, { formId }) => {
    const form = await formFor(ctx, formId);
    const user = await requireUser(ctx);
    if (await needsApproval(ctx, form, user._id)) {
      throw new ConvexError({
        code: "approval",
        message: "Forms on this team are approved by an admin before they go live. Ask for approval instead.",
      });
    }
    await publishNow(ctx, form, user);
    return null;
  },
});

/** Publishes: a new version, live at once. Approvals call this too. */
export async function publishNow(ctx: MutationCtx, form: Doc<"forms">, user: Doc<"users">) {
  const formId = form._id;
  {
    const now = Date.now();

    // The whole form as it stands is what goes live (model/served.ts).
    const snap = await snapshotOf(ctx, form);
    const number = await nextVersion(ctx, formId);
    await ctx.db.insert("versions", {
      formId,
      number,
      label: number === 1 ? "First published" : "Published changes",
      ...snap,
      publishedAt: now,
      publishedBy: user.name ?? user.email ?? "You",
    });

    await ctx.db.patch(formId, {
      status: "published",
      liveVersion: number,
      updatedAt: now,
    });
    await ctx.db.insert("activity", {
      formId,
      userId: user._id,
      what: number === 1 ? "published the form" : `published version ${number}`,
      at: now,
    });
    await tellFormTeam(ctx, form, {
      kind: "published",
      title: `${nameOf(user)} published ${form.title}`,
      body: number === 1 ? "It is live and taking answers." : `Version ${number} is live.`,
      href: `/app/forms/${formId}`,
      action: "Open the form",
      icon: "globe",
      actorId: user._id,
    });
    await ctx.db.patch(formId, { approval: undefined, opensAt: undefined, openingBy: undefined });
    await audit(ctx, form.ownerId, user, number === 1 ? "Published a form" : `Published version ${number}`, form.title);
    await checkForPhishing(ctx, formId);
  }
}

/** A new account on the free plan: where phishing forms come from. */
const NEW_ACCOUNT_MS = 14 * 24 * 60 * 60_000;

/**
 * Looks at a form as it goes live for signs of phishing (model/phishing.ts).
 * Worth a look: it goes in the console's moderation queue. From a new free
 * account and asking for credentials under a brand name or scare wording: it
 * also closes until staff look, the same as a lock, and the owner is told.
 * Dismissing the report reopens it. A form staff already cleared is left alone.
 */
async function checkForPhishing(ctx: MutationCtx, formId: Id<"forms">) {
  const form = await ctx.db.get(formId);
  if (!form) return;
  const { form: served, blocks } = await servedForm(ctx, form);
  const signs = phishingSignals(served, blocks);
  if (!worthFlagging(signs)) return;
  const before = await ctx.db
    .query("moderation")
    .filter((q) => q.eq(q.field("formId"), formId))
    .collect();
  if (before.some((r) => r.state !== "dismissed" || r.reason.startsWith("Checked at publish"))) return;

  const owner = await ctx.db.get(form.ownerId);
  const fresh = !!owner && Date.now() - owner._creationTime < NEW_ACCOUNT_MS && (await planOfId(ctx, form)) === "free";
  const hold = fresh && worthHolding(signs);
  const now = Date.now();
  const reportId = await ctx.db.insert("moderation", {
    formId,
    formTitle: form.title.slice(0, 200),
    ownerName: owner?.name ?? owner?.email ?? "Unknown",
    reason: `Checked at publish${hold ? ", held" : ""}: ${describeSignals(signs)}`,
    state: hold ? "locked" : "open",
    reportedAt: now,
    ...(hold ? { statusBeforeLock: "published" } : {}),
  });
  await ctx.scheduler.runAfter(0, internal.moderationMail.tellStaff, { reportId });
  if (!hold) return;
  await ctx.db.patch(formId, {
    status: "closed",
    closing: { ...(form.closing ?? {}), message: "This form is waiting for a quick check by Livoform before it collects answers.", closedBy: "Livoform", closedAt: now },
  });
  await notify(ctx, form.ownerId, {
    kind: "locked",
    title: `Livoform is checking ${form.title} before it goes live`,
    body: "It asks for things like passwords or card details, so a person at Livoform looks first, usually within a day. You'll hear when it opens.",
    href: `/app/forms/${formId}`,
    action: "Open the form",
    icon: "shield-alert",
    formId,
  });
}

export const unpublish = mutation({
  args: { formId: v.id("forms") },
  returns: v.null(),
  handler: async (ctx, { formId }) => {
    const form = await formFor(ctx, formId);
    const user = await requireUser(ctx);
    await ctx.db.patch(formId, { status: "draft", updatedAt: Date.now() });
    await tellFormTeam(ctx, form, {
      kind: "unpublished",
      title: `${nameOf(user)} unpublished ${form.title}`,
      body: "It is a draft again. Its responses are kept.",
      href: `/app/forms/${formId}`,
      action: "Open the form",
      icon: "eye-off",
      actorId: user._id,
    });
    await ctx.db.insert("activity", {
      formId,
      userId: user._id,
      what: "unpublished the form (responses kept)",
      at: Date.now(),
    });
    return null;
  },
});

export const setClosing = mutation({
  args: {
    formId: v.id("forms"),
    closeNow: v.optional(v.boolean()),
    reopen: v.optional(v.boolean()),
    closing: v.optional(
      v.object({
        message: v.optional(v.string()),
        /** null switches the rule off. */
        closeAt: v.optional(v.union(v.number(), v.null())),
        closeAfter: v.optional(v.union(v.number(), v.null())),
        timezone: v.optional(v.string()),
      }),
    ),
  },
  returns: v.null(),
  handler: async (ctx, { formId, closeNow, reopen, closing }) => {
    const form = await formFor(ctx, formId);
    const user = await requireUser(ctx);
    const now = Date.now();

    const merged: Record<string, unknown> = { ...(form.closing ?? {}), ...(closing ?? {}) };
    for (const k of Object.keys(merged)) if (merged[k] === null) delete merged[k];
    const next = merged as NonNullable<Doc<"forms">["closing"]>;

    if (closeNow || reopen) {
      await setOpen(ctx, form, user, !!reopen, next);
      return null;
    }

    await ctx.db.patch(formId, { closing: next, updatedAt: now });
    return null;
  },
});


/**
 * Closes a form now, or reopens it, keeping its closing rules (one already
 * past is switched off on reopening). The Share panel and the API both use it.
 */
export async function setOpen(
  ctx: MutationCtx,
  form: Doc<"forms">,
  user: Doc<"users">,
  open: boolean,
  next: NonNullable<Doc<"forms">["closing"]> = form.closing ?? {},
) {
  const formId = form._id;
  const now = Date.now();
  if (!open) {
    await ctx.db.patch(formId, {
      status: "closed",
      closing: { ...next, closedBy: "you", closedAt: now },
      updatedAt: now,
    });
    await ctx.db.insert("activity", {
      formId,
      userId: user._id,
      what: "closed the form",
      at: now,
    });
    await tellFormTeam(ctx, form, {
      kind: "closed",
      title: `${nameOf(user)} closed ${form.title}`,
      body: "It has stopped taking answers. Everything collected is kept.",
      href: `/app/forms/${formId}`,
      action: "Open the form",
      icon: "lock",
      actorId: user._id,
    });
    return;
  }

  // A rule that has already elapsed is switched off, or the form would
  // close again the moment it reopened.
  const elapsed = next.closeAt !== undefined && next.closeAt <= now;
  const full = next.closeAfter !== undefined && form.responsesCount >= next.closeAfter;
  await ctx.db.patch(formId, {
    status: "published",
    closing: {
      ...next,
      closeAt: elapsed ? undefined : next.closeAt,
      closeAfter: full ? undefined : next.closeAfter,
      closedBy: undefined,
      closedAt: undefined,
    },
    updatedAt: now,
  });
  await ctx.db.insert("activity", {
    formId,
    userId: user._id,
    what: "reopened the form",
    at: now,
  });
  await tellFormTeam(ctx, form, {
    kind: "published",
    title: `${nameOf(user)} reopened ${form.title}`,
    body: "It is taking answers again at the same link.",
    href: `/app/forms/${formId}`,
    action: "Open the form",
    icon: "lock-open",
    actorId: user._id,
  });
}

/** The hours a reminder can wait, from the last answer saved. */
export const REMIND_HOURS = [3, 6, 12, 24, 48, 72];

/** Pro: one reminder to people who left an email and stopped partway, or none (null). */
export const setReminder = mutation({
  args: { formId: v.id("forms"), hours: v.union(v.number(), v.null()) },
  returns: v.null(),
  handler: async (ctx, { formId, hours }) => {
    const form = await formFor(ctx, formId);
    if (hours === null) {
      await ctx.db.patch(formId, { remind: undefined });
      return null;
    }
    await requireFeature(ctx, form, "forms.reminders");
    if (!REMIND_HOURS.includes(hours)) throw new ConvexError("Pick one of the waits offered.");
    await ctx.db.patch(formId, { remind: { hours } });
    return null;
  },
});

/**
 * Opens a draft or closed form on its own at a set time, or stops that (null).
 * It opens as the person who set it, so a team that approves before
 * publishing still does: someone who needs approval cannot schedule.
 */
export const setOpening = mutation({
  args: { formId: v.id("forms"), opensAt: v.union(v.number(), v.null()) },
  returns: v.null(),
  handler: async (ctx, { formId, opensAt }) => {
    const form = await formFor(ctx, formId);
    const user = await requireUser(ctx);
    if (opensAt === null) {
      await ctx.db.patch(formId, { opensAt: undefined, openingBy: undefined });
      return null;
    }
    if (form.status !== "draft" && form.status !== "closed") throw new ConvexError("Only a draft or a closed form can open later.");
    if (opensAt < Date.now() + 60_000) throw new ConvexError("Pick a time at least a minute from now.");
    if (await needsApproval(ctx, form, user._id)) {
      throw new ConvexError({ code: "approval", message: "Forms on this team are approved before they go live, so an admin schedules the opening." });
    }
    await ctx.db.patch(formId, { opensAt, openingBy: user._id });
    await ctx.db.insert("activity", { formId, userId: user._id, what: "scheduled the form to open", at: Date.now() });
    return null;
  },
});

/** Put a form away, or bring it back as a draft. Everything in it is kept. */
export const archive = mutation({
  args: { formId: v.id("forms"), archived: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { formId, archived }) => {
    await formFor(ctx, formId);
    const user = await requireUser(ctx);
    await ctx.db.patch(formId, { status: archived ? "archived" : "draft", updatedAt: Date.now() });
    await ctx.db.insert("activity", {
      formId,
      userId: user._id,
      what: archived ? "archived the form" : "restored the form from the archive",
      icon: "archive",
      at: Date.now(),
    });
    return null;
  },
});

/** Deleting moves a form to the bin, where it sits for 60 days. */
export const softDelete = mutation({
  args: { formId: v.id("forms") },
  returns: v.null(),
  handler: async (ctx, { formId }) => {
    const form = await formFor(ctx, formId);
    const me = await requireUser(ctx);
    if (form.ownerId !== me._id) throw new Error("Only the owner can delete or restore a form.");
    await ctx.db.patch(formId, { deletedAt: Date.now(), updatedAt: Date.now() });
    return null;
  },
});

export const restore = mutation({
  args: { formId: v.id("forms") },
  returns: v.null(),
  handler: async (ctx, { formId }) => {
    const form = await formFor(ctx, formId);
    const me = await requireUser(ctx);
    if (form.ownerId !== me._id) throw new Error("Only the owner can delete or restore a form.");
    await ctx.db.patch(formId, { deletedAt: undefined, updatedAt: Date.now() });
    return null;
  },
});

export const purge = mutation({
  args: { formId: v.optional(v.id("forms")), all: v.optional(v.boolean()) },
  returns: v.null(),
  handler: async (ctx, { formId, all }) => {
    const user = await requireUser(ctx);
    // Deleting forever can't be undone, so a stolen session alone can't do it.
    await requireRecentAuth(ctx, user);

    // "All" is the bin on screen: this company's, never every company the person owns.
    const targets = all
      ? (await spaceForms(ctx, await currentSpace(ctx, user))).filter((f) => f.deletedAt)
      : formId
        ? [await formFor(ctx, formId)]
        : [];

    for (const form of targets) {
      // Only the owner empties the bin, and only what is already in it.
      if (form.ownerId !== user._id) throw new ConvexError("Only the owner can delete a form forever.");
      if (!form.deletedAt) throw new Error("Move the form to Deleted first.");
    }

    for (const form of targets) await purgeFormData(ctx, form);
    return null;
  },
});

/**
 * A copy of a form, as a draft: its questions and pages, logic (pointing at
 * the copies), calculations, endings, design, quiz, payment, AI reply,
 * security and notification settings. Not copied: responses, closing rules,
 * versions or who it is shared with. A member of the form's company gets the
 * copy in that company; a guest on the form gets it in their own name.
 */
export const duplicate = mutation({
  args: { formId: v.id("forms") },
  returns: v.id("forms"),
  handler: async (ctx, { formId }) => {
    const form = await formFor(ctx, formId, "read");
    const user = await requireUser(ctx);
    const now = Date.now();
    const title = `${form.title} copy`;
    const inCompany = !!(await roleIn(ctx, spaceOfForm(form), user._id));

    const copyId = await ctx.db.insert("forms", {
      ownerId: inCompany ? form.ownerId : user._id,
      brand: inCompany ? form.brand : "me",
      folderId: inCompany ? form.folderId : undefined,
      createdBy: user._id,
      title,
      slug: await uniqueSlug(ctx, title),
      description: form.description,
      status: "draft",
      welcome: form.welcome,
      thanks: form.thanks,
      endings: form.endings,
      theme: form.theme,
      calc: form.calc,
      quiz: form.quiz,
      payment: form.payment,
      aiReply: form.aiReply,
      security: form.security,
      notify: form.notify,
      responsesCount: 0,
      completedCount: 0,
      views: 0,
      starts: 0,
      createdAt: now,
      updatedAt: now,
    });

    const blocks = (
      await ctx.db
        .query("blocks")
        .withIndex("by_form_order", (q) => q.eq("formId", formId))
        .collect()
    ).sort((a, b) => a.order - b.order);
    const moved = new Map<string, string>();
    for (const block of blocks) {
      const { _id, _creationTime, formId: _f, ...rest } = block;
      moved.set(_id, await ctx.db.insert("blocks", { ...rest, formId: copyId }));
    }
    // Every reference to a question now points at its copy.
    const remap = <T>(value: T): T => {
      let text = JSON.stringify(value);
      for (const [from, to] of moved) text = text.split(from).join(to);
      return JSON.parse(text) as T;
    };
    for (const id of moved.values()) {
      const b = await ctx.db.get(id as Id<"blocks">);
      if (b?.extract) await ctx.db.patch(b._id, { extract: remap(b.extract) });
    }
    const rules = await ctx.db
      .query("logicRules")
      .withIndex("by_form", (q) => q.eq("formId", formId))
      .collect();
    for (const r of rules) {
      const { _id, _creationTime, formId: _f, ...rest } = remap(r);
      await ctx.db.insert("logicRules", { ...rest, formId: copyId });
    }
    await recount(ctx, copyId);
    return copyId;
  },
});

/** Version history, newest first. */
export const versions = query({
  args: { formId: v.id("forms") },
  handler: async (ctx, { formId }) => {
    const form = await formFor(ctx, formId, "read");
    const rows = await ctx.db
      .query("versions")
      .withIndex("by_form", (q) => q.eq("formId", formId))
      .collect();
    // How far back the owner's plan reaches; older versions are kept, not shown.
    const days = PLANS[await planOfId(ctx, form)].historyDays;
    const since = days === null ? 0 : Date.now() - days * 24 * 60 * 60 * 1000;
    return rows
      .filter((r) => r.publishedAt >= since || r.number === form.liveVersion)
      .sort((a, b) => b.number - a.number)
      .map((r) => ({
        _id: r._id,
        number: r.number,
        label: r.label,
        publishedAt: r.publishedAt,
        publishedBy: r.publishedBy ?? null,
        questions: (r.blocks as { kind: string }[]).filter((b) => b.kind === "field").length,
        live: r.number === form.liveVersion,
      }));
  },
});

/**
 * Restoring puts a version back into the draft - questions, rules and
 * content - after snapshotting the current draft, so it can be undone. It
 * does not publish: respondents keep the live version until the owner
 * publishes again.
 */
export const restoreVersion = mutation({
  args: { versionId: v.id("versions") },
  returns: v.null(),
  handler: async (ctx, { versionId }) => {
    const version = await ctx.db.get(versionId);
    if (!version) throw new Error("That version no longer exists.");
    const form = await formFor(ctx, version.formId);
    const now = Date.now();
    const days = PLANS[await planOfId(ctx, form)].historyDays;
    if (days !== null && version.publishedAt < now - days * 24 * 60 * 60 * 1000) {
      throw new Error(`That version is older than your plan's ${days} days of history.`);
    }

    const user = await requireUser(ctx);
    await ctx.db.insert("versions", {
      formId: form._id,
      number: await nextVersion(ctx, form._id),
      label: `Before restoring version ${version.number}`,
      ...(await snapshotOf(ctx, form)),
      publishedAt: now,
      publishedBy: user.name ?? user.email ?? "You",
    });
    await remember(ctx, form._id, `Restore version ${version.number}`, { userId: user._id });
    await applyToDraft(ctx, form, { blocks: version.blocks, rules: version.rules ?? null, content: version.content });
    await ctx.db.patch(form._id, { updatedAt: now });
    return null;
  },
});

/**
 * Freezes what each published form shows right now as a full snapshot, for
 * forms published before snapshots existed. Respondents see no change; from
 * then on the builder's edits wait for Publish. Runs from a cron until no
 * form is left, a few at a time.
 */
export const snapshotLiveForms = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    let done = 0;
    for (const status of ["published", "closed"] as const) {
      const forms = await ctx.db
        .query("forms")
        .withIndex("by_status", (q) => q.eq("status", status))
        .collect();
      for (const form of forms) {
        if (done >= 25) return done;
        if (form.deletedAt || (await isSnapshotted(ctx, form))) continue;
        const number = await nextVersion(ctx, form._id);
        await ctx.db.insert("versions", {
          formId: form._id,
          number,
          label: "Live when publishing began to freeze versions",
          ...(await snapshotOf(ctx, form)),
          publishedAt: Date.now(),
          publishedBy: "Livoform",
        });
        await ctx.db.patch(form._id, { liveVersion: number });
        done++;
      }
    }
    return done;
  },
});

/**
 * How many changes the draft has that respondents do not see yet - drives
 * the amber note. A question counts once whether it was added, edited or
 * removed; changed logic counts once, and so does changed content (the
 * welcome, thank-you screen, endings, design and the like).
 */
export const unpublishedChanges = query({
  args: { formId: v.id("forms") },
  returns: v.number(),
  handler: async (ctx, { formId }) => draftChanges(ctx, await formFor(ctx, formId, "read")),
});

/** How many changes the draft has that are not live yet: 0 when it matches, or was never published. */
export async function draftChanges(ctx: QueryCtx, form: Doc<"forms">) {
  const formId = form._id;
  if (!form.liveVersion) return 0;
  const live = await ctx.db
    .query("versions")
    .withIndex("by_form", (q) => q.eq("formId", formId).eq("number", form.liveVersion!))
    .unique();
  if (!live) return 0;
  const draft = await snapshotOf(ctx, form);

  const strip = <T extends object>(row: T) => {
    const { _creationTime, formId: _f, order: _o, ...rest } = row as T & { _creationTime?: number; formId?: string; order?: number };
    void _creationTime;
    void _f;
    void _o;
    return canonical(rest);
  };
  const before = (live.blocks as Doc<"blocks">[]).slice().sort((a, b) => a.order - b.order);
  const after = draft.blocks;
  const pool = before.map(strip);
  let changed = 0;
  for (const s of after.map(strip)) {
    const i = pool.indexOf(s);
    if (i >= 0) pool.splice(i, 1);
    else changed++;
  }
  // What is left in the pool was removed or replaced; a replacement is
  // already counted above.
  let total = Math.max(changed, pool.length);
  // The same questions in a new order is a change too.
  if (!total && before.map((b) => b._id).join() !== after.map((b) => b._id).join()) total = 1;
  if (live.rules && JSON.stringify((live.rules as Doc<"logicRules">[]).map(strip)) !== JSON.stringify(draft.rules.map(strip))) total++;
  if (live.content && canonical(live.content) !== canonical(draft.content)) total++;
  if (live.translations && canonical(live.translations) !== canonical(draft.translations)) total++;
  return total;
}

/** JSON with every object's keys in order, at any depth: stored rows do not keep the order they were written in. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  );
}

/** Auto-closing runs where the owner reads their forms, not on a timer. */
export const sweepClosing = mutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const now = Date.now();
    const forms = await ctx.db
      .query("forms")
      .withIndex("by_owner_status", (q) => q.eq("ownerId", user._id).eq("status", "published"))
      .collect();

    let closed = 0;
    for (const form of forms) {
      if (!shouldAutoClose(form, now)) continue;
      await ctx.db.patch(form._id, {
        status: "closed",
        closing: { ...(form.closing ?? {}), closedBy: "automatically", closedAt: now },
        updatedAt: now,
      });
      await ctx.db.insert("activity", {
        formId: form._id,
        userId: user._id,
        what: "set a closing rule that has now closed the form",
        at: now,
      });
      await tellFormTeam(ctx, form, {
        kind: "closed",
        title: `${form.title} closed itself`,
        body: closedReason(form, now),
        href: `/app/forms/${form._id}`,
        action: "Open the form",
        icon: "lock",
      });
      closed++;
    }
    return closed;
  },
});

/** Every few minutes: closing rules whose date or count has arrived take effect. */
export const sweepAllClosing = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const now = Date.now();
    // Only forms whose closing time has come: read by that time, not every
    // published form. A response limit closes a form as the last one arrives.
    const due = await ctx.db
      .query("forms")
      .withIndex("by_close_at", (q) => q.gt("closing.closeAt", 0).lte("closing.closeAt", now))
      .take(200);
    let closed = 0;
    for (const form of due) {
      if (form.status !== "published" || !shouldAutoClose(form, now)) continue;
      await ctx.db.patch(form._id, {
        status: "closed",
        closing: { ...(form.closing ?? {}), closedBy: "automatically", closedAt: now },
        updatedAt: now,
      });
      await ctx.db.insert("activity", {
        formId: form._id,
        userId: form.ownerId,
        what: "set a closing rule that has now closed the form",
        at: now,
      });
      await tellFormTeam(ctx, form, {
        kind: "closed",
        title: `${form.title} closed itself`,
        body: closedReason(form, now),
        href: `/app/forms/${form._id}`,
        action: "Open the form",
        icon: "lock",
      });
      closed++;
    }

    // Forms whose opening time has come.
    const opening = await ctx.db
      .query("forms")
      .withIndex("by_opens_at", (q) => q.gt("opensAt", 0).lte("opensAt", now))
      .take(50);
    for (const form of opening) {
      const by = form.openingBy ? await ctx.db.get(form.openingBy) : null;
      await ctx.db.patch(form._id, { opensAt: undefined, openingBy: undefined });
      if (form.deletedAt || form.status === "archived" || form.status === "published") continue;
      const who = by ?? (await ctx.db.get(form.ownerId));
      if (!who || (await needsApproval(ctx, form, who._id))) {
        await tellFormTeam(ctx, form, {
          kind: "unpublished",
          title: `${form.title} did not open`,
          body: "It was set to open now, but it needs an admin's approval first.",
          href: `/app/forms/${form._id}`,
          action: "Open the form",
          icon: "clock",
        });
        continue;
      }
      if (form.status === "draft") await publishNow(ctx, form, who);
      else await setOpen(ctx, form, who, true);
    }
    return closed;
  },
});

const BIN_DAYS = 60;

/** What an erased form owned, a step at a time until nothing is left. */
export const purgeRest = internalMutation({
  args: { formId: v.id("forms"), ownerId: v.optional(v.id("users")) },
  returns: v.null(),
  handler: async (ctx, { formId, ownerId }) => {
    if (!(await purgeStep(ctx, formId, ownerId))) await ctx.scheduler.runAfter(0, internal.forms.purgeRest, { formId, ownerId });
    return null;
  },
});

/** Daily: forms in Deleted for 60 days are erased, a few at a time. */
export const purgeExpired = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const cutoff = Date.now() - BIN_DAYS * 24 * 60 * 60 * 1000;
    const old = await ctx.db
      .query("forms")
      .withIndex("by_deleted", (q) => q.gt("deletedAt", 0).lt("deletedAt", cutoff))
      .take(10);
    for (const form of old) await purgeFormData(ctx, form);
    return old.length;
  },
});
