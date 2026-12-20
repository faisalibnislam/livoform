import { MULTI, VALUELESS, opsFor, valueControl } from "./logicOps";
import { evaluate, suggestKey, unknownKeys, validKey } from "./calc";
import { videoEmbed } from "./video";
import { THEME_PRESETS } from "./themePresets";
import { voice } from "./gemini";

/**
 * What Livoform AI asks the model for, and how its answers are checked before
 * anything is saved: the JSON schemas, the house style, and the validators that
 * coerce types, drop unusable options and refuse any rule the Logic tab could
 * not have written. Pure functions, so they can be exercised on their own.
 */

import { QUESTION_TYPES, RULE_OPERATORS, type QuestionType } from "./questionTypes";
export { QUESTION_TYPES, type QuestionType };

export const CHOICE_TYPES = new Set(["single-choice", "multi-choice", "dropdown"]);
/** Answers that identify a person. They stay out of anything sent to the model. */
export const PERSONAL_TYPES = new Set(["name", "email", "phone", "address", "file", "signature", "voice", "company", "url"]);
/**
 * What only Livoform AI builds with, on top of the spec types the API and
 * imports take: grids, ordering, NPS, hidden values and content blocks. "nps"
 * is the model's word; it is stored as a 0 to 10 scale marked nps.
 */
export const AI_FIELD_TYPES = ["matrix", "ranking", "nps", "hidden"] as const;
export const CONTENT_TYPES = ["statement", "image", "video"] as const;
type ContentType = (typeof CONTENT_TYPES)[number];
const AI_TYPES = [...QUESTION_TYPES, ...AI_FIELD_TYPES, ...CONTENT_TYPES];
/** Types that list options people pick or order. */
const OPTION_TYPES = new Set([...CHOICE_TYPES, "ranking", "matrix"]);
export const RULE_ACTIONS = ["show", "hide", "require", "jump", "ending"] as const;
const ALL_OPERATORS = [...RULE_OPERATORS];

/**
 * How anything a person reads should sound, so it does not read as written by
 * AI. Shared by every prompt whose output someone sees: forms, chat answers,
 * insights, replies to respondents, the form helper and the site assistant.
 * Each prompt keeps its own rule for which language to write in.
 */
export const PLAIN_WRITING = `Plain writing:
- Everyday words and short sentences. Make the point first, then stop.
- Never use em dashes. Use a comma, a colon, brackets or a new sentence instead.
- No "not X but Y" or "not just X" contrasts, no lists of three for rhythm, no dramatic one-line endings.
- No hype or stock AI words: seamless, effortless, unlock, elevate, empower, powerful, robust, streamline, leverage, crucial, delve, journey.
- No filler openers or closers: no "Great question", "Certainly", "Absolutely", "I hope this helps", "Feel free to", and no closing line that repeats what was already said.`;

export const VOICE = `House style:
- Sentence case: capitalise the first word and proper nouns only, never Title Case, never all lowercase.
- British spelling: colour, organisation, summarise, personalise.
- Plain, short and a little dry. Second person, addressed to the person answering.
- No emoji, no exclamation marks, no sales words (fast, easy, simply, just, powerful, seamless).
${PLAIN_WRITING}`;

export const FORM_RULES = `${VOICE}

Writing a form:
- Ask the fewest questions that do the job, usually between five and twelve. A shorter form gets finished. When the person asks for a number of questions or for particular question types, give exactly that.
- Write each question as a person would say it out loud, ending in a question mark when it is a question.
- Prefer a choice question whenever the answers can be listed. single-choice, multi-choice and dropdown must always carry their options, between two and eight, each a real answer somebody might give. No other type carries options.
- Use a page item wherever the subject changes; never more than about six questions on one page.
- Mark a question required only when the form is useless without its answer.
- help is an optional one-line hint, usually empty. Never call a question required, or say who must answer it, unless required is true; one shown only to some people is "Shown only for ...".
- number: when the request gives a lowest or highest allowed value, set low and high to those numbers. Words in help alone do not stop a wrong answer.
- Never ask for more personal data than the stated purpose needs.
- Types: ${QUESTION_TYPES.join(", ")}, ${AI_FIELD_TYPES.join(", ")}.
- matrix rates several things on one scale: options are the columns (two to eight), rows are the things rated (two to ten).
- ranking asks people to put three to eight options in order.
- nps is "How likely are you to recommend ...", answered 0 to 10. No options.
- hidden is never shown: it carries a value from the link, like where someone came from. Give it a key. Never required.
- Content items (kind content) are not questions: statement (title is the text, help a second line), image (title is the caption; the owner adds the picture), video (only with a YouTube or Vimeo link they gave you, in videoUrl; never invent or remember one, and leave the video out when they gave none).
- A score (a lead score, a total, a quiz mark): give each question that feeds it a key and points for each option, in the same order as the options, then add a calculation whose formula adds or weighs those keys with + - * / ( ) and min, max, round, abs.
- A quiz or test: set quiz true and give each marked question correct, its right option or options. passMark is a percent, or 0.
- Different people finishing differently: add endings (name, title, message) and an ending rule for each.
- Rules read an earlier answer. show, hide and require change a later question; jump skips ahead to a later question; ending sends people to one of the endings, named in ending.
- key is lowercase with underscores, like company_size.`;

