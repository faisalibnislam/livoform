import { describe, expect, test } from "vitest";
import { BUILTIN_TEMPLATES, type BuiltinTemplate, type TemplateBlock } from "../model/builtinTemplates";
import { blockIndex, portableRules } from "../model/templateSetup";
import { unknownKeys, validKey } from "../model/calc";
import { RULE_OPERATORS } from "../model/questionTypes";

/**
 * Every template Livoform ships with, checked the way the builder would check
 * a form: each rule names real questions and real options, every formula
 * reads real keys, quizzes have answers, payments have a price.
 */

type Field = Extract<TemplateBlock, { kind: "field" }>;

const TYPES = new Set([
  "short-text", "long-text", "email", "phone", "url", "name", "company", "address", "number",
  "single-choice", "multi-choice", "dropdown", "yes-no", "date", "time", "rating", "scale",
  "file", "signature", "voice", "matrix", "ranking",
]);
const CHOICE = new Set(["single-choice", "multi-choice", "dropdown"]);
const OPTION_OPS = new Set(["is", "is-not", "any-of", "none-of"]);
const NUMERIC = new Set(["number", "rating", "scale"]);

const fields = (t: BuiltinTemplate) => t.blocks.filter((b): b is Field => b.kind === "field");
const field = (t: BuiltinTemplate, name: string) => t.blocks[blockIndex(t.blocks, name)] as Field;
const optionsOf = (b: Field) => (b.type === "yes-no" ? ["Yes", "No"] : (b.options ?? []));

