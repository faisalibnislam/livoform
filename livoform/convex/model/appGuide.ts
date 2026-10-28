/**
 * Livoform's map, for Livoform AI: every place in the app it may send someone,
 * the buttons it may point at there, and how the common jobs are done.
 *
 * One source of truth. The prompt is written from it (guideText), the places
 * the model may name are its keys (GO_PLACES, GO_SPOTS), and what the model
 * sends back is checked against it and the person's own account (readGo)
 * before the app shows anything. Tests keep it in step with the app: every
 * place's page exists, every Settings tab is here, and every spot is marked
 * with data-ask-spot on the real button.
 *
 * Going somewhere only opens a page, perhaps switches company, and rings a
 * button. Nothing here can press one: deleting, inviting, paying and
 * publishing are always the person's own click, confirmed in the page.
 */

/** What a place belongs to: the whole account, the company being worked in, or one form. */
type Scope = "account" | "company" | "form";

type Place = {
  /** As the app's own words name it, for the button: "Settings → Company". */
  label: string;
  /** The page, with a ":form" for a form's own pages. */
  path: string;
  scope: Scope;
  /** What is there, for the model. */
  holds: string;
};

export const PLACES = {
  home: { label: "Dashboard", path: "/app", scope: "company", holds: "Recent forms, responses and activity." },
  forms: {
    label: "Forms",
    path: "/app/forms",
    scope: "company",
    holds:
      "Every form in the company, filtered by All, Drafts, Published, Closed, Archived, Deleted and Shared with you. Create form starts one. Each row has Edit, Preview, Share and a More actions menu: Duplicate, Save as template, Close or Reopen, Archive, Move to Deleted. The Deleted filter has Restore, Delete forever and Empty the bin.",
  },
  responses: {
    label: "Responses",
    path: "/app/responses",
    scope: "company",
    holds:
      "Every response across the company's forms: search, filters (which form, complete or partial, status, tag, assigned, time), saved views, Export Excel and Export CSV, and More downloads (JSON, PDFs). Tick rows for Set status, Export selection and Delete. Open one for Export, Mark unread, its status and Delete response.",
  },
  analytics: { label: "Analytics", path: "/app/analytics", scope: "company", holds: "Responses over time, completion funnel, question drop-off and form by form, for 7, 30 or 90 days; Export Excel and Export CSV." },
  templates: { label: "Templates", path: "/app/templates", scope: "company", holds: "Ready-made forms: search, categories, Preview and Use template; Your templates." },
  "form.build": {
    label: "the form's Build tab",
    path: "/app/forms/:form",
    scope: "form",
    holds:
      "Questions and pages. The header above every tab has the form's name (click it to rename), the publish button (Publish, Publish changes, Live or Reopen) and a More form actions menu beside it: Publishing and status, Version history, Preview, Comments, Share (link, QR code, embed), Collaborators (invite a guest to this form), Save as template, Close this form or Reopen this form.",
  },
  "form.design": { label: "the form's Design tab", path: "/app/forms/:form?tab=design", scope: "form", holds: "Theme, Colors, Type, Layout, Branding and CSS." },
  "form.logic": {
    label: "the form's Logic tab",
    path: "/app/forms/:form?tab=logic",
    scope: "form",
    holds: "Conditional logic (show, hide, jump), Describe a rule, Endings and Calculations.",
  },
  "form.responses": { label: "the form's Responses tab", path: "/app/forms/:form?tab=responses", scope: "form", holds: "This form's responses, with the same tools as Responses." },
  "form.analytics": { label: "the form's Analytics tab", path: "/app/forms/:form?tab=analytics", scope: "form", holds: "This form's views, completion and drop-off." },
  "form.settings": {
    label: "the form's Settings tab",
    path: "/app/forms/:form?tab=settings",
    scope: "form",
    holds:
      "Sections down the side: General (owner, links, language, form name, Published under to move it to another company), Responses (limits and closing), Submission, Security (password and spam), Quiz, Notifications, AI, Email log, Connections, Payments. Delete form sits at the bottom of every section.",
  },
  "form.connections": {
    label: "the form's Connections",
    path: "/app/forms/:form?tab=settings&section=connections",
    scope: "form",
    holds:
      "Send each new response somewhere: Google Sheets (sign in, then Make the spreadsheet), Google Sheets by link, Notion, Airtable, HubSpot, Slack, Discord, Microsoft Teams and Webhook. On any paid plan. There is no Zapier or Make app: use a webhook.",
  },
  "form.notifications": {
    label: "the form's Notifications",
    path: "/app/forms/:form?tab=settings&section=notifications",
    scope: "form",
    holds: "Emails about this form's responses to you (Tell me about a response) and confirmation emails to the people who answer.",
  },
  "form.payments": { label: "the form's Payments", path: "/app/forms/:form?tab=settings&section=payments", scope: "form", holds: "Take a payment with Stripe: Connect Stripe, then Start taking payments. On any paid plan." },
  "settings.account": {
    label: "Settings → Account",
    path: "/app/settings",
    scope: "account",
    holds:
      "Profile, Password (Update password), Security (two-factor, recovery codes, sign-in alerts, sessions, Delete account), and Passkeys (Add a passkey).",
  },
  "settings.company": {
    label: "Settings → Company",
    path: "/app/settings?tab=company",
    scope: "company",
    holds:
      "The company being worked in: logos, its livoform.com link, Company details (name, legal name, address and more) with Save company and Delete company (owner only), Brand defaults, Custom domains, and Your companies: every company with Open, and Create a company.",
  },
  "settings.team": {
    label: "Settings → Members",
    path: "/app/settings?tab=team",
    scope: "company",
    holds:
      "Who works in this company: Email addresses and a Role (Admin, Editor, Viewer), then Invite; each member's role; Remove. Owners and admins only. Approvals before publishing on Business.",
  },
  "settings.plan": {
    label: "Settings → Plan",
    path: "/app/settings?tab=plan",
    scope: "company",
    holds:
      "The company's plan: Invoices and billing, Auto-renew, Cancel plan; the plans to upgrade, switch or move to Free; AI this month with credit packs. Owners and admins only.",
  },
  "settings.general": { label: "Settings → Preferences", path: "/app/settings?tab=general", scope: "account", holds: "Appearance (light or dark) and form building with AI." },
  "settings.members": {
    label: "Settings → Guests",
    path: "/app/settings?tab=members",
    scope: "account",
    holds:
      "People you share single forms with (Remove everywhere), Pending invitations (Resend, Revoke), what each role can do, and Forms shared with you. Guests are invited from a form's Collaborators.",
  },
  "settings.notifications": {
    label: "Settings → Notifications",
    path: "/app/settings?tab=notifications",
    scope: "account",
    holds: "Email me about (every form or one), In the app, push notifications, and Send from your own domain (on any paid plan).",
  },
  "settings.exports": {
    label: "Settings → Exports",
    path: "/app/settings?tab=exports",
    scope: "company",
    holds: "Export responses (which form, date range) with Download Excel, Download CSV or Email it; Email a copy; What Livoform has sent; Recent exports.",
  },
  "settings.developers": {
    label: "Settings → Developers",
    path: "/app/settings?tab=developers",
    scope: "company",
    holds: "API keys (Create key, Revoke), Use Livoform from an AI assistant, and Connected apps (Disconnect).",
  },
  "settings.controls": {
    label: "Settings → Controls",
    path: "/app/settings?tab=controls",
    scope: "company",
    holds: "Audit log, Data retention, Single sign-on, and Paperwork and support.",
  },
} satisfies Record<string, Place>;