export const ITEM_SCHEMA = {
  type: "OBJECT",
  properties: {
    kind: { type: "STRING", enum: ["question", "page", "content"] },
    type: { type: "STRING", enum: AI_TYPES },
    title: { type: "STRING", description: "The question, or the page's name for a page item." },
    help: { type: "STRING", description: "A one-line hint, usually empty." },
    required: { type: "BOOLEAN" },
    options: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "Required for single-choice, multi-choice, dropdown, ranking and matrix (its columns): two to eight. Empty for every other type.",
    },
    rows: { type: "ARRAY", items: { type: "STRING" }, description: "matrix only: the things rated, two to ten. Empty otherwise." },
    key: { type: "STRING", description: "lowercase_with_underscores. For hidden fields and any question a calculation reads. Empty otherwise." },
    points: { type: "ARRAY", items: { type: "NUMBER" }, description: "Points per option, in the options' order, when the form keeps a score. Empty otherwise." },
    correct: { type: "ARRAY", items: { type: "STRING" }, description: "Quiz only: the right option or options. Empty otherwise." },
    videoUrl: { type: "STRING", description: "video only: the YouTube or Vimeo link they gave." },
    low: { type: "NUMBER", description: "number only: the lowest answer allowed, when the request gives one." },
    high: { type: "NUMBER", description: "number only: the highest answer allowed, when the request gives one." },
  },
  // Gemini leaves optional properties out more often than not, so every one is
  // asked for; an empty value is how "not this" is said.
  required: ["kind", "type", "title", "help", "required", "options", "rows", "key", "points", "correct"],
  propertyOrdering: ["kind", "type", "title", "help", "required", "options", "rows", "key", "points", "correct", "videoUrl", "low", "high"],
};

export const RULE_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING", description: "A short name, like 'Only for existing clients'." },
    when: { type: "STRING", description: "The exact wording of the question the rule reads." },
    operator: {
      type: "STRING",
      enum: ALL_OPERATORS,
      description:
        "Choice, yes/no, rating, scale: is, is-not, any-of, none-of, is-empty, is-not-empty. Numbers: is, is-not, at-least, at-most, greater, less, between. Dates: on, before, after, between. Text and email: is, is-not, contains, not-contains, starts-with, ends-with, email-domain (email only), matches.",
    },
    value: {
      type: "STRING",
      description: "For a choice question, one of its options exactly; for any-of and none-of, options joined with |. Dates as YYYY-MM-DD. Empty for is-empty and is-not-empty.",
    },
    value2: { type: "STRING", description: "The upper end, for between only. Otherwise empty." },
    action: { type: "STRING", enum: [...RULE_ACTIONS] },
    target: {
      type: "STRING",
      description: "The exact wording of the question it shows, hides, requires or jumps to. It comes after the one it reads. Empty for ending.",
    },
    ending: { type: "STRING", description: "For ending: the name of the ending. Empty otherwise." },
  },
  required: ["name", "when", "operator", "value", "action", "target", "ending"],
  propertyOrdering: ["name", "when", "operator", "value", "value2", "action", "target", "ending"],
};

const ENDING_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING", description: "A short name rules use, like 'Not a fit'." },
    title: { type: "STRING" },
    message: { type: "STRING" },
  },
  required: ["name", "title", "message"],
};

const CALC_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING", description: "lowercase_with_underscores, like lead_score." },
    formula: { type: "STRING", description: "Question keys and earlier calculations with + - * / ( ) min max round abs." },
  },
  required: ["name", "formula"],
};

