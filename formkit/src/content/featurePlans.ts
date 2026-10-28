import { FEATURES, PLANS } from "../../convex/model/plans";
import { API_RATE } from "../../convex/model/apiAuth";
import { PER_ACCOUNT, PER_RECIPIENT } from "../../convex/model/mailCaps";

/**
 * Which plan includes what, for each feature page. The paid rows are the
 * app's own feature labels (convex/model/plans.ts), and the AI numbers are
 * the plans' own allowances, so the page can never disagree with checkout.
 * Only the free rows are written here; keep them true to the app.
 */

type FeatureKey = keyof typeof FEATURES;

export type PlanLadder = {
  free: string[];
  pro: string[];
  business: string[];
};

const { free, pro, business } = PLANS;
const label = (k: FeatureKey) => FEATURES[k].label;
const seat = "a seat each month";
/** Pro's allowance is the company's, whatever its size. */
const month = "each month";
/** The daily cap on emails to the people who answer, for an account's forms together. */
const mails = (p: keyof typeof PER_ACCOUNT) => `${PER_ACCOUNT[p].max.toLocaleString("en-GB")} emails to respondents a day`;
const oneAddress = `At most ${PER_RECIPIENT.max} a day to any one address`;

const LADDERS: Record<string, { free: string[]; pro: (FeatureKey | string)[]; business: (FeatureKey | string)[] }> = {
  "ai-form-builder": {
    free: [`${free.ai.builds} AI-built forms and ${free.ai.edits} AI edits a month`, "Build from a sentence", "Change anything by asking"],
    pro: [`${pro.ai.builds} builds and ${pro.ai.edits} edits, ${month}`, "ai.brief", "forms.helper"],
    business: [`${business.ai.builds} builds and ${business.ai.edits} edits, ${seat}`, "templates.shared"],
  },
  logic: {
    free: ["Skip, show and hide", "Groups of conditions", "The logic map and tester", "Describe a rule in words"],
    pro: ["logic.calc", "logic.advanced", "logic.hidden", "logic.piping", "logic.ai", `${pro.ai.responses} responses AI works on, ${month}`],
    business: [`${business.ai.responses} responses AI works on, ${seat}`],
  },
  quizzes: {
    free: [],
    pro: ["quiz", "logic.calc"],
    business: [],
  },
  "ai-replies": {
    free: [],
    pro: ["ai.reply", `${pro.ai.responses} responses AI works on, ${month}`],
    business: [`${business.ai.responses} responses AI works on, ${seat}`],
  },
  insights: {
    free: ["Views, starts and completions", "Drop-off by question", "Partial responses kept"],
    pro: ["ai.insights", "analytics.full", `${pro.ai.reports} insight reports, ${month}`],
    business: [`${business.ai.reports} insight reports, ${seat}`],
  },
  payments: {
    free: [],
    pro: ["payments", "Pay what you want, quantities, promotion codes and Stripe Tax", "logic.calc", "forms.redirect"],
    business: [],
  },
  integrations: {
    free: ["CSV, JSON and PDF export", `The API, ${API_RATE.free.max} requests a minute`, "AI assistants: Claude, ChatGPT and Cursor"],
    pro: ["connect.webhooks", "connect.slack", "connect.sheets", "connect.apps", "exports.xlsx", "exports.copy", "Summaries and AI insights through the API", `${API_RATE.paid.max} API requests a minute`],
    business: [],
  },
  "ai-assistants": {
    free: ["Claude, ChatGPT and Cursor, through the API", "Forms and responses shown in the chat", "Forms AI agents can fill in", `${API_RATE.free.max} API requests a minute`],
    pro: ["Summaries and AI insights through the API", `${API_RATE.paid.max} API requests a minute`],
    business: [],
  },
  builder: {
    free: ["Every question type, voice recording included", "Pages and page breaks", "Drag, duplicate, undo and redo", `${free.uploadMb} MB uploads`, `${free.collaborators} guests on each form`],
    pro: [`${pro.uploadMb} MB uploads`, "collaborators"],
    business: [`${business.uploadMb} MB uploads`, "templates.shared", "approvals"],
  },
  versions: {
    free: [`${free.historyDays} days of version history`, "Restore any version", "CSV, JSON and PDF export"],
    pro: ["A year of version history", "exports.xlsx", "exports.copy"],
    business: ["All of your version history"],
  },
  "custom-domains": {
    free: [],
    pro: ["domains", "email.domain", "brand.badge"],
    business: [],
  },
  branding: {
    free: ["Ten ready-made themes", "Your colours and logo", "livoform.com/your-name, or a link per company", "Embed on any site"],
    pro: ["domains", "brand.badge", "design.fonts", "design.css", "email.domain"],
    business: ["templates.shared"],
  },
  "livoform-ai": {
    free: ["Livoform AI on every screen", "Reads and acts on the page you have open", "Any language", `${free.ai.builds} AI-built forms and ${free.ai.edits} AI edits a month`],
    pro: ["forms.helper", `${pro.ai.builds} builds, ${pro.ai.edits} edits and ${pro.ai.responses} responses AI works on, ${month}`],
    business: [`${business.ai.builds} builds, ${business.ai.edits} edits and ${business.ai.responses} responses AI works on, ${seat}`],
  },
  "google-sheets": {
    free: ["CSV, JSON and PDF export"],
    pro: ["connect.sheets", "exports.xlsx"],
    business: [],
  },
  "notion-airtable-hubspot": {
    free: [],
    pro: ["connect.apps"],
    business: [],
  },
  "slack-discord-teams": {
    free: [],
    pro: ["connect.slack", "connect.webhooks"],
    business: [],
  },
  notifications: {
    free: ["An email for every response", "Routing by answer", "Push notifications", "Confirmations to respondents", mails("free"), oneAddress],
    pro: [mails("pro"), "email.domain", "exports.copy", "forms.reminders"],
    business: [mails("business")],
  },
  inbox: {
    free: ["Statuses, tags and assigning", "Comments and @mentions", "Saved views and bulk actions", "CSV, JSON and PDF export"],
    pro: ["Search by meaning", "exports.xlsx", "exports.copy"],
    business: [],
  },
  analytics: {
    free: ["Views, starts and completions", "Drop-off by question", "Every question summed up", "A weekly report"],
    pro: ["analytics.full", "ai.insights"],
    business: [],
  },
  teams: {
    free: ["Unlimited members, free", `${free.collaborators} guests on each form`, "Comments, @mentions and activity"],
    pro: ["collaborators"],
    business: ["approvals", "templates.shared", "audit", "retention", "sso"],
  },
  "import-forms": {
    free: ["Google Forms and Typeform, with no AI used", "Tally and Jotform, read by AI", "From an exported file"],
    pro: [],
    business: [],
  },
  "share-and-embed": {
    free: ["livoform.com/your-name", "Embed on any site", "QR codes", "Open and close on a date"],
    pro: ["domains", "brand.badge"],
    business: [],
  },
  "passkeys-two-factor": {
    free: ["Passkeys and Google sign-in", "Two-factor with an authenticator app", "New sign-in alerts and your sessions"],
    pro: [],
    business: ["sso"],
  },
  security: {
    free: ["Spam check and rate limits", "Passwords on forms", "Safe uploads and webhooks", mails("free"), `${API_RATE.free.max} API requests a minute`],
    pro: [mails("pro"), `${API_RATE.paid.max} API requests a minute`],
    business: [mails("business"), "audit", "retention", "sso"],
  },
  "file-uploads": {
    free: [`${free.uploadMb} MB a file`, "Signatures and voice recordings"],
    pro: [`${pro.uploadMb} MB a file`, "ai.transcribe"],
    business: [`${business.uploadMb} MB a file`, "retention"],
  },
};

const text = (x: FeatureKey | string) => (x in FEATURES ? label(x as FeatureKey) : x);

export function planLadder(slug: string): PlanLadder | null {
  const l = LADDERS[slug];
  if (!l) return null;
  return { free: l.free, pro: l.pro.map(text), business: l.business.map(text) };
}

export const LADDER_PRICES = {
  free: { name: free.name, price: "$0" },
  pro: { name: pro.name, price: `$${pro.price.month}` },
  business: { name: business.name, price: `$${business.price.month}` },
};