export type PlaceId = keyof typeof PLACES;

type Spot = {
  place: PlaceId;
  /** The button's own words, for "Points at …". */
  label: string;
  /** Only there when the person owns the company. */
  owner?: true;
};

/**
 * Buttons Livoform AI can point at. Each id is on its element in the app as
 * data-ask-spot="<id>".
 */
export const SPOTS = {
  "forms.create": { place: "forms", label: "Create form" },
  "form.publish": { place: "form.build", label: "the publish button" },
  "form.more": { place: "form.build", label: "More form actions" },
  "form.delete": { place: "form.settings", label: "Delete form" },
  "form.connections": { place: "form.connections", label: "Connections" },
  "company.delete": { place: "settings.company", label: "Delete company", owner: true },
  "company.create": { place: "settings.company", label: "Create a company" },
  "company.details": { place: "settings.company", label: "Company details" },
  "company.link": { place: "settings.company", label: "the company's Livoform link" },
  "company.domains": { place: "settings.company", label: "Custom domains" },
  "team.invite": { place: "settings.team", label: "Invite" },
  "plan.change": { place: "settings.plan", label: "the plans" },
  "plan.credits": { place: "settings.plan", label: "AI this month" },
  "exports.export": { place: "settings.exports", label: "Export responses" },
  "developers.keys": { place: "settings.developers", label: "API keys" },
  "account.delete": { place: "settings.account", label: "Delete account" },
} satisfies Record<string, Spot>;