export const DRAFT_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    description: { type: "STRING" },
    welcomeTitle: { type: "STRING" },
    welcomeMessage: { type: "STRING" },
    thanksTitle: { type: "STRING" },
    thanksMessage: { type: "STRING" },
    items: { type: "ARRAY", items: ITEM_SCHEMA },
    rules: { type: "ARRAY", items: RULE_SCHEMA },
    endings: { type: "ARRAY", items: ENDING_SCHEMA, description: "Only when people should finish on different screens. Usually empty." },
    calculations: { type: "ARRAY", items: CALC_SCHEMA, description: "Only when the form keeps a score or a total. Usually empty." },
    quiz: { type: "BOOLEAN", description: "True only for a quiz or test with right answers." },
    passMark: { type: "NUMBER", description: "A quiz's pass mark as a percent, or 0." },
    theme: { type: "STRING", enum: THEME_PRESETS.map((t) => t.id) },
    note: { type: "STRING", description: "One sentence on anything the person should know, or empty. Never claim a count or that every type is covered." },
  },
  required: ["title", "description", "welcomeTitle", "welcomeMessage", "thanksTitle", "thanksMessage", "items", "rules", "endings", "calculations", "quiz", "note"],
};

export type DraftField = {
  kind: "field";
  type: QuestionType | "matrix" | "ranking" | "hidden";
  title: string;
  help?: string;
  required: boolean;
  options?: string[];
  /** Matrix: the things rated; options are its columns. */
  rows?: string[];
  /** A 0 to 10 "would you recommend" scale. */
  nps?: true;
  /** What calculations and links call it. */
  key?: string;
  /** Points per option, in the options' order. */
  points?: number[];
  /** Quiz: the right answer or answers. */
  correct?: string[];
  /** A number's lowest and highest allowed answers. */
  min?: number;
  max?: number;
};

export type DraftItem =
  | DraftField
  | { kind: "content"; type: ContentType; title: string; help?: string; videoUrl?: string }
  | { kind: "pagebreak"; pageName: string };

/** A rule in a draft points at questions by their number, counting from 1. */
export type DraftRule = {
  name: string;
  when: number;
  operator: string;
  value?: string;
  /** The upper end of "between". */
  value2?: string;
  action: (typeof RULE_ACTIONS)[number];
  /** The question it changes or jumps to; none for an ending. */
  target?: number;
  /** For an ending rule: which ending, by id. */
  ending?: string;
};

export type DraftEnding = { id: string; name: string; title: string; message: string };

export type Draft = {
  title: string;
  description: string;
  welcome: { title: string; message: string };
  thanks: { title: string; message: string };
  items: DraftItem[];
  rules: DraftRule[];
  endings?: DraftEnding[];
  calc?: { name: string; formula: string }[];
  quiz?: { passMark?: number };
  theme?: string;
};

/* ---------- checking what the model sends back ---------- */

/**
 * Tidied text. The model's words get the house voice; a person's own (a spec
 * sent through the API, an imported form) are kept as they wrote them.
 */
export function clean(s: unknown, max = 300, verbatim = false) {
  if (typeof s !== "string") return "";
  const t = s.replace(/\s+/g, " ").trim();
  return (verbatim ? t : voice(t)).slice(0, max);
}

export function coerceType(t: unknown): QuestionType {
  return (QUESTION_TYPES as readonly string[]).includes(String(t)) ? (t as QuestionType) : "short-text";
}

export type RawItem = {
  kind?: string;
  type?: string;
  title?: string;
  help?: string;
  required?: boolean;
  options?: unknown;
  rows?: unknown;
  key?: string;
  points?: unknown;
  correct?: unknown;
  videoUrl?: string;
  low?: unknown;
  high?: unknown;
};

const texts = (list: unknown, max: number, verbatim: boolean) =>
  [...new Set((Array.isArray(list) ? list : []).map((o) => clean(o, max, verbatim)).filter(Boolean))];

/** A key as calculations and links use it, or nothing. */
export function keyOf(raw: unknown) {
  const k = String(raw ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^[^a-z]+|_+$/g, "")
    .slice(0, 40);
  return k && validKey(k) ? k : "";
}

/**
 * One item of a draft, or nothing. The API and imports (verbatim) keep to the
 * spec types; Livoform AI's own drafts may also use grids, ordering, NPS,
 * hidden values, content blocks, keys, points and quiz answers.
 */
