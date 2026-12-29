import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { Draft, DraftField, DraftItem } from "./aiForms";
import { logActivity } from "./access";
import { recount, uniqueSlug } from "./forms";
import { hasFeature, type SpaceRef } from "./plans";
import { THEME_PRESETS } from "./themePresets";

/**
 * A checked draft (model/aiForms.ts toDraft) made into a real form: questions,
 * pages, rules and theme together, as a draft nobody can answer until it is
 * published. Livoform AI, the API and imports all build forms this way.
 */

export function presetTheme(id: string, primary?: string) {
  const p = THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS[0]!;
  return { preset: p.id, bg: p.bg, surface: p.surface, text: p.text, primary: primary ?? p.primary, radius: p.radius };
}

/** What a company's plan lets a draft keep: anything else is left out, not refused. */
export type DraftAllowed = { hidden: boolean; advanced: boolean; calc: boolean; quiz: boolean };

export async function draftAllowed(ctx: MutationCtx, space: SpaceRef): Promise<DraftAllowed> {
  return {
    // Hidden fields are on every plan.
    hidden: true,
    advanced: await hasFeature(ctx, space, "logic.advanced"),
    calc: await hasFeature(ctx, space, "logic.calc"),
    quiz: await hasFeature(ctx, space, "quiz"),
  };
}

/** Whether an item survives the plan, as a question or content. */
export function keeps(it: DraftItem, allowed: DraftAllowed) {
  return !(it.kind === "field" && it.type === "hidden" && !allowed.hidden);
}

/** A draft question as a block, carrying only what the plan includes. */
export function fieldBlock(it: DraftField, allowed: DraftAllowed, quiz: boolean) {
  return {
    kind: "field" as const,
    type: it.type,
    title: it.title,
    help: it.help,
    required: it.required,
    options: it.options,
    ...(it.rows ? { rows: it.rows } : {}),
    ...(it.min !== undefined || it.max !== undefined
      ? { validation: { ...(it.min !== undefined ? { min: it.min } : {}), ...(it.max !== undefined ? { max: it.max } : {}) } }
      : {}),
    ...(it.nps ? { nps: true, scaleMin: 0, scaleMax: 10, scaleLabels: { start: "Not likely", end: "Very likely" } } : {}),
    ...(it.key ? { key: it.key } : {}),
    ...(it.points && allowed.calc ? { scores: it.points } : {}),
    ...(quiz && it.correct?.length ? { answerKey: it.correct, marks: 1 } : {}),
  };
}

/** A draft content item as a block: a picture's caption waits for its upload as alt text. */
export function contentBlock(it: Extract<DraftItem, { kind: "content" }>) {
  return it.type === "image"
    ? { kind: "content" as const, type: it.type, title: "", alt: it.title }
    : { kind: "content" as const, type: it.type, title: it.title, help: it.help, ...(it.videoUrl ? { videoUrl: it.videoUrl } : {}) };
}

export async function insertDraftForm(
  ctx: MutationCtx,
  {
    draft,
    ownerId,
    actorId,
    activity,
    icon = "sparkles",
    brand: chosen,
  }: {
    draft: Draft;
    ownerId: Id<"users">;
    actorId: Id<"users">;
    activity: string;
    icon?: string;
    /** The company to make it in, already checked to be the owner's. Left out, their branded one. */
    brand?: SpaceRef["brand"];
  },
) {
  const now = Date.now();
  let brand = chosen;
  if (!brand) {
    // In the owner's branded company when they have one, as a new form would be.
    const companies = await ctx.db
      .query("companies")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .collect();
    brand = companies.find((c) => c.useBranding)?._id ?? "me";
  }
  // Parts the company's plan does not include are left out of the form.
  const allowed = await draftAllowed(ctx, { ownerId, brand });
  const endings = allowed.advanced ? (draft.endings ?? []) : [];
  const quiz = Boolean(draft.quiz && allowed.quiz);
  const formId = await ctx.db.insert("forms", {
    ownerId,
    brand,
    title: draft.title,
    description: draft.description || undefined,
    slug: await uniqueSlug(ctx, draft.title),
    status: "draft",
    welcome: draft.welcome,
    thanks: draft.thanks,
    theme: draft.theme ? presetTheme(draft.theme) : undefined,
    ...(endings.length ? { endings: endings.map((e) => ({ id: e.id, name: e.name, title: e.title, message: e.message })) } : {}),
    ...(allowed.calc && draft.calc?.length ? { calc: draft.calc } : {}),
    ...(quiz ? { quiz: { enabled: true, results: "instant" as const, showAnswers: true, passMark: draft.quiz?.passMark } } : {}),
    responsesCount: 0,
    completedCount: 0,
    views: 0,
    starts: 0,
    createdAt: now,
    updatedAt: now,
  });

  // Rules count questions from 1, so a question left out keeps its place as a gap.
  const fieldIds: (Id<"blocks"> | undefined)[] = [];
  let order = 0;
  for (const it of draft.items) {
    if (!keeps(it, allowed)) {
      fieldIds.push(undefined);
      continue;
    }
    const id = await ctx.db.insert(
      "blocks",
      it.kind === "pagebreak"
        ? { formId, order, kind: "pagebreak", pageName: it.pageName }
        : it.kind === "content"
          ? { formId, order, ...contentBlock(it) }
          : { formId, order, ...fieldBlock(it, allowed, quiz) },
    );
    order += 1;
    if (it.kind === "field") fieldIds.push(id);
  }
  for (const [order, r] of draft.rules.entries()) {
    const whenId = fieldIds[r.when - 1];
    const targetId = r.target ? fieldIds[r.target - 1] : undefined;
    const ending = r.action === "ending" ? endings.find((e) => e.id === r.ending) : undefined;
    if (!whenId || (r.action === "ending" ? !ending : !targetId)) continue;
    await ctx.db.insert("logicRules", {
      formId,
      name: r.name,
      enabled: true,
      join: "and",
      conditions: [{ blockId: whenId, operator: r.operator, value: r.value, ...(r.value2 !== undefined ? { value2: r.value2 } : {}) }],
      action: r.action,
      ...(targetId ? { targetId } : {}),
      ...(ending ? { endingId: ending.id } : {}),
      order,
    });
  }
  await recount(ctx, formId);
  await logActivity(ctx, formId, actorId, activity, icon);
  return formId;
}
