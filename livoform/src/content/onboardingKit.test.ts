import { describe, expect, test } from "vitest";
import { KIT_FAQS, KIT_SLUGS, KIT_STAGES } from "@/content/onboardingKit";
import { templateAdvice } from "@/content/templateAdvice";
import { templateBySlug } from "@/content/templates";

/**
 * The client onboarding kit and the advice on its templates: every template
 * named is real, and the copy stays free of plan names and em dashes (plans
 * change; the kit is meant to be linked to for years).
 */

const copy = (x: unknown) => JSON.stringify(x);

test("every stage points at real templates", () => {
  expect(KIT_STAGES.length).toBeGreaterThanOrEqual(5);
  for (const s of KIT_STAGES) {
    expect(s.slugs.length, s.id).toBeGreaterThan(0);
    for (const slug of s.slugs) expect(templateBySlug(slug), slug).not.toBeNull();
  }
  expect(new Set(KIT_SLUGS).size).toBe(KIT_SLUGS.length);
  expect(new Set(KIT_STAGES.map((s) => s.id)).size).toBe(KIT_STAGES.length);
});

test("the kit covers inquiry, discovery, branding, the brief and handover", () => {
  for (const slug of ["lead-qualification", "project-discovery", "website-questionnaire", "client-onboarding", "branding-questionnaire", "creative-brief", "project-handover"]) {
    expect(KIT_SLUGS).toContain(slug);
  }
});

describe.each(["client-onboarding", "website-questionnaire", "branding-questionnaire", "creative-brief", "project-handover"])("%s", (slug) => {
  test("has advice on using the answers", () => {
    const advice = templateAdvice(slug);
    expect(advice.length).toBeGreaterThan(0);
    for (const a of advice) {
      expect(a.items.length).toBeGreaterThanOrEqual(3);
      for (const i of a.items) expect(i.body || i.points?.length, i.title).toBeTruthy();
    }
  });
});

test("no plan names, prices or em dashes", () => {
  const all = copy([KIT_STAGES, KIT_FAQS, KIT_SLUGS.map(templateAdvice)]);
  expect(all).not.toMatch(/\b(Core|Pro|Business)\b|\$\d|—/);
});