export function toItem(raw: RawItem, verbatim = false, links?: string[]): DraftItem | null {
  const title = clean(raw.title, 240, verbatim);
  if (!title) return null;
  if (raw.kind === "page") return { kind: "pagebreak", pageName: title.slice(0, 60) };
  const extended = !verbatim;

  if (raw.kind === "content" || (CONTENT_TYPES as readonly string[]).includes(String(raw.type))) {
    if (!extended) return null;
    const type = ((CONTENT_TYPES as readonly string[]).includes(String(raw.type)) ? raw.type : "statement") as ContentType;
    const help = clean(raw.help, 300);
    if (type === "video") {
      // Only a link the platform can embed, and, given the links the person
      // wrote, one of those: a model asked for a video otherwise makes one up.
      const url = String(raw.videoUrl ?? "").trim();
      const embed = url ? videoEmbed(url) : null;
      if (!embed || (links && !links.some((l) => videoEmbed(l) === embed))) return null;
      return { kind: "content", type, title, videoUrl: url.slice(0, 300) };
    }
    return { kind: "content", type, title, ...(help ? { help } : {}) };
  }

  const asked = String(raw.type);
  const nps = extended && asked === "nps";
  const type: DraftField["type"] = nps
    ? "scale"
    : extended && (AI_FIELD_TYPES as readonly string[]).includes(asked)
      ? (asked as DraftField["type"])
      : coerceType(asked);
  const item: DraftField = { kind: "field", type, title, required: raw.required === true };
  if (nps) item.nps = true;
  const help = clean(raw.help, 200, verbatim);
  if (help) item.help = help;
  if (OPTION_TYPES.has(type)) {
    const options = texts(raw.options, 80, verbatim).slice(0, verbatim ? 50 : 10);
    // A choice question without real options is a text question.
    if (options.length >= 2) item.options = options;
    else item.type = "short-text";
  }
  if (item.type === "matrix") {
    const rows = texts(raw.rows, 120, verbatim).slice(0, 10);
    // A grid of one row is a single choice.
    if (rows.length >= 2) item.rows = rows;
    else item.type = "single-choice";
  }
  if (item.type === "number") {
    const said = boundsIn(`${title} ${help}`);
    const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
    const min = n(raw.low) ?? said.min;
    const max = n(raw.high) ?? said.max;
    if (min !== undefined && (max === undefined || min <= max)) item.min = min;
    if (max !== undefined && (min === undefined || min <= max)) item.max = max;
  }
  if (!extended) return item;

  const key = keyOf(raw.key);
  if (item.type === "hidden") {
    item.required = false;
    item.key = key || suggestKey(title);
  } else if (key) {
    item.key = key;
  }
  if (item.options && CHOICE_TYPES.has(item.type) && Array.isArray(raw.points) && raw.points.length === item.options.length) {
    const points = raw.points.map((n) => (typeof n === "number" && Number.isFinite(n) ? Math.max(-1000, Math.min(1000, Math.round(n * 10) / 10)) : 0));
    if (points.some((n) => n !== 0)) item.points = points;
  }
  if (Array.isArray(raw.correct) && raw.correct.length) {
    const said = texts(raw.correct, 200, true);
    const correct = item.options
      ? item.options.filter((o) => said.some((c) => c.toLowerCase() === o.toLowerCase()))
      : ["short-text", "number"].includes(item.type)
        ? said.slice(0, 5)
        : [];
    if (correct.length) item.correct = correct;
  }
  return item;
}

const NUM = String.raw`(-?\d+(?:\.\d+)?)`;

/**
 * Limits a number question's own words state ("between 1 and 10", "at least
 * 2", "up to 50"), for when the model wrote them into the help but not into
 * the field, which would let any answer through.
 */
export function boundsIn(text: string): { min?: number; max?: number } {
  const t = text.toLowerCase().replace(/,(?=\d{3})/g, "");
  const range = new RegExp(String.raw`(?:between|from)\s+${NUM}\s+(?:and|to)\s+${NUM}`).exec(t);
  if (range) return { min: Number(range[1]), max: Number(range[2]) };
  const min = new RegExp(String.raw`(?:at least|minimum(?: of)?|no fewer than|no less than)\s+${NUM}`).exec(t);
  const max = new RegExp(String.raw`(?:at most|up to|maximum(?: of)?|no more than)\s+${NUM}`).exec(t);
  return { ...(min ? { min: Number(min[1]) } : {}), ...(max ? { max: Number(max[1]) } : {}) };
}