export type SpotId = keyof typeof SPOTS;

export const GO_PLACES = Object.keys(PLACES) as PlaceId[];
export const GO_SPOTS = Object.keys(SPOTS) as SpotId[];

/**
 * How the common jobs are done: the steps as the app has them. The model
 * answers from these, in the person's own words and language.
 */
export const HOW_TO: { job: string; how: string }[] = [
  {
    job: "Delete a company",
    how: "Only its owner can, and a personal company can't be deleted. Open the company (Settings → Company, Your companies, Open), then Delete company under Company details, type the company's name in the dialog and press Delete company. Its forms move to the owner's own company, its members lose access, and its link is released. A company on a paid plan cancels the plan under Settings → Plan first. Spot: company.delete.",
  },
  { job: "Create a company", how: "Settings → Company, Your companies, Create a company, type its name, Create company. It is free, and the app switches to it. Spot: company.create." },
  { job: "Switch company", how: "The company menu in the header (Your companies), or Settings → Company, Your companies, Open." },
  { job: "Rename a company or change its details", how: "Open the company, Settings → Company, Company details, change the name or details, Save company. Owners and admins only. Spot: company.details." },
  { job: "Claim a livoform.com link", how: "Settings → Company, the Livoform link panel, type the name, Claim link. Spot: company.link." },
  {
    job: "Use a custom domain",
    how: "Settings → Company, Custom domains, type the domain (like forms.acme.com), Add domain, then add the DNS records it shows at your domain's provider and Check again. On any paid plan. Spot: company.domains.",
  },
  { job: "Send emails from your own domain", how: "Settings → Notifications, Send from your own domain, add the address and domain, then the DNS records. On any paid plan." },
  {
    job: "Invite someone to the company",
    how: "Settings → Members, type their email addresses (separate several with commas), pick a role (Admin, Editor or Viewer), Invite. Owners and admins only. On Business each member is a seat. To share one form for free instead, use that form's More form actions, Collaborators (they become a guest). Spot: team.invite.",
  },
  { job: "Change a member's role or remove a member", how: "Settings → Members, find them in the list, change the Role or press Remove. Owners and admins only." },
  { job: "Share one form with a guest", how: "Open the form, More form actions, Collaborators, type their email, pick Editor, Commenter or Viewer, Send invitation. Only the form's owner. Free allows 3 guests. Spot: form.more." },
  { job: "Publish or unpublish a form", how: "Open the form, press the publish button in the header (Publish, or Publish changes), then Publish form. To unpublish, press Live, then Unpublish and confirm. Spot: form.publish." },
  { job: "Share a form's link, QR code or embed it", how: "Open the form, More form actions, Share: Link (Copy), QR code (Download QR) or Embed (Inline, Popup or Full screen, Copy embed code). The Forms list's Share icon opens it too. Spot: form.more." },
  { job: "Rename a form", how: "Open the form and click its name in the header, type, then press Enter." },
  { job: "Duplicate a form", how: "Forms, the form's More actions menu, Duplicate." },
  { job: "Close a form or schedule it", how: "Open the form, More form actions, Close this form: Close now, or rules to open or close on a date or after a number of responses. Also in the form's Settings tab, Responses section. Spot: form.more." },
  {
    job: "Delete a form",
    how: "Open the form, Settings tab, Delete form at the bottom, then Move to Deleted. Or Forms, More actions, Move to Deleted. It stays in the Deleted filter for 60 days, where Restore brings it back and Delete forever removes it now. Spot: form.delete.",
  },
  { job: "Move a form to another company", how: "Open the form, Settings tab, General, Published under, pick the company." },
  {
    job: "Connect Google Sheets",
    how: "Open the form, Settings tab, Connections, Google Sheets, sign in to Google in the tab that opens, then Make the spreadsheet; new responses are added as rows. Google Sheets by link works without signing in. On any paid plan. From a form's responses, the Google Sheets button goes there too. Spot: form.connections.",
  },
  { job: "Connect Slack, Discord, Teams, Notion, Airtable, HubSpot or a webhook", how: "Open the form, Settings tab, Connections, pick the app and follow its steps. On any paid plan. Zapier and Make: use a Webhook. Spot: form.connections." },
  { job: "Take payments", how: "Open the form, Settings tab, Payments, Connect Stripe, then Start taking payments. On any paid plan." },
  { job: "Get emailed about new responses", how: "One form: open it, Settings tab, Notifications. Every form: Settings → Notifications, Email me about." },
  { job: "Change plan, upgrade or cancel", how: "Settings → Plan: Upgrade to or Switch to a plan, Invoices and billing, or Cancel plan. Owners and admins only. Spot: plan.change." },
  { job: "Buy AI credits", how: "Settings → Plan, AI this month, pick a credit pack. Credits last a year. Not on Core, which has no AI. Spot: plan.credits." },
  { job: "Export responses", how: "Settings → Exports, Export responses, pick the form and dates, Download Excel, Download CSV or Email it. Responses and a form's Responses tab have Export Excel and Export CSV too. Excel is on any paid plan. Spot: exports.export." },
  { job: "Delete a response", how: "Responses (or the form's Responses tab), open it, Delete response, then confirm. It stays in Recently deleted for 30 days." },
  { job: "Create an API key", how: "Settings → Developers, API keys, name it, tick what it may do, Create key. The key shows once: copy it then. Spot: developers.keys." },
  { job: "Delete your account", how: "Settings → Account, Security, Delete account, type delete to confirm, Delete my account. Kept for 30 days, then gone. Spot: account.delete." },
  { job: "Change your password, turn on two-factor or add a passkey", how: "Settings → Account: Password (Update password), Security (Two-factor authentication), Passkeys (Add a passkey)." },
  { job: "Change which emails you get", how: "Settings → Notifications, Email me about." },
  { job: "Switch between light and dark", how: "Settings → Preferences, Appearance." },
];

