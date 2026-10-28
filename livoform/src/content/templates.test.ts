import { describe, expect, test } from "vitest";
import { BUILTIN_TEMPLATES, builtinTemplate } from "../../convex/model/builtinTemplates";
import { TEMPLATES, TEMPLATE_CATEGORIES } from "@/content/templates";
import { featureBySlug } from "@/content/features";
import { TEMPLATE_TOPICS } from "@/components/app/dialogs/SaveTemplateDialog";
import { GLYPHS } from "@/components/brand/Glyph";
import { ICONS } from "@/components/app/TemplateIcon";

/**
 * The site's copy for every template: one page each, filed under a group
 * /templates shows, and saying only what the form it builds really does.
 */

test("every template the app has has a page, and no page lacks a template", () => {
  expect(TEMPLATES.map((t) => t.slug).sort()).toEqual(BUILTIN_TEMPLATES.map((t) => t.slug).sort());
  expect(TEMPLATES).toHaveLength(100);
});

describe.each(TEMPLATES.map((t) => [t.slug, t] as const))("%s", (slug, t) => {
  const b = builtinTemplate(slug)!;

  test("is filed and drawn", () => {
    expect(TEMPLATE_CATEGORIES).toContain(t.category);
    expect(TEMPLATE_TOPICS).toContain(b.topic);
    expect(GLYPHS[t.icon], `site icon ${t.icon}`).toBeTruthy();
    expect(ICONS[b.icon], `app icon ${b.icon}`).toBeTruthy();
  });

  test("its copy is written", () => {
    expect(t.meta.length).toBeGreaterThan(60);
    expect(t.meta.length).toBeLessThanOrEqual(200);
    expect(t.lead.length).toBeGreaterThan(40);
    expect(t.who.length).toBeGreaterThanOrEqual(1);
    expect(t.faqs.length).toBeGreaterThanOrEqual(2);
    expect(t.blurb).not.toMatch(/\bPro\b|every plan/i);
    for (const f of t.features ?? []) expect(featureBySlug(f), f).not.toBeNull();
  });

  test("claims only what the form it builds sets up", () => {
    expect(t.logic).toBe(!!b.logic?.length);
    const sets = new Set(t.sets);
    const claims: Record<string, string> = {
      logic: "Logic",
      quizzes: "Quiz marking",
      calculations: "Calculations",
      payments: "Payment",
      "ai-replies": "AI replies",
      insights: "AI insights",
    };
    for (const f of t.features ?? []) if (claims[f]) expect(sets.has(claims[f]), `shows off ${f}`).toBe(true);
  });
});