test("there are a hundred and one, each with its own slug", () => {
  expect(BUILTIN_TEMPLATES).toHaveLength(101);
  expect(new Set(BUILTIN_TEMPLATES.map((t) => t.slug)).size).toBe(101);
  for (const t of BUILTIN_TEMPLATES) expect(t.slug, t.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
});

describe.each(BUILTIN_TEMPLATES.map((t) => [t.slug, t] as const))("%s", (slug, t) => {
  test("its questions are whole", () => {
    expect(t.name && t.blurb && t.audience && t.welcome.title && t.welcome.message && t.thanks.title && t.thanks.message).toBeTruthy();
    // Quoting answers ({{key}}) is a paid feature; on Free it would show as written.
    const text = JSON.stringify([t.welcome, t.thanks, t.endings ?? [], t.blocks]);
    expect(text, "quotes an answer").not.toMatch(/\{\{/);
    // Cards never carry plan names.
    expect(t.blurb).not.toMatch(/\bPro\b|\bBusiness plan\b|every plan/i);
    const list = fields(t);
    expect(list.length).toBeGreaterThan(0);
    const titles = list.map((b) => b.title.trim().toLowerCase());
    expect(new Set(titles).size, "two questions share a title").toBe(titles.length);
    for (const b of list) {
      expect(TYPES.has(b.type), `${b.title}: ${b.type}`).toBe(true);
      if (CHOICE.has(b.type) || b.type === "ranking" || b.type === "matrix") {
        expect(b.options?.length ?? 0, b.title).toBeGreaterThanOrEqual(2);
        expect(new Set(b.options).size, `${b.title} repeats an option`).toBe(b.options!.length);
      }
      if (b.scores) expect(b.scores.length, `${b.title} scores`).toBe(optionsOf(b).length);
      if (b.limits) expect(b.limits.length, `${b.title} limits`).toBe(optionsOf(b).length);
      if (b.answerKey && (CHOICE.has(b.type) || b.type === "yes-no")) {
        for (const k of b.answerKey) expect(optionsOf(b), `${b.title} answer`).toContain(k);
      }
    }
    const keys = list.flatMap((b) => (b.key ? [b.key] : []));
    for (const k of keys) expect(validKey(k), k).toBe(true);
    expect(new Set(keys).size, "a key is used twice").toBe(keys.length);
  });

  test("its logic names real questions, pages and options", () => {
    const rules = portableRules(t);
    for (const [i, r] of (t.logic ?? []).entries()) {
      expect(r.name.trim(), "a rule needs a name").toBeTruthy();
      expect(r.when.length).toBeGreaterThan(0);
      if (["show", "hide", "require", "hide-options"].includes(r.action)) {
        expect(t.blocks[rules[i]!.targetIndex!]?.kind, `${r.name}: target`).toBe("field");
      }
      if (r.action === "jump") {
        expect(r.target || r.ending === "default" || r.ending, `${r.name}: goes nowhere`).toBeTruthy();
        if (r.target) {
          // Forward: past every question the rule reads.
          const reads = r.when.flatMap((w) => ("q" in w ? [blockIndex(t.blocks, w.q)] : []));
          expect(rules[i]!.targetIndex!, `${r.name}: jumps backwards`).toBeGreaterThan(Math.max(...reads));
        }
      }
      if (r.action === "ending") expect(t.endings?.some((e) => e.id === r.ending), r.name).toBe(true);
      if (r.action === "hide-options") {
        const target = t.blocks[rules[i]!.targetIndex!] as Field;
        for (const o of r.options ?? []) expect(optionsOf(target), r.name).toContain(o);
      }
      for (const w of r.when) {
        if ("calc" in w) {
          expect(t.calc?.some((c) => c.name === w.calc), `${r.name}: calc ${w.calc}`).toBe(true);
          continue;
        }
        if ("ai" in w) {
          expect(w.ai.trim().endsWith("?"), `${r.name}: the AI is asked a question`).toBe(true);
          continue;
        }
        const q = field(t, w.q);
        if (w.op === "yes" || w.op === "no") {
          expect(q.type, `${r.name}: ${w.op} on a ${q.type} question`).toBe("yes-no");
          continue;
        }
        expect((RULE_OPERATORS as readonly string[]).includes(w.op), `${r.name}: ${w.op}`).toBe(true);
        if ((CHOICE.has(q.type) || q.type === "yes-no") && OPTION_OPS.has(w.op)) {
          for (const v of (w.value ?? "").split("|")) expect(optionsOf(q), `${r.name}: “${v}”`).toContain(v);
        }
        if (["at-least", "at-most", "greater", "less", "equals", "between"].includes(w.op)) {
          expect(NUMERIC.has(q.type) || q.type === "date", `${r.name}: ${q.type} compared as a number`).toBe(true);
        }
      }
    }
    const ids = (t.endings ?? []).map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("its formulas, quiz, payment and AI hang together", () => {
    const known = new Set(fields(t).flatMap((b) => (b.key ? [b.key] : [])));
    for (const c of t.calc ?? []) {
      expect(validKey(c.name), c.name).toBe(true);
      expect(unknownKeys(c.formula, known), `${c.name} = ${c.formula}`).toEqual([]);
      known.add(c.name);
    }
    if (t.quiz) {
      expect(fields(t).filter((b) => b.answerKey?.length).length, "a quiz needs answers").toBeGreaterThanOrEqual(3);
      if (t.quiz.passMark !== undefined) expect(t.quiz.passMark).toBeGreaterThan(0);
      if (t.quiz.passMark !== undefined) expect(t.quiz.passMark).toBeLessThanOrEqual(100);
    } else {
      expect(fields(t).some((b) => b.answerKey), "answers without a quiz").toBe(false);
    }
    const p = t.payment;
    if (p) {
      expect(p.currency).toMatch(/^[a-z]{3}$/);
      expect([p.amount, p.fromCalc, p.choose].filter((x) => x !== undefined).length, "one way to price it").toBe(1);
      if (p.fromCalc) expect(t.calc?.some((c) => c.name === p.fromCalc), p.fromCalc).toBe(true);
      if (p.amount !== undefined) expect(p.amount).toBeGreaterThan(0);
      if (p.quantity?.q) expect(field(t, p.quantity.q)?.type).toBe("number");
    }
    if (t.aiReply) {
      expect(t.aiReply.prompt.trim().length).toBeGreaterThan(40);
      expect(t.aiReply.prompt.length).toBeLessThanOrEqual(4000);
      expect((t.aiReply.knowledge ?? "").length).toBeLessThanOrEqual(8000);
      // A reply by email needs an address to go to.
      if ((t.aiReply.delivery ?? "both") !== "form") expect(fields(t).some((b) => b.type === "email"), slug).toBe(true);
    }
  });
});