/** The map as the model reads it. */
export function guideText() {
  const places = (Object.entries(PLACES) as [PlaceId, Place][])
    .map(([id, p]) => `- ${id} (${p.label}${p.scope === "form" ? ", needs a form id" : p.scope === "company" ? ", a company's: takes a company key to switch to" : ""}): ${p.holds}`)
    .join("\n");
  const spots = (Object.entries(SPOTS) as [SpotId, Spot][])
    .map(([id, s]) => `- ${id}: "${s.label}" on ${s.place}${s.owner ? ", only when they own the company" : ""}`)
    .join("\n");
  const jobs = HOW_TO.map((j) => `- ${j.job}: ${j.how}`).join("\n");
  return `Livoform's map. This is everything you may name: never a page, tab, menu or button that is not in it.
Places (id, name, what is there):
${places}
Buttons you can point at (spot id, the button, where):
${spots}
How things are done:
${jobs}`;
}

/* ------------------------------------------------------------------ */
/* What comes back                                                      */

/** The account as the helper sees it (ai.account). */
export type Account = {
  /** The company being worked in, by key. */
  current: string;
  role: string;
  companies: { key: string; name: string; personal: boolean; role: string; plan: string; canDelete: boolean; open: boolean }[];
  forms: { id: string; title: string; status: string; responses: number }[];
  members: { name: string; role: string; pending: boolean }[];
};