/** The video links a person's own words carry, the only ones a draft may embed. */
export function linksIn(...texts: (string | undefined)[]) {
  return texts.flatMap((t) => t?.match(/https?:\/\/[^\s"'<>)\]]+/g) ?? []).filter((u) => videoEmbed(u));
}

/**
 * What a draft leaves out of a request that named a number of questions or
 * asked for every type, said plainly, since the model tends to claim it did
 * it all. Empty when nothing is short.
 */
export function shortfall(request: string, draft: Draft) {
  const fields = fieldsOf(draft.items).filter((f) => f.type !== "hidden");
  const said: string[] = [];
  const asked = /\b(\d{1,3})\s+(?:questions|fields)\b/i.exec(request);
  if (asked && Number(asked[1]) > fields.length) said.push(`It has ${fields.length} of the ${asked[1]} questions you asked for`);
  if (/\b(?:every|all(?: the)?)\s+(?:supported\s+)?(?:question|field)\s+types?\b/i.test(request)) {
    const used = new Set(fieldsOf(draft.items).map((f) => (f.nps ? "nps" : f.type)));
    const missing = [...QUESTION_TYPES, ...AI_FIELD_TYPES].filter((t) => !used.has(t));
    if (missing.length) said.push(`${said.length ? "and" : "It"} leaves out ${missing.join(", ")}`);
  }
  return said.length ? `${said.join(" ")}. Ask me to add the rest.` : "";
}

export type RuleField = { type?: string; title?: string; options?: string[] };

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Which question a rule means, counting from 1. The model names questions by
 * their wording, which it gets right far more often than it counts; a stored
 * draft's own rules use numbers.
 */
function resolveQuestion(ref: number | string | undefined, fields: RuleField[]) {
  if (typeof ref === "number") return ref;
  if (!ref) return 0;
  const wanted = norm(ref);
  const exact = fields.findIndex((f) => norm(f.title ?? "") === wanted);
  if (exact >= 0) return exact + 1;
  const loose = fields.findIndex((f) => {
    const t = norm(f.title ?? "");
    return t.length > 8 && (t.includes(wanted) || wanted.includes(t));
  });
  return loose + 1;
}

/** An ending a rule names, by its id or its name. */
function resolveEnding(ref: string | undefined, endings: DraftEnding[]) {
  if (!ref) return undefined;
  const wanted = norm(ref);
  return endings.find((e) => e.id === ref || norm(e.name) === wanted || norm(e.title) === wanted);
}

/** A rule the Logic tab could have written, or nothing: any operator its question offers. */
export function checkRule(
  raw: {
    name?: string;
    when?: number | string;
    operator?: string;
    value?: string;
    value2?: string;
    action?: string;
    target?: number | string;
    ending?: string;
  },
  fields: RuleField[],
  endings: DraftEnding[] = [],
): DraftRule | null {
  if (!RULE_ACTIONS.includes(raw.action as (typeof RULE_ACTIONS)[number])) return null;
  const whenAt = resolveQuestion(raw.when, fields);
  const when = fields[whenAt - 1];
  if (!when) return null;
  // An ending rule sends people to one of the form's endings; every other
  // rule only ever looks back: it reads an earlier answer to change, or jump
  // to, a later question.
  let targetAt: number | undefined;
  let ending: string | undefined;
  if (raw.action === "ending") {
    ending = resolveEnding(raw.ending, endings)?.id;
    if (!ending) return null;
  } else {
    targetAt = resolveQuestion(raw.target, fields);
    if (!fields[targetAt - 1] || targetAt <= whenAt) return null;
  }
  const op = raw.operator ?? "";
  if (!opsFor(when).some((o) => o.value === op)) return null;

  const control = valueControl(when);
  const options = when.type === "yes-no" ? ["Yes", "No"] : control.kind === "select" ? control.options : null;
  const one = (s: string) => {
    const wanted = s.trim();
    if (!wanted) return undefined;
    if (options) return options.find((o) => o.toLowerCase() === wanted.toLowerCase()) ?? (when.type === "yes-no" ? (/^y/i.test(wanted) ? "Yes" : /^n/i.test(wanted) ? "No" : undefined) : undefined);
    if (control.kind === "text" && control.numeric) return /^-?\d+(\.\d+)?$/.test(wanted) ? wanted : undefined;
    if (when.type === "date") return /^\d{4}-\d{2}-\d{2}$/.test(wanted) ? wanted : undefined;
    return wanted.slice(0, 120);
  };

  let value: string | undefined;
  let value2: string | undefined;
  if (!VALUELESS.has(op)) {
    if (MULTI.has(op)) {
      const picked = String(raw.value ?? "").split("|").map(one).filter((v): v is string => !!v);
      if (!picked.length) return null;
      value = [...new Set(picked)].join("|");
    } else {
      value = one(String(raw.value ?? ""));
      if (value === undefined) return null;
    }
    if (op === "between") {
      value2 = one(String(raw.value2 ?? ""));
      if (value2 === undefined) return null;
    }
    if (op === "matches") {
      try {
        new RegExp(value);
      } catch {
        return null;
      }
    }
  }

  const name =
    clean(raw.name, 60) ||
    (value ? `Only for ${value.replace(/\|/g, " or ").toLowerCase()}` : `When ${String(when.title ?? "").toLowerCase()} is answered`);
  return {
    name,
    when: whenAt,
    operator: op,
    value,
    ...(value2 !== undefined ? { value2 } : {}),
    action: raw.action as DraftRule["action"],
    ...(targetAt ? { target: targetAt } : {}),
    ...(ending ? { ending } : {}),
  };
}

export function fieldsOf(items: DraftItem[]): DraftField[] {
  return items.filter((i): i is DraftField => i.kind === "field");
}

export type RawDraft = {
  title?: string;
  description?: string;
  welcomeTitle?: string;
  welcomeMessage?: string;
  thanksTitle?: string;
  thanksMessage?: string;
  items?: RawItem[];
  rules?: Parameters<typeof checkRule>[0][];
  endings?: { name?: string; title?: string; message?: string }[];
  calculations?: { name?: string; formula?: string }[];
  quiz?: boolean;
  passMark?: number;
  theme?: string;
  note?: string;
};

/** Endings the model asked for, each with an id rules can point at. */
function toEndings(raw: RawDraft["endings"]): DraftEnding[] {
  const out: DraftEnding[] = [];
  for (const e of (Array.isArray(raw) ? raw : []).slice(0, 6)) {
    // Names are for people: "not_a_fit" reads as "Not a fit".
    const said = clean(String(e?.name ?? "").replace(/_+/g, " "), 60);
    const name = said.charAt(0).toUpperCase() + said.slice(1);
    const title = clean(e?.title, 200) || name;
    if (!name || !title) continue;
    let id = `e_${keyOf(name) || out.length + 1}`.slice(0, 40);
    while (out.some((o) => o.id === id)) id = `${id}_2`.slice(0, 40);
    out.push({ id, name, title, message: clean(e?.message, 2000) });
  }
  return out;
}

/** Calculations that only read keys the draft has, and work out to a number. */
function toCalc(raw: RawDraft["calculations"], keys: Set<string>) {
  const known = new Set(keys);
  const out: { name: string; formula: string }[] = [];
  for (const c of (Array.isArray(raw) ? raw : []).slice(0, 10)) {
    const name = keyOf(c?.name);
    const formula = String(c?.formula ?? "").trim().slice(0, 500);
    if (!name || known.has(name) || !formula || unknownKeys(formula, known).length) continue;
    if (evaluate(formula, Object.fromEntries([...known].map((k) => [k, 1]))) === null) continue;
    out.push({ name, formula });
    known.add(name);
  }
  return out;
}

export function toDraft(
  raw: RawDraft | null,
  { verbatim = false, links }: { verbatim?: boolean; links?: string[] } = {},
): { draft: Draft; note: string } | null {
  if (!raw || !Array.isArray(raw.items)) return null;
  const items = raw.items
    .map((i) => toItem(i, verbatim, links))
    .filter((i): i is DraftItem => i !== null)
    .slice(0, verbatim ? 200 : 60);
  // No page break at the very start or end, and never two in a row.
  const tidy = items.filter(
    (it, i, all) =>
      it.kind !== "pagebreak" || (i > 0 && i < all.length - 1 && all[i - 1]!.kind !== "pagebreak"),
  );
  if (!tidy.some((i) => i.kind === "field")) return null;

  const fields = fieldsOf(tidy);
  // Keys are unique across the form, as calculations and links need.
  const keys = new Set<string>();
  for (const f of fields) {
    if (!f.key) continue;
    let k = f.key;
    for (let n = 2; keys.has(k); n++) k = `${f.key}_${n}`.slice(0, 40);
    f.key = k;
    keys.add(k);
  }
  const endings = verbatim ? [] : toEndings(raw.endings);
  const calc = verbatim ? [] : toCalc(raw.calculations, keys);
  const quiz = !verbatim && raw.quiz === true && fields.some((f) => f.correct?.length);
  if (!quiz) for (const f of fields) delete f.correct;
  const c = (s: unknown, max: number) => clean(s, max, verbatim);
  const title = c(raw.title, 120) || "Untitled form";
  const passMark = typeof raw.passMark === "number" && raw.passMark > 0 ? Math.min(100, Math.round(raw.passMark)) : undefined;
  return {
    draft: {
      title,
      description: c(raw.description, 300),
      welcome: { title: c(raw.welcomeTitle, 120) || title, message: c(raw.welcomeMessage, 400) },
      thanks: { title: c(raw.thanksTitle, 120) || "Thank you", message: c(raw.thanksMessage, 400) },
      items: tidy,
      rules: (Array.isArray(raw.rules) ? raw.rules : [])
        .map((r) => checkRule(r, fields, endings))
        .filter((r): r is DraftRule => r !== null)
        .slice(0, verbatim ? 50 : 8),
      ...(endings.length ? { endings } : {}),
      ...(calc.length ? { calc } : {}),
      ...(quiz ? { quiz: passMark ? { passMark } : {} } : {}),
      theme: THEME_PRESETS.some((t) => t.id === raw.theme) ? raw.theme : undefined,
    },
    note: c(raw.note, 300),
  };
}

/** A form as the model reads it: numbered questions, pages as headings, content as notes. */
export function describe(
  items: { kind: string; type?: string; title?: string; options?: string[]; rows?: string[]; pageName?: string; required?: boolean }[],
) {
  let n = 0;
  return items
    .map((b) => {
      if (b.kind === "pagebreak") return `Page: ${b.pageName ?? "Untitled page"}`;
      if (b.kind === "content") return `(${b.type}) ${b.title ?? ""}`;
      n += 1;
      const opts = b.options?.length ? ` Options: ${b.options.join(" | ")}.` : "";
      const rows = b.rows?.length ? ` Rows: ${b.rows.join(" | ")}.` : "";
      return `${n}. [${b.type}${b.required ? ", required" : ""}] ${b.title ?? ""}${opts}${rows}`;
    })
    .join("\n");
}

export function draftAsJson(d: Draft) {
  return JSON.stringify({
    title: d.title,
    description: d.description,
    welcomeTitle: d.welcome.title,
    welcomeMessage: d.welcome.message,
    thanksTitle: d.thanks.title,
    thanksMessage: d.thanks.message,
    items: d.items.map((i) =>
      i.kind === "pagebreak"
        ? { kind: "page", title: i.pageName }
        : i.kind === "content"
          ? { kind: "content", type: i.type, title: i.title, help: i.help ?? "", ...(i.videoUrl ? { videoUrl: i.videoUrl } : {}) }
          : {
              kind: "question",
              type: i.nps ? "nps" : i.type,
              title: i.title,
              help: i.help ?? "",
              required: i.required,
              options: i.options ?? [],
              rows: i.rows ?? [],
              key: i.key ?? "",
              points: i.points ?? [],
              correct: i.correct ?? [],
              ...(i.min !== undefined ? { low: i.min } : {}),
              ...(i.max !== undefined ? { high: i.max } : {}),
            },
    ),
    // Rules go out naming their questions and endings, the way the model is asked to write them.
    rules: d.rules.map((r) => {
      const fields = fieldsOf(d.items);
      return {
        ...r,
        when: fields[r.when - 1]?.title ?? "",
        target: r.target ? (fields[r.target - 1]?.title ?? "") : "",
        ending: r.ending ? (d.endings?.find((e) => e.id === r.ending)?.name ?? "") : "",
      };
    }),
    endings: (d.endings ?? []).map((e) => ({ name: e.name, title: e.title, message: e.message })),
    calculations: d.calc ?? [],
    quiz: Boolean(d.quiz),
    passMark: d.quiz?.passMark ?? 0,
    theme: d.theme,
  });
}

