import { HELP_CATEGORIES } from "../../src/content/help";
import { FEATURE_PAGES, USE_CASES, type Story } from "../../src/content/features";
import { INTEGRATION_PAGES } from "../../src/content/integrations";
import { RIVALS } from "../../src/content/compare";
import { TEMPLATES } from "../../src/content/templates";
import { SECURITY } from "../../src/content/legal";
import { OPERATOR, OPERATOR_LINE } from "../../src/lib/operator";
import { planText } from "../../src/lib/planCopy";
import { CREDIT_PACKS, FEATURES, PLANS, PLAN_ORDER, perSeat } from "./plans";
import { API_RATE } from "./apiAuth";
import { PER_ACCOUNT, PER_RECIPIENT } from "./mailCaps";

/**
 * What Livoform AI on the marketing site knows: the site's own pages (help,
 * features, use cases, integrations, comparisons, templates, security) cut
 * into chunks, and the plans read from the code. A question pulls in only the
 * few chunks that match it best, so every call stays small. Nothing here is
 * written by hand: when a page changes, the assistant knows.
 */

export type Chunk = { title: string; href: string; text: string; words: Set<string>; titleWords: Set<string> };

const STOP = new Set(
  "a an and are as at be but by can do does for from has have how i if in is it its me my of on or our so that the their them then there they this to was we what when where which who why will with you your livoform form forms".split(
    " ",
  ),
);

export function words(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w));
}

const clip = (text: string, n: number) => (text.length > n ? `${text.slice(0, n)}…` : text);

function storyText(s: Story) {
  return [s.lead, ...s.sections.map((x) => `${x.title}: ${x.body}${x.points ? ` ${x.points.join("; ")}` : ""}`), ...s.faqs.map((f) => `Q: ${f.q} A: ${f.a}`)].join("\n");
}

function makeChunk(title: string, href: string, text: string): Chunk {
  const body = clip(text.replace(/\n{2,}/g, "\n"), 1600);
  return { title, href, text: body, words: new Set(words(`${title} ${body}`)), titleWords: new Set(words(title)) };
}

/**
 * The plans, prices and limits, always given to the model. Core is left out
 * until it is on sale (billing.onSale); its features are then credited to Pro.
 */
export function plansSummary(core = false): string {
  const plans = PLAN_ORDER.filter((id) => id !== "core" || core);
  const lines = plans.map((id) => {
    const p = PLANS[id];
    const each = perSeat(id) ? " a seat" : " for the whole company, however many members";
    const price = p.price.month ? `$${p.price.month}${each} a month, or $${p.price.year}${each} a year` : "free, no time limit";
    const features = Object.values(FEATURES)
      .filter((f) => f.plan === id || (!core && id === "pro" && f.plan === "core"))
      .map((f) => f.label)
      .join("; ");
    const ai =
      id === "core"
        ? "No AI at all: no Livoform AI, no AI on responses, no credits, and nothing the company collects is sent to an AI model."
        : `AI each month: ${p.ai.builds} AI-built forms, ${p.ai.edits} AI edits, ${p.ai.responses} responses AI works on, ${p.ai.reports} insight reports${perSeat(id) ? " (per seat, shared by the company)" : " (for the company)"}.`;
    return `${p.name}: ${price}. ${p.tagline} ${ai} Uploads up to ${p.uploadMb} MB a file. API: ${API_RATE[id === "free" ? "free" : "paid"].max} requests a minute. Emails to respondents: ${PER_ACCOUNT[id].max.toLocaleString("en-US")} a day.${features ? ` Adds: ${features}.` : ""}`;
  });
  const packs = CREDIT_PACKS.map((c) => `${c.credits} credits for $${c.price}`).join(", ");
  return `${lines.join("\n")}\nEach plan includes everything in the plans before it${core ? ", except that Core has none of Free's AI" : ""}. Extra AI credits: ${packs}. No address gets more than ${PER_RECIPIENT.max} emails a day from Livoform forms. Free has unlimited forms and responses.`;
}

const cache = new Map<boolean, Chunk[]>();