/** An answer to tap, sent as if typed. */
export type Choice = { label: string; send: string };

/** A place to open, checked against the map and the account. */
export type Go = {
  place: PlaceId;
  /** "Open Settings → Company for Involets". */
  label: string;
  href: string;
  /** The company to switch to first, by key. */
  company?: string;
  spot?: SpotId;
  /** "Delete company". */
  spotLabel?: string;
};

const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[*_#`]/g, "").replace(/\s+/g, " ").trim().slice(0, max) : "";

/**
 * The steps, choices and places in a model's reply, kept only where they are
 * real: a place on the map, a company or form in this account, a button that
 * is on that place and there for this person. Anything else is dropped.
 */
export function readGo(raw: { steps?: unknown; choices?: unknown; go?: unknown }, account: Account): { steps: string[]; choices: Choice[]; go: Go[] } {
  const steps = (Array.isArray(raw.steps) ? raw.steps : [])
    .map((s) => text(s, 240).replace(/^(step\s*)?\d+[.):]\s*/i, ""))
    .filter(Boolean)
    .slice(0, 8);

  const seen = new Set<string>();
  const choices: Choice[] = [];
  for (const c of Array.isArray(raw.choices) ? raw.choices : []) {
    const label = text((c as Choice)?.label, 60);
    const send = text((c as Choice)?.send, 200) || label;
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    choices.push({ label, send });
    if (choices.length === 6) break;
  }

  const go: Go[] = [];
  for (const g of Array.isArray(raw.go) ? raw.go : []) {
    const r = (g ?? {}) as { place?: unknown; company?: unknown; form?: unknown; spot?: unknown };
    const place = String(r.place) as PlaceId;
    if (!Object.prototype.hasOwnProperty.call(PLACES, place)) continue;
    const p: Place = PLACES[place];
    let href = p.path;
    let label = `Open ${p.label}`;
    let company: Account["companies"][number] | undefined;
    if (p.scope === "form") {
      const form = account.forms.find((f) => f.id === r.form);
      if (!form) continue;
      href = href.replace(":form", form.id);
      label = `Open ${p.label.replace(/^the form's/, `${form.title}'s`)}`;
    }
    if (p.scope === "company" && typeof r.company === "string" && r.company) {
      company = account.companies.find((c) => c.key === r.company);
      if (!company) continue;
      label += ` for ${company.name}`;
    }
    const target = company ?? account.companies.find((c) => c.key === account.current);
    let spot: SpotId | undefined;
    if (typeof r.spot === "string" && Object.prototype.hasOwnProperty.call(SPOTS, r.spot)) {
      const s: Spot = SPOTS[r.spot as SpotId];
      // A button on another page, or one this person won't see there, is left out.
      if (s.place === place && (!s.owner || target?.canDelete)) spot = r.spot as SpotId;
    }
    const key = `${href}|${company?.key ?? ""}|${spot ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    go.push({
      place,
      label,
      href,
      ...(company && !company.open ? { company: company.key } : {}),
      ...(spot ? { spot, spotLabel: SPOTS[spot].label } : {}),
    });
    if (go.length === 3) break;
  }
  return { steps, choices, go };
}
