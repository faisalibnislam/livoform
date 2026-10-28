import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { BuiltinTemplate, TemplateBlock, TemplateRule, TemplateWhen } from "./builtinTemplates";
import { fromPortable, type PortableRule } from "./logicCopy";
import { hasFeature, type Feature, type SpaceRef } from "./plans";

/**
 * A built-in template's logic, scoring, payment and AI, set up on the form
 * made from it.
 *
 * Templates name questions by key or title rather than by id, so the rules
 * read like the form; they are turned into portable rules (by position) and
 * re-pointed at the new questions as a saved template's are.
 *
 * Nothing is refused for want of a plan. What the owner's plan does not
 * include arrives filled in but switched off - a quiz not marked, a payment
 * not taken, AI replies written but off - so it costs nothing and calls no AI,
 * and is one switch away after an upgrade. The live form checks the plan
 * again in any case.
 */

/** The block a template names: a question by key, then by title; a page by its name. */
export function blockIndex(blocks: TemplateBlock[], name: string, { page = false } = {}): number {
  const byKey = blocks.findIndex((b) => b.kind === "field" && b.key === name);
  if (byKey >= 0) return byKey;
  const byTitle = blocks.findIndex((b) => b.kind === "field" && b.title === name);
  if (byTitle >= 0) return byTitle;
  if (page) {
    const byPage = blocks.findIndex((b) => b.kind === "pagebreak" && b.pageName === name);
    if (byPage >= 0) return byPage;
  }
  return -1;
}

function at(blocks: TemplateBlock[], name: string, slug: string, opts?: { page?: boolean }) {
  const i = blockIndex(blocks, name, opts);
  if (i < 0) throw new Error(`Template ${slug}: no question or page called “${name}”.`);
  return i;
}

function condition(w: TemplateWhen, blocks: TemplateBlock[], slug: string) {
  if ("calc" in w) return { source: "calc" as const, ref: w.calc, index: null, operator: w.op, value: w.value, ...(w.value2 !== undefined ? { value2: w.value2 } : {}) };
  if ("ai" in w) return { source: "ai" as const, index: at(blocks, w.q, slug), operator: w.op ?? "yes", value: w.ai, fallback: !!w.fallback };
  // "yes" and "no" read a yes-or-no question as the builder writes it: is Yes, is No.
  if (w.op === "yes" || w.op === "no") return { index: at(blocks, w.q, slug), operator: "is", value: w.op === "yes" ? "Yes" : "No" };
  return {
    index: at(blocks, w.q, slug),
    operator: w.op,
    ...(w.value !== undefined ? { value: w.value } : {}),
    ...(w.value2 !== undefined ? { value2: w.value2 } : {}),
  };
}

/** A template's rules by position, as a saved template carries them. Throws on a name that is not there. */
export function portableRules(t: Pick<BuiltinTemplate, "slug" | "blocks" | "logic" | "endings">): PortableRule[] {
  return (t.logic ?? []).map((r) => {
    if (r.ending && r.ending !== "default" && !t.endings?.some((e) => e.id === r.ending)) {
      throw new Error(`Template ${t.slug}: rule “${r.name}” ends at “${r.ending}”, which is not one of its endings.`);
    }
    return {
      name: r.name,
      enabled: true,
      join: r.join ?? "and",
      action: r.action,
      targetIndex: r.target ? at(t.blocks, r.target, t.slug, { page: r.action === "jump" }) : null,
      conditions: r.when.map((w) => condition(w, t.blocks, t.slug)),
      ...(r.options ? { options: r.options } : {}),
      ...(r.ending ? { endingId: r.ending } : {}),
    };
  });
}

/** The features a rule needs beyond the plain logic every plan has. */
export function ruleNeeds(r: TemplateRule): Feature[] {
  const out: Feature[] = [];
  if (r.action === "ending" || r.action === "hide-options" || (r.ending && r.ending !== "default")) out.push("logic.advanced");
  if (r.when.some((w) => "ai" in w)) out.push("logic.ai");
  if (r.when.some((w) => "calc" in w)) out.push("logic.calc");
  return out;
}

/**
 * Sets the template's extras up on a form whose blocks were just inserted,
 * in the template's order (`ids[i]` is block i).
 */
export async function applyTemplate(
  ctx: MutationCtx,
  formId: Id<"forms">,
  t: BuiltinTemplate,
  ids: Id<"blocks">[],
  space: SpaceRef,
) {
  const has = async (f: Feature) => hasFeature(ctx, space, f);
  const may: Partial<Record<Feature, boolean>> = {};
  for (const f of ["quiz", "payments", "logic.advanced", "logic.calc", "logic.ai", "ai.reply", "ai.insights"] as const) {
    may[f] = await has(f);
  }

  const portable = portableRules(t);
  for (const [i, r] of portable.entries()) {
    const needs = ruleNeeds(t.logic![i]!);
    const rule = fromPortable({ ...r, enabled: needs.every((f) => may[f]) }, ids, formId, i);
    // An AI condition's judgements are kept against its own id.
    const ided = (list: typeof rule.conditions) =>
      list.map((c) => (c.source === "ai" ? { ...c, id: crypto.randomUUID().slice(0, 12) } : c));
    await ctx.db.insert("logicRules", { ...rule, conditions: ided(rule.conditions) });
  }

  const p = t.payment;
  await ctx.db.patch(formId, {
    ...(t.endings?.length ? { endings: t.endings } : {}),
    ...(t.calc?.length ? { calc: t.calc } : {}),
    ...(t.quiz ? { quiz: { results: "instant" as const, ...t.quiz, enabled: !!may.quiz } } : {}),
    ...(p
      ? {
          payment: {
            enabled: !!may.payments,
            currency: p.currency,
            ...(p.amount !== undefined ? { amount: p.amount } : {}),
            ...(p.fromCalc ? { fromCalc: p.fromCalc } : {}),
            ...(p.choose ? { choose: p.choose } : {}),
            ...(p.label ? { label: p.label } : {}),
            ...(p.promoCodes ? { promoCodes: true } : {}),
            ...(p.quantity
              ? {
                  quantity: {
                    from: p.quantity.from,
                    ...(p.quantity.q ? { blockId: ids[at(t.blocks, p.quantity.q, t.slug)] } : {}),
                    ...(p.quantity.max ? { max: p.quantity.max } : {}),
                  },
                }
              : {}),
          },
        }
      : {}),
    ...(t.aiReply
      ? {
          aiReply: {
            enabled: !!may["ai.reply"],
            prompt: t.aiReply.prompt,
            delivery: t.aiReply.delivery ?? "both",
            style: "branded" as const,
            ...(t.aiReply.subject ? { subject: t.aiReply.subject } : {}),
            ...(t.aiReply.knowledge ? { knowledge: t.aiReply.knowledge } : {}),
            review: t.aiReply.review ?? "unsure",
          },
        }
      : {}),
    ...(t.aiClassify && may["ai.insights"] ? { aiClassify: true } : {}),
  });
}