/** The site cut into chunks, with plan names worked out for whether Core is on sale. */
export function chunks(core = false): Chunk[] {
  const had = cache.get(core);
  if (had) return had;
  const out: Chunk[] = [];
  const chunk = (title: string, href: string, text: string) => makeChunk(planText(title, core), href, planText(text, core));
  for (const cat of HELP_CATEGORIES) {
    for (const a of cat.articles) out.push(chunk(`Help: ${a.title}`, `/help/${a.id}`, `${a.summary}\n${a.body}`));
  }
  for (const f of FEATURE_PAGES) out.push(chunk(`Feature: ${f.name}`, `/features/${f.slug}`, `${f.title}\n${f.plan}\n${storyText(f)}`));
  for (const u of USE_CASES) out.push(chunk(`For ${u.name}`, `/use-cases/${u.slug}`, `${u.title}\n${storyText(u)}`));
  for (const i of INTEGRATION_PAGES) out.push(chunk(`Integration: ${i.name}`, `/integrations/${i.slug}`, `${i.title}\n${i.plan}\n${storyText(i)}`));
  for (const r of RIVALS) {
    const rows = (r.rows ?? []).map((x) => `${x.label}: ${r.name} ${x.them.kind} (${x.them.note}); Livoform ${x.us.kind} (${x.us.note})`);
    out.push(
      chunk(
        `Livoform compared with ${r.name}`,
        `/compare/${r.slug}`,
        [r.line, `Pick ${r.name} when ${r.when}`, `Pick Livoform when ${r.ourWhen}`, r.importExample ? `Livoform imports ${r.name} forms from a link like ${r.importExample}.` : "", ...rows, ...r.faqs.map((f) => `Q: ${f.q} A: ${f.a}`)].filter(Boolean).join("\n"),
      ),
    );
  }
  out.push(chunk("Who runs Livoform", "/contact", `${OPERATOR_LINE} Its website is ${OPERATOR.site}. The terms of service are governed by the laws of Virginia, USA.`));
  out.push(chunk("Security at Livoform", "/security", SECURITY.map((s) => `${s.title}: ${[...(s.paras ?? []), ...(s.bullets ?? [])].join(" ")}`).join("\n")));
  cache.set(core, out);
  return out;
}

/** The templates, for the template finder: a short line each. */
export function templateList(): { slug: string; name: string; line: string }[] {
  return TEMPLATES.map((t) => ({ slug: t.slug, name: t.name, line: `${t.name}${t.category ? ` (${t.category})` : ""}` }));
}

/** The chunks that best match a question (and the page it was asked on). */
export function retrieve(question: string, path: string | undefined, n = 5, core = false): Chunk[] {
  const all = chunks(core);
  const q = words(question);
  const df = new Map<string, number>();
  for (const w of new Set(q)) df.set(w, all.filter((c) => c.words.has(w)).length);
  const scored = all.map((c) => {
    let score = 0;
    for (const w of q) {
      if (!c.words.has(w)) continue;
      const idf = Math.log(1 + all.length / (1 + (df.get(w) ?? 0)));
      // A word in the page's title says more about the page than one in its text.
      score += c.titleWords.has(w) ? idf * 3 : idf;
    }
    if (path && c.href === path) score += 4;
    return { c, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((s) => s.c);
}

/** Templates whose names match the question, for the template finder. */
export function matchTemplates(question: string, n = 4) {
  const q = new Set(words(question));
  return templateList()
    .map((t) => ({ t, score: words(t.line).filter((w) => q.has(w)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.t);
}

/** Every page the assistant may link to: the chunks', the templates' and a few fixed ones. */
export function knownPaths(): Set<string> {
  return new Set([
    ...chunks().map((c) => c.href),
    ...TEMPLATES.map((t) => `/templates/${t.slug}`),
    "/",
    "/pricing",
    "/features",
    "/templates",
    "/integrations",
    "/compare",
    "/help",
    "/security",
    "/privacy",
    "/terms",
    "/dpa",
    "/contact",
    "/changelog",
    "/api-docs",
    "/signup",
  ]);
}
