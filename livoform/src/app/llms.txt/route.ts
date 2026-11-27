import { FEATURE_PAGES, USE_CASES } from "@/content/features";
import { INTEGRATION_PAGES } from "@/content/integrations";
import { GUIDE_PAGES } from "@/content/guides";
import { HELP_CATEGORIES } from "@/content/help";
import { PAIRS, RIVALS, ROUNDUPS, pairSlug } from "@/content/compare";
import { TEMPLATES } from "@/content/templates";
import { OPERATOR, OPERATOR_LINE } from "@/lib/operator";
import { SITE_URL } from "@/lib/site";
import { coreOnSale } from "@/lib/onSale";
import { planText } from "@/lib/planCopy";
import { PLANS } from "../../../convex/model/plans";
import { API_RATE } from "../../../convex/model/apiAuth";
import { KIT_NAME, KIT_PATH } from "@/content/onboardingKit";
import { PER_ACCOUNT, PER_RECIPIENT } from "../../../convex/model/mailCaps";

/**
 * /llms.txt: a plain map of the site for AI assistants and answer engines,
 * in the llmstxt.org shape. Built from the same content as the pages, so it
 * never says something the site does not, plan names included: they follow
 * whether Core is on sale (src/lib/planCopy.ts), checked every few minutes.
 */
export const revalidate = 300;

const { free, core, pro, business } = PLANS;
const n = (x: number) => x.toLocaleString("en-GB");

export async function GET() {
  const onSale = await coreOnSale();
  const link = (title: string, path: string, note?: string) => `- [${title}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;
  const lines = [
    "# Livoform",
    "",
    `> Livoform is an online form builder. Build a form by describing it to the AI or with a drag-and-drop builder, add conditional and AI logic, take payments, and have AI write a personal reply to every response. Free for unlimited forms, responses and members; {core:Core is $${core.price.month} a month for the whole company with no AI, |}Pro is $${pro.price.month} a month for the whole company and Business $${business.price.month} a seat a month.`,
    "",
    `${OPERATOR_LINE} Website: ${OPERATOR.url}`,
    "",
    `Livoform AI sits in the corner of every screen in the app: it reads the page you have open, answers about it, and acts on it (views, filters, exports and moving between pages at once; anything that changes data waits for Confirm). It chats in any language, can answer questions across your forms, and builds forms with matrix, ranking and NPS questions, hidden fields, content blocks, logic that jumps ahead or to one of several endings, scoring and quizzes. It uses Google's Gemini models.`,
    "",
    `The free plan includes every question type (voice recording included), logic, themes, a livoform.com link, embeds, partial responses, undo and redo, imports from Google Forms, Typeform, Tally and Jotform, CSV, JSON and PDF export, passkeys, two-factor and Google sign-in, push notifications, a spam check (Cloudflare Turnstile, with a puzzle the browser solves itself when Turnstile can't run, and no tick box), the API (${API_RATE.free.max} requests a minute) and AI assistants (an MCP server at livoform.com/api/mcp, with form and response views in the chat), forms AI agents can fill in when the owner allows it (livoform.com/api/agent/forms/{slug}), and AI for ${free.ai.builds} new forms and ${free.ai.edits} edits a month. {core:Core adds, with no AI at all,|Pro adds} a custom domain, connections (signed webhooks to public https addresses, Slack, Discord, Microsoft Teams, Google Sheets, Notion, Airtable, HubSpot; any automation tool's webhook trigger can catch the webhooks), payments with your own Stripe (paid before the answers are sent: fixed, calculated or pay what you want, quantities, promotion codes, Stripe Tax), quizzes, calculations{core: and ${API_RATE.paid.max} API requests a minute. Pro adds Livoform AI and|,} AI replies, AI logic, AI insights, Livoform AI answering people's questions on live forms (off by default){core:.|, and ${API_RATE.paid.max} API requests a minute.} Business adds shared templates, approvals, an audit log, data retention and sign-in with your company's Google Workspace.`,
    "",
    `Limits: uploads up to ${free.uploadMb} MB a file on Free, ${pro.uploadMb} MB on {core:Core and |}Pro and ${business.uploadMb} MB on Business. Emails to respondents: ${n(PER_ACCOUNT.free.max)} a day for an account's forms on Free, {core:${n(PER_ACCOUNT.core.max)} on Core, |}${n(PER_ACCOUNT.pro.max)} on Pro and ${n(PER_ACCOUNT.business.max)} on Business, and at most ${PER_RECIPIENT.max} a day to any one address. Data is stored in the United States.`,
    "",
    "## Product",
    link("Pricing", "/pricing", "plans, seats, AI allowances and credits"),
    link("Features", "/features", "every feature, each with a live demo"),
    ...FEATURE_PAGES.map((f) => link(f.name, `/features/${f.slug}`, `${f.meta} (${f.plan})`)),
    "",
    "## Integrations",
    link("Integrations", "/integrations"),
    ...INTEGRATION_PAGES.map((p) => link(p.name, `/integrations/${p.slug}`, `${p.meta} (${p.plan})`)),
    "",
    "## Guides",
    link("Guides", "/guides"),
    ...GUIDE_PAGES.map((g) => link(g.name, `/guides/${g.slug}`, g.meta)),
    "",
    "## Use cases",
    ...USE_CASES.map((u) => link(u.name, `/use-cases/${u.slug}`, u.meta)),
    "",
    "## Templates",
    link(`All ${TEMPLATES.length} templates`, "/templates"),
    link(KIT_NAME, KIT_PATH, "free templates for each stage of a client project, from inquiry to a signed handover, with when to send each and what to do with the answers"),
    ...TEMPLATES.map((t) => link(t.name, `/templates/${t.slug}`, t.meta)),
    "",
    "## Comparisons",
    link("Compare form builders", "/compare"),
    ...RIVALS.map((r) => link(`${r.name} alternative: Livoform vs ${r.name}`, `/compare/${r.slug}`)),
    ...ROUNDUPS.map((r) => link(r.seo, `/alternatives/${r.slug}`, r.meta)),
    ...PAIRS.map((p) => link(p.seo, `/compare/${pairSlug(p)}`, p.meta)),
    link("Free AI form generator", "/ai-form-generator"),
    "",
    "## Help",
    link("Help center", "/help"),
    ...HELP_CATEGORIES.flatMap((c) => c.articles.map((a) => link(a.title, `/help/${a.id}`, a.summary))),
    "",
    "## Optional",
    link("API docs", "/api-docs", "the REST API (every plan, rate limited per account), MCP, webhook signatures and deliveries"),
    link("Security", "/security"),
    link("Changelog", "/changelog"),
    link("Privacy", "/privacy"),
    link("Terms", "/terms"),
  ];
  return new Response(lines.map((l) => planText(l, onSale)).join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
