import type { BuiltinTemplate, TemplateBlock } from "./builtinTemplates";

/**
 * The two builders every template file writes its questions with: a
 * question of a type, and a page break.
 */

type FieldBlock = Extract<TemplateBlock, { kind: "field" }>;

export const page = (pageName: string): TemplateBlock => ({ kind: "pagebreak", pageName });

export const f = (type: string, title: string, extra: Omit<Partial<FieldBlock>, "kind" | "type" | "title"> = {}): TemplateBlock => ({
  kind: "field",
  type,
  title,
  ...extra,
});

/** Everything a template sets up, in words, for the site and the app's library. */
export function templateSetsUp(t: BuiltinTemplate): string[] {
  const out: string[] = [];
  if (t.logic?.length) out.push("Logic");
  if (t.quiz) out.push("Quiz marking");
  if (t.calc?.length) out.push("Calculations");
  if (t.payment) out.push("Payment");
  if (t.aiReply) out.push("AI replies");
  if (t.logic?.some((r) => r.when.some((w) => "ai" in w))) out.push("AI logic");
  if (t.aiClassify) out.push("AI insights");
  return out;
}
