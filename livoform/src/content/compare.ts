/**
 * The comparisons with other form builders.
 *
 * Standing rule: competitors are named only here, with no logos, brand colours,
 * screenshots or claims we cannot back up. Every row is sourced to each
 * product's own pricing page, help centre or developer docs as of October
 * 2026 (the free plan unless the row says otherwise), and a dash means
 * "offered but narrower". A row we could not confirm is left out.
 */

export const COMPARE_ASOF = "October 2026";

export type CellKind = "yes" | "part" | "no";
export type Cell = { kind: CellKind; note: string };

/** Column order: Google Forms, Typeform, Livoform. */
export type CompareRow = { label: string; cells: [Cell, Cell, Cell] };

const y = (note: string): Cell => ({ kind: "yes", note });
const p = (note: string): Cell => ({ kind: "part", note });
const n = (note: string): Cell => ({ kind: "no", note });

export const COLUMNS = ["Google Forms", "Typeform", "Livoform"] as const;

export const COMPARE_ROWS: CompareRow[] = [
  {
    label: "Unlimited forms and responses",
    cells: [y("Included"), p("Capped per month"), y("Included")],
  },
  {
    label: "Conditional logic",
    cells: [y("Section skipping"), y("Logic jumps"), y("Skip, show, hide")],
  },
  {
    label: "Your own colours, type and logo",
    cells: [p("Colour and header"), y("Themes"), y("Full theme editor")],
  },
  {
    label: "Publish under your own link",
    cells: [n("Shared domain"), p("Paid plans"), y("Personal and company handles")],
  },
  {
    label: "One question at a time",
    cells: [n("Page-based"), y("Conversational"), y("Classic or conversational")],
  },
  {
    label: "Partial responses kept",
    cells: [n("Submitted only"), y("Partials shown"), y("On every plan")],
  },
  {
    label: "Drop-off by question",
    cells: [n("Summary charts"), y("Completion reporting"), y("Per question, every plan")],
  },
  {
    label: "Version history with restore",
    cells: [n("Not offered"), n("Not offered"), y("30 days of publishes")],
  },
  {
    label: "CSV and spreadsheet export",
    cells: [y("Sheets and CSV"), y("CSV and XLSX"), y("CSV, JSON and PDF; Excel on {plan:exports.xlsx}")],
  },
  {
    label: "Collaborators on the free tier",
    cells: [y("Editors"), p("Paid seats"), y("Three per form, unlimited on {plan:collaborators}")],
  },
  {
    label: "Works in Claude and ChatGPT (MCP)",
    cells: [n("Not offered"), y("MCP server"), y("Every plan, with in-chat views")],
  },
];

export type Rival = {
  slug: string;
  /** When this page last changed (YYYY-MM-DD), for the sitemap. */
  updated?: string;
  name: string;
  /** Which column of COMPARE_ROWS this product occupies, for the two on the hub table. */
  column?: 0 | 1;
  /**
   * The rest have their own rows: only what we could check on their pricing
   * page, set against Livoform's free plan unless the label says otherwise.
   */
  rows?: { label: string; them: Cell; us: Cell }[];
  /** Livoform imports this product's forms from a link: what such a link looks like. */
  importExample?: string;
  line: string;
  meta: string;
  /** "Pick <them> when …" */
  when: string;
  /** "Pick Livoform when …" */
  ourWhen: string;
  faqs: { q: string; a: string }[];
};

export const RIVALS: Rival[] = [
  {
    slug: "google-forms",
    importExample: "https://docs.google.com/forms/d/e/…/viewform",
    name: "Google Forms",
    column: 0,
    line: "Fast, familiar and practical. If you have a Google account you already have it, and for straightforward internal collection that is often the whole argument.",
    meta: "Livoform compared with Google Forms on the free tier: branding, conditional logic, partial responses, analytics and publishing under your own link.",
    when: "the form is internal, the look does not matter, and you want the answers in a spreadsheet in the next five minutes.",
    ourWhen:
      "the form goes to a client and carries your name, or you need to know which question people stop on.",
    faqs: [
      {
        q: "Is Livoform a replacement for Google Forms?",
        a: "For client-facing work, yes. For a quick internal poll, Google Forms is genuinely hard to beat on speed. You are already signed in.",
      },
      {
        q: "Can I move my existing forms across?",
        a: "Yes. Paste the form’s link on this page and Livoform imports it as a draft you can edit.",
      },
      {
        q: "Does Livoform export to Sheets?",
        a: "Livoform exports CSV, which Sheets opens directly. On {plan:connect.sheets}, new responses also flow into a Google Sheet as they arrive.",
      },
      {
        q: "Which one is better for a long form?",
        a: "Both support pages. On every plan, Livoform keeps partial responses and shows you the question people abandon on, which matters more the longer the form gets.",
      },
    ],
  },
  {
    slug: "typeform",
    importExample: "https://yourname.typeform.com/to/…",
    name: "Typeform",
    column: 1,
    line: "Conversation-led forms with a polished respondent experience. It made one-question-at-a-time the default expectation for a considered form.",
    meta: "Livoform compared with Typeform on the free tier: response limits, conversational mode, branding, custom links, version history and collaborator cost.",
    when: "the conversational format is the point and you are happy within the free tier response cap.",
    ourWhen:
      "you need unlimited responses, your own link, or several people working on the form without paying per seat.",
    faqs: [
      {
        q: "Does Livoform do one question at a time?",
        a: "Yes. Conversational mode presents one question per screen with a sticky submit; classic mode puts everything on one page. It is a setting on the form.",
      },
      {
        q: "What about response limits?",
        a: "Livoform does not cap responses. Typeform's free tier does. Check their current figure, as it changes.",
      },
      {
        q: "Can I publish under my own domain?",
        a: "Livoform gives you livoform.com/your-name/your-form free. A fully custom domain, like forms.acme.com, is on Livoform {plan:domains}, from {price:domains} a month; neither product offers one on a free tier.",
      },
      {
        q: "How many people can work on a form?",
        a: "Three guests per form on Livoform's free plan, as Editor, Commenter or Viewer, plus unlimited members in each company. {plans:collaborators} allow unlimited guests.",
      },
    ],
  },
  {
    slug: "jotform",
    importExample: "https://form.jotform.com/…",
    updated: "2026-10-15",
    name: "Jotform",
    line: "A huge form builder with thousands of templates, widgets and integrations. It has been around for years and covers almost every kind of form.",
    meta: "Livoform compared with Jotform on the free plan: form and submission limits, logic, AI building, collaborators and publishing under your own link.",
    when: "you need a very specific widget or integration from its large catalogue and a few forms with modest traffic will do.",
    ourWhen: "you need more than five forms or a hundred answers a month without paying, or a team working on the same forms.",
    rows: [
      { label: "Forms and responses", them: p("5 forms, 100 submissions a month"), us: y("Unlimited") },
      { label: "Conditional logic", them: y("Conditions"), us: y("Skip, show, hide") },
      { label: "Build a form with AI", them: y("AI form builder"), us: y("3 builds and 10 edits a month") },
      { label: "Publish under your own link", them: n("Shared domain"), us: y("livoform.com/your-name/your-form") },
      { label: "People working on a form", them: p("One user on Starter"), us: y("Unlimited members, 3 guests per form") },
      { label: "Take payments", them: y("10 payments a month free"), us: p("{plan:payments}, with your own Stripe") },
      { label: "Price of the first paid plan", them: p("Bronze, $39 a month"), us: y("{plan:core}, {price:core} a month") },
      { label: "Works in Claude and ChatGPT (MCP)", them: y("All plans, with in-chat views"), us: y("Every plan, with in-chat views") },
      { label: "Sign in with a passkey", them: n("Not offered"), us: y("Every plan") },
      { label: "Responses as JSON", them: p("Through the API"), us: y("A download, or the API") },
      { label: "Many responses as PDFs", them: y("Emailed zip"), us: y("Zip or one PDF, in any language (non-Latin scripts as page images)") },
    ],
    faqs: [
      {
        q: "Is Livoform as big as Jotform?",
        a: "No. Jotform has far more widgets, templates and integrations. Livoform covers the forms most teams run and keeps the builder simpler.",
      },
      {
        q: "Why does the response limit matter?",
        a: "Jotform's free Starter plan allows 100 submissions a month across 5 active forms. Livoform's free plan has no cap on forms or responses.",
      },
      {
        q: "Can I take payments on the free plan?",
        a: "Not on Livoform. Payments through your own Stripe account are on {plan:payments}. Jotform lets you take a small number of payments on its free plan.",
      },
      {
        q: "Can I move my Jotform forms across?",
        a: "Yes. Paste the form’s link on this page and Livoform imports it as a draft you can edit.",
      },
    ],
  },
  {
    slug: "tally",
    importExample: "https://tally.so/r/…",
    updated: "2026-10-15",
    name: "Tally",
    line: "A generous free form builder that feels like writing a document. Type your questions and it becomes a form.",
    meta: "Livoform compared with Tally on the free plan: logic, partial responses, drop-off analytics, collaborators, version history and your own link.",
    when: "you work alone, you like the document-style editor, and you want many integrations on the free plan.",
    ourWhen: "several people work on your forms, or you want partial responses, drop-off by question and version history without paying.",
    rows: [
      { label: "Unlimited forms and responses", them: y("Within fair use"), us: y("Included") },
      { label: "Conditional logic", them: y("Logic and calculations"), us: y("Skip, show, hide; calculations on {plan:logic.calc}") },
      { label: "Partial responses kept", them: n("Pro"), us: y("On every plan") },
      { label: "Drop-off by question", them: n("Pro"), us: y("On every plan") },
      { label: "Version history with restore", them: n("Pro"), us: y("30 days on Free") },
      { label: "People working on a form", them: n("Pro"), us: y("Unlimited members, 3 guests per form") },
      { label: "Sheets, Notion, Airtable and webhooks", them: y("On the free plan"), us: p("{plan:connect.sheets}") },
      { label: "Publish under your own link", them: n("Custom domain on Pro"), us: y("livoform.com/your-name/your-form") },
      { label: "Works in Claude and ChatGPT (MCP)", them: y("Free on all plans, in beta"), us: y("Every plan, with in-chat views") },
      { label: "Responses as JSON", them: p("Through the API"), us: y("A download, or the API") },
    ],
    faqs: [
      {
        q: "Tally is free too. Why switch?",
        a: "If you work alone and your forms are simple, you may not need to. Livoform's free plan adds things that need Tally Pro: partial responses, drop-off by question, version history and people working together.",
      },
      {
        q: "Which one has more integrations for free?",
        a: "Tally. It connects to Google Sheets, Notion, Airtable, Zapier, Make and webhooks on its free plan. On Livoform, Google Sheets, Slack, Discord, Teams, Notion, Airtable, HubSpot and webhooks are on {plan:connect.webhooks}, and any automation tool's webhook trigger can catch those webhooks.",
      },
      {
        q: "How do the paid plans compare?",
        a: "Tally Pro is $24 a month. Livoform {plan:core} is {price:core} a month for the whole company, however many members it has, so it costs less on Livoform at any size.",
      },
      {
        q: "Does Livoform build forms with AI?",
        a: "Yes. Describe the form and Livoform writes the questions. The free plan includes 3 builds and 10 edits a month, and {plan:ai.brief} can also build from a brief or a document.",
      },
    ],
  },
  {
    slug: "fillout",
    updated: "2026-10-15",
    name: "Fillout",
    line: "A capable form builder with a generous free response limit and strong ties to Airtable, Notion and other databases.",
    meta: "Livoform compared with Fillout on the free plan: response limits, logic, partial responses, collaborators and custom domains.",
    when: "your forms read from or write to Airtable or Notion and a thousand responses a month is enough.",
    ourWhen: "you want unlimited responses, partial responses on the free plan, and a custom domain without the top plan.",
    rows: [
      { label: "Responses", them: p("1,000 a month"), us: y("Unlimited") },
      { label: "Conditional logic", them: y("Included"), us: y("Skip, show, hide") },
      { label: "People working on a form", them: y("Unlimited seats"), us: y("Unlimited members, 3 guests per form") },
      { label: "Partial responses kept", them: n("Paid plans"), us: y("On every plan") },
      { label: "Publish under your own link", them: n("Shared domain"), us: y("livoform.com/your-name/your-form") },
      { label: "Custom domain", them: p("Business plan, $75 a month"), us: p("{plan:domains}, {price:domains} a month") },
      { label: "Works in Claude and ChatGPT (MCP)", them: n("Not offered for forms"), us: y("Every plan") },
      { label: "Pay what you want", them: y("Included"), us: p("{plan:payments}, with a minimum") },
      { label: "Tax worked out for you", them: n("No automatic VAT"), us: p("Stripe Tax, on {plan:payments}") },
    ],
    faqs: [
      {
        q: "Which is better with Airtable or Notion?",
        a: "Fillout. It is built around those tools. Livoform connects to Notion, Airtable, HubSpot, Google Sheets and Slack on {plan:connect.apps}, and to anything else through signed webhooks.",
      },
      {
        q: "What happens after 1,000 responses?",
        a: "On Fillout's free plan, that is the monthly limit. Livoform does not cap responses on any plan.",
      },
      {
        q: "Can I use my own domain?",
        a: "On Livoform, a domain like forms.acme.com is on {plan:domains}, from {price:domains} a month. On Fillout, custom domains are on the Business plan.",
      },
      {
        q: "Does Livoform do one question at a time?",
        a: "Yes. Conversational mode shows one question per screen, and classic mode shows the whole page. It is a setting on each form.",
      },
    ],
  },
  {
    slug: "microsoft-forms",
    updated: "2026-10-15",
    name: "Microsoft Forms",
    line: "Simple forms and quizzes built into Microsoft 365. If your school or company runs on Microsoft, it is already there.",
    meta: "Livoform compared with Microsoft Forms for personal accounts: response limits, branching, themes, your own link and export.",
    when: "everyone filling it in is inside your Microsoft 365 organisation and the answers belong in Excel.",
    ourWhen: "the form goes outside your organisation, carries your brand, or needs more than a couple of hundred answers on a personal account.",
    rows: [
      { label: "Responses", them: p("200 per form on personal accounts"), us: y("Unlimited") },
      { label: "Conditional logic", them: y("Branching"), us: y("Skip, show, hide") },
      { label: "Your own colours, type and logo", them: p("Built-in themes"), us: y("Full theme editor") },
      { label: "Publish under your own link", them: n("Shared domain"), us: y("livoform.com/your-name/your-form") },
      { label: "Export", them: y("Excel"), us: y("CSV, JSON and PDF; Excel on {plan:exports.xlsx}") },
      { label: "Logic that jumps back", them: n("Branching goes forward only"), us: y("With loop protection") },
    ],
    faqs: [
      {
        q: "Microsoft Forms comes with our subscription. Why pay for anything else?",
        a: "For internal forms you may not need to. Livoform is for forms people outside your organisation see: your brand, your link, and logic that sends each person down the right path.",
      },
      {
        q: "Does Livoform do quizzes?",
        a: "Yes, on {plan:quiz}: marking, a timer and results. See the quizzes page for how it works.",
      },
      {
        q: "Are there response limits?",
        a: "Microsoft Forms on a personal account allows 200 responses per form. Work and school accounts allow far more. Livoform does not cap responses on any plan.",
      },
      {
        q: "Can I get the answers into Excel?",
        a: "Yes. Every plan exports CSV, which Excel opens, as well as JSON and PDF. {plan:exports.xlsx} adds a native Excel export.",
      },
    ],
  },
  {
    slug: "surveymonkey",
    updated: "2026-10-15",
    name: "SurveyMonkey",
    line: "A long-standing survey tool with deep analysis, benchmarks and panels for research at scale.",
    meta: "Livoform compared with SurveyMonkey's free Basic plan: questions per survey, responses you can see, logic and export.",
    when: "you run large research surveys and need statistical analysis, benchmarks or a panel of respondents.",
    ourWhen: "you want every answer you collect, logic and export without a paid plan, and a form that looks like your brand.",
    rows: [
      { label: "Questions per form", them: p("10 per survey on Basic"), us: y("No limit") },
      { label: "Responses you can see", them: p("A limited number per survey"), us: y("All of them") },
      { label: "Conditional logic", them: n("Paid plans"), us: y("Skip, show, hide") },
      { label: "Export", them: n("Paid plans"), us: y("CSV, JSON and PDF on every plan") },
      { label: "Publish under your own link", them: n("Shared domain"), us: y("livoform.com/your-name/your-form") },
      { label: "Logic that jumps back", them: n("Skip logic goes forward only"), us: y("With loop protection") },
      { label: "Many responses as PDFs", them: p("Paid plans"), us: y("Every plan") },
    ],
    faqs: [
      {
        q: "Is Livoform a survey tool?",
        a: "It works well for surveys: NPS, satisfaction, event and course feedback all have templates. For panels, benchmarks and statistical tests, SurveyMonkey goes further.",
      },
      {
        q: "Can I see every response on the free plan?",
        a: "On Livoform, yes, however many come in. SurveyMonkey's Basic plan collects responses but only shows a limited number per survey.",
      },
      {
        q: "How do the prices compare?",
        a: "SurveyMonkey's team plans start at $30 a user a month, billed yearly, with a minimum of three users. Livoform {plan:core} is {price:core} a month for the whole company, however many members it has.",
      },
      {
        q: "Can AI read the responses for me?",
        a: "Yes, on {plan:ai.insights}. Turn on Read every response with AI, or AI replies, and Livoform sums up what people said and what they want. See the AI insights page.",
      },
    ],
  },
  {
    slug: "paperform",
    updated: "2026-09-30",
    name: "Paperform",
    line: "A form builder that works like a page editor, with rich layouts, payments and bookings, aimed at small businesses.",
    meta: "Livoform compared with Paperform on the free plan: submission limits, logic, users and building with AI.",
    when: "the form is really a landing page with products or bookings on it and you have a paid plan in the budget.",
    ourWhen: "you need more than 30 answers a month for free, or a paid plan from {price:core} a month for the whole company.",
    rows: [
      { label: "Submissions", them: p("30 a month"), us: y("Unlimited") },
      { label: "Conditional logic", them: y("Included"), us: y("Skip, show, hide") },
      { label: "People working on a form", them: y("Unlimited users"), us: y("Unlimited members, 3 guests per form") },
      { label: "Build a form with AI", them: y("AI form creation"), us: y("3 builds and 10 edits a month") },
      { label: "Price of the first paid plan", them: p("Pro, $49 a month billed yearly"), us: y("{plan:core}, {price:core} a month") },
    ],
    faqs: [
      {
        q: "Which one is better for selling things?",
        a: "Paperform has more for products, bookings and page-style layouts. Livoform takes payments through your own Stripe account on {plan:payments}, which covers deposits, fees and simple orders.",
      },
      {
        q: "How many answers can I collect for free?",
        a: "Paperform's free plan allows 30 submissions a month. Livoform's free plan does not cap them.",
      },
      {
        q: "Do both build forms with AI?",
        a: "Yes. On Livoform you describe the form and it writes the questions. The free plan includes 3 AI builds and 10 AI edits a month, and {plan:ai.brief} can also build from a brief or a document.",
      },
      {
        q: "Can I remove the badge?",
        a: "Neither free plan removes it. On Livoform, {plan:brand.badge} removes “Powered by Livoform”, from {price:brand.badge} a month.",
      },
    ],
  },
];

export function rivalBySlug(slug: string) {
  return RIVALS.find((r) => r.slug === slug) ?? null;
}

/**
 * How many answers each free plan lets one form collect, for the slider on
 * /compare. Only figures already stated in the rows above; where a product
 * publishes no fixed number the limit is null and the note says why.
 */
export type FreeLimit = {
  name: string;
  slug?: string;
  /** Answers allowed; Infinity for no cap, null when there is no fixed figure. */
  limit: number | null;
  note: string;
};

export const FREE_LIMITS: FreeLimit[] = [
  { name: "Livoform", limit: Infinity, note: "No cap on forms or responses" },
  { name: "Google Forms", slug: "google-forms", limit: Infinity, note: "No cap" },
  { name: "Tally", slug: "tally", limit: Infinity, note: "No cap, within fair use" },
  { name: "Fillout", slug: "fillout", limit: 1000, note: "1,000 a month" },
  { name: "Microsoft Forms", slug: "microsoft-forms", limit: 200, note: "200 per form, personal accounts" },
  { name: "Jotform", slug: "jotform", limit: 100, note: "100 a month, across 5 forms" },
  { name: "Paperform", slug: "paperform", limit: 30, note: "30 a month" },
  { name: "Typeform", slug: "typeform", limit: null, note: "Capped each month; the figure changes" },
  { name: "SurveyMonkey", slug: "surveymonkey", limit: null, note: "Collects them all, shows a limited number" },
];

/** The row where a rival and Livoform differ first: the headline for its card. */
export function keyDifference(r: Rival): { label: string; them: Cell; us: Cell } | null {
  if (r.rows) return r.rows.find((x) => x.them.kind !== x.us.kind) ?? r.rows[0] ?? null;
  if (r.column === undefined) return null;
  const col = r.column;
  const row = COMPARE_ROWS.find((x) => x.cells[col].kind !== x.cells[2].kind);
  return row ? { label: row.label, them: row.cells[col], us: row.cells[2] } : null;
}

/* ---------- Alternatives roundups ----------

   "Best <product> alternatives": one page per product people search to
   replace. Same standing rule as above: every fact about a product is one
   already stated in its rows, FAQs or FREE_LIMITS, and Livoform is listed
   first because it is our page, which the intro says plainly. */

export type RoundupPick = {
  /** "livoform", or a rival's slug. */
  slug: string;
  bestFor: string;
  why: string;
  /** What the free plan allows, in a few words. */
  free: string;
  /** The first paid plan, where we have checked it. */
  paid?: string;
};

export type Roundup = {
  /** The product being replaced: a rival's slug, and the page's own slug. */
  slug: string;
  updated: string;
  /** Under 50 characters; " | Livoform" is added after it. */
  seo: string;
  meta: string;
  intro: string;
  /** What we looked at, in the order we weighed it. */
  criteria: string[];
  picks: RoundupPick[];
  faqs: { q: string; a: string }[];
};

const LIVOFORM_FREE = "Unlimited forms and responses";
const LIVOFORM_PAID = "{plan:core}, {price:core} a month for the whole company";

export const ROUNDUPS: Roundup[] = [
  {
    slug: "typeform",
    updated: "2026-10-27",
    seo: "Best Typeform alternatives in 2026",
    meta: "The best Typeform alternatives in 2026, free and paid: Livoform, Tally, Fillout, Jotform, Google Forms and more, compared on response limits, logic and price.",
    intro:
      "Typeform made one question at a time the standard for a considered form, and it is still a polished choice. People look elsewhere mostly for three reasons: the free plan caps responses each month, publishing under your own link needs a paid plan, and every extra person working on a form costs a seat. These are the tools worth trying instead, and what each is best at. We make Livoform, so it is listed first; every fact about the others comes from their own pricing pages and help centres, checked October 2026.",
    criteria: [
      "How many responses the free plan collects",
      "One question at a time, for the Typeform feel",
      "Conditional logic on the free plan",
      "Your own link and branding",
      "What the first paid plan costs",
    ],
    picks: [
      {
        slug: "livoform",
        bestFor: "A free Typeform alternative with no response cap",
        why: "Livoform has a conversational mode that shows one question per screen, or a classic one-page mode, set per form. The free plan has no cap on forms or responses, keeps partial responses, shows drop-off by question and publishes at livoform.com/your-name/your-form. Describe a form and Livoform AI writes it. Paste a Typeform link and it imports as a draft.",
        free: LIVOFORM_FREE,
        paid: LIVOFORM_PAID,
      },
      {
        slug: "tally",
        bestFor: "Writing a form like a document",
        why: "Tally's editor feels like typing a page, and its free plan allows unlimited forms and responses within fair use, with Google Sheets, Notion, Airtable and webhooks included. Partial responses, drop-off, version history and collaborators are on Tally Pro.",
        free: "Unlimited, within fair use",
        paid: "Pro, $24 a month",
      },
      {
        slug: "fillout",
        bestFor: "Forms that read from and write to Airtable or Notion",
        why: "Fillout is built around databases like Airtable and Notion and gives unlimited seats on its free plan. The free plan stops at 1,000 responses a month, and custom domains are on its Business plan.",
        free: "1,000 responses a month",
      },
      {
        slug: "jotform",
        bestFor: "A huge catalogue of templates and widgets",
        why: "Jotform has been around for years and covers almost every kind of form, with thousands of templates and widgets. Its free Starter plan allows 5 forms and 100 submissions a month.",
        free: "5 forms, 100 submissions a month",
        paid: "Bronze, $39 a month",
      },
      {
        slug: "google-forms",
        bestFor: "Quick internal forms",
        why: "If you have a Google account you already have it, and answers land in a spreadsheet in minutes. The look is limited to a colour and a header, and forms are published on a shared domain.",
        free: "No cap",
      },
      {
        slug: "paperform",
        bestFor: "Forms that work like a page, with products or bookings",
        why: "Paperform's editor works like a page builder, with rich layouts, payments and bookings. Its free plan allows 30 submissions a month.",
        free: "30 submissions a month",
        paid: "Pro, $49 a month billed yearly",
      },
      {
        slug: "surveymonkey",
        bestFor: "Research surveys at scale",
        why: "SurveyMonkey offers deep analysis, benchmarks and respondent panels. Its free Basic plan allows 10 questions per survey and shows a limited number of responses; logic and export are on paid plans.",
        free: "10 questions, a limited number of responses shown",
        paid: "Team plans from $30 a user a month, three users minimum",
      },
    ],
    faqs: [
      {
        q: "What is the best free alternative to Typeform?",
        a: "For most people, Livoform or Tally. Both have no cap on responses. Livoform adds one question at a time, partial responses and drop-off on the free plan; Tally has more integrations for free.",
      },
      {
        q: "Which Typeform alternative does one question at a time?",
        a: "Livoform has a conversational mode that shows one question per screen with a sticky submit, or a classic mode with the whole page. It is a setting on each form.",
      },
      {
        q: "Can I move my Typeform forms to another tool?",
        a: "Into Livoform, yes. Paste the form's link and it imports as a draft you can edit, with anything that couldn't come across listed.",
      },
      {
        q: "Is there a cheaper alternative to Typeform for teams?",
        a: "Livoform {plan:core} is {price:core} a month for the whole company, however many members it has, and the free plan already allows unlimited members.",
      },
    ],
  },
  {
    slug: "google-forms",
    updated: "2026-10-27",
    seo: "Best Google Forms alternatives in 2026",
    meta: "The best Google Forms alternatives in 2026: Livoform, Tally, Typeform, Fillout, Jotform and more, compared on branding, logic, your own link and price.",
    intro:
      "Google Forms is fast, free and familiar, and for a quick internal poll it is hard to beat. People outgrow it when the form goes to clients or customers: the look stops at a colour and a header, forms live on a shared domain, and there is no way to see which question people stop on. These are the tools worth trying instead. We make Livoform, so it is listed first; every fact about the others comes from their own pricing pages and help centres, checked October 2026.",
    criteria: [
      "Free with no response cap, like Google Forms",
      "Your own colours, type and logo",
      "Publishing under your own link",
      "Logic and partial responses",
      "Getting answers into a spreadsheet",
    ],
    picks: [
      {
        slug: "livoform",
        bestFor: "A free Google Forms alternative that carries your brand",
        why: "Livoform is free with no cap on forms or responses, like Google Forms, and adds a full theme editor, publishing at livoform.com/your-name/your-form, skip, show and hide logic, partial responses and drop-off by question. Paste a Google Forms link and it imports as a draft. Responses export as CSV, and on {plan:connect.sheets} they flow into a Google Sheet as they arrive.",
        free: LIVOFORM_FREE,
        paid: LIVOFORM_PAID,
      },
      {
        slug: "tally",
        bestFor: "A free, document-style editor",
        why: "Tally is free with unlimited forms and responses within fair use, and connects to Google Sheets, Notion and Airtable on the free plan. Custom domains, partial responses and collaborators are on Tally Pro.",
        free: "Unlimited, within fair use",
        paid: "Pro, $24 a month",
      },
      {
        slug: "typeform",
        bestFor: "A polished, conversational feel",
        why: "Typeform shows one question at a time with a polished respondent experience. Its free plan caps responses each month, and publishing under your own link needs a paid plan.",
        free: "Capped each month",
      },
      {
        slug: "microsoft-forms",
        bestFor: "Organisations on Microsoft 365",
        why: "If your school or company runs on Microsoft, it is already there, and answers go to Excel. Personal accounts are limited to 200 responses per form.",
        free: "200 per form on personal accounts",
      },
      {
        slug: "fillout",
        bestFor: "Airtable and Notion users",
        why: "Fillout is built around Airtable and Notion, with unlimited seats on its free plan and 1,000 responses a month.",
        free: "1,000 responses a month",
      },
      {
        slug: "jotform",
        bestFor: "Very specific widgets and integrations",
        why: "Jotform's catalogue covers almost every kind of form. Its free Starter plan allows 5 forms and 100 submissions a month.",
        free: "5 forms, 100 submissions a month",
        paid: "Bronze, $39 a month",
      },
      {
        slug: "surveymonkey",
        bestFor: "Research surveys with analysis",
        why: "SurveyMonkey goes further on statistical analysis, benchmarks and panels. Its free Basic plan limits questions per survey and how many responses you can see.",
        free: "10 questions, a limited number of responses shown",
        paid: "Team plans from $30 a user a month, three users minimum",
      },
    ],
    faqs: [
      {
        q: "What is the best free alternative to Google Forms?",
        a: "Livoform and Tally are both free with no cap on responses. Livoform adds a full theme editor, your own link, partial responses and drop-off by question on the free plan.",
      },
      {
        q: "Can I move my Google Forms across?",
        a: "Into Livoform, yes. Paste the form's link and it imports as a draft you can edit.",
      },
      {
        q: "Which alternative still sends answers to Google Sheets?",
        a: "Tally does on its free plan. Livoform exports CSV on every plan, which Sheets opens directly, and on {plan:connect.sheets} new responses flow into a Google Sheet as they arrive.",
      },
      {
        q: "Should I switch for internal forms?",
        a: "Probably not. For a quick internal poll where the look doesn't matter, Google Forms is genuinely hard to beat. Switch when the form goes to clients or carries your name.",
      },
    ],
  },
  {
    slug: "tally",
    updated: "2026-10-27",
    seo: "Best Tally alternatives in 2026",
    meta: "The best Tally alternatives in 2026: Livoform, Fillout, Typeform, Jotform, Google Forms and more, compared on teamwork, partial responses, analytics and price.",
    intro:
      "Tally is one of the most generous free form builders, and its document-style editor is a pleasure to use. People look elsewhere when more than one person works on the forms, or when they need partial responses, drop-off by question or version history, which need Tally Pro. These are the tools worth trying instead. We make Livoform, so it is listed first; every fact about the others comes from their own pricing pages and help centres, checked October 2026.",
    criteria: [
      "Free with no response cap, like Tally",
      "Several people working on the same forms",
      "Partial responses and drop-off on the free plan",
      "Version history",
      "What the first paid plan costs",
    ],
    picks: [
      {
        slug: "livoform",
        bestFor: "Teams who want Tally's free plan and more",
        why: "Livoform is free with no cap on forms or responses, and its free plan includes things that need Tally Pro: partial responses, drop-off by question, 30 days of version history, unlimited members and three guests per form. {plan:core} is {price:core} a month for the whole company. Paste a Tally link and it imports as a draft.",
        free: LIVOFORM_FREE,
        paid: LIVOFORM_PAID,
      },
      {
        slug: "fillout",
        bestFor: "Airtable and Notion, with unlimited seats",
        why: "Fillout gives unlimited seats on its free plan and is built around Airtable and Notion. The free plan stops at 1,000 responses a month, and partial responses are on paid plans.",
        free: "1,000 responses a month",
      },
      {
        slug: "typeform",
        bestFor: "A polished, conversational feel",
        why: "Typeform shows one question at a time with a polished respondent experience. Its free plan caps responses each month.",
        free: "Capped each month",
      },
      {
        slug: "jotform",
        bestFor: "A huge catalogue of templates and widgets",
        why: "Jotform covers almost every kind of form. Its free Starter plan allows 5 forms and 100 submissions a month, with one user.",
        free: "5 forms, 100 submissions a month",
        paid: "Bronze, $39 a month",
      },
      {
        slug: "google-forms",
        bestFor: "Quick internal forms",
        why: "Free, familiar and fast, with answers in a spreadsheet in minutes. The look stops at a colour and a header.",
        free: "No cap",
      },
      {
        slug: "paperform",
        bestFor: "Forms that work like a page",
        why: "Paperform's page-style editor suits forms with products or bookings on them. Its free plan allows 30 submissions a month.",
        free: "30 submissions a month",
        paid: "Pro, $49 a month billed yearly",
      },
    ],
    faqs: [
      {
        q: "What is the best free alternative to Tally?",
        a: "Livoform. Both are free with no cap on responses, and Livoform's free plan adds partial responses, drop-off by question, version history and people working together.",
      },
      {
        q: "Which has more integrations for free, Tally or Livoform?",
        a: "Tally. It connects to Google Sheets, Notion, Airtable and webhooks on its free plan. On Livoform those are on {plan:connect.sheets}, at {price:connect.sheets} a month for the whole company.",
      },
      {
        q: "Is there a cheaper alternative to Tally Pro?",
        a: "Livoform {plan:core} is {price:core} a month for the whole company, however many members it has. Tally Pro is $24 a month.",
      },
      {
        q: "Can I move my Tally forms?",
        a: "Into Livoform, yes. Paste the form's link and it imports as a draft you can edit.",
      },
    ],
  },
  {
    slug: "jotform",
    updated: "2026-10-27",
    seo: "Best Jotform alternatives in 2026",
    meta: "The best Jotform alternatives in 2026: Livoform, Tally, Fillout, Typeform, Google Forms and more, compared on form and submission limits, teams and price.",
    intro:
      "Jotform covers almost every kind of form, with thousands of templates, widgets and integrations. People look elsewhere when they hit the free Starter plan's limits of 5 forms and 100 submissions a month, when more than one person needs to work on the forms, or when the first paid plan, Bronze at $39 a month, is more than they need. These are the tools worth trying instead. We make Livoform, so it is listed first; every fact about the others comes from their own pricing pages and help centres, checked October 2026.",
    criteria: [
      "How many forms and responses the free plan allows",
      "Several people working on the same forms",
      "Building a form with AI",
      "Publishing under your own link",
      "What the first paid plan costs",
    ],
    picks: [
      {
        slug: "livoform",
        bestFor: "Unlimited forms and responses without paying",
        why: "Livoform's free plan has no cap on forms or responses, unlimited members and three guests per form, AI that builds a form from a sentence (3 builds and 10 edits a month), and publishing at livoform.com/your-name/your-form. {plan:core} is {price:core} a month for the whole company. Paste a Jotform link and it imports as a draft.",
        free: LIVOFORM_FREE,
        paid: LIVOFORM_PAID,
      },
      {
        slug: "tally",
        bestFor: "A generous free plan with many integrations",
        why: "Tally allows unlimited forms and responses within fair use, and connects to Google Sheets, Notion, Airtable and webhooks on its free plan. Collaborators, partial responses and custom domains are on Tally Pro.",
        free: "Unlimited, within fair use",
        paid: "Pro, $24 a month",
      },
      {
        slug: "fillout",
        bestFor: "Airtable and Notion, with unlimited seats",
        why: "Fillout gives unlimited seats on its free plan and is built around Airtable and Notion. The free plan stops at 1,000 responses a month.",
        free: "1,000 responses a month",
      },
      {
        slug: "typeform",
        bestFor: "A polished, one-question-at-a-time feel",
        why: "Typeform's conversational format sets the standard for a considered form. Its free plan caps responses each month, and extra people cost a seat.",
        free: "Capped each month",
      },
      {
        slug: "google-forms",
        bestFor: "Quick internal forms",
        why: "Free with no cap, familiar, and answers land in a spreadsheet in minutes. The look stops at a colour and a header.",
        free: "No cap",
      },
      {
        slug: "paperform",
        bestFor: "Page-style forms with products or bookings",
        why: "Paperform's editor works like a page builder, with payments and bookings. Its free plan allows 30 submissions a month.",
        free: "30 submissions a month",
        paid: "Pro, $49 a month billed yearly",
      },
    ],
    faqs: [
      {
        q: "What is the best free alternative to Jotform?",
        a: "Livoform or Tally. Both have no cap on forms or responses on the free plan. Livoform adds unlimited members and AI form building; Tally has more integrations for free.",
      },
      {
        q: "Is there anything as big as Jotform?",
        a: "Not really. Jotform has far more widgets and templates than most. Livoform covers the forms most teams run and keeps the builder simpler.",
      },
      {
        q: "Can I move my Jotform forms?",
        a: "Into Livoform, yes. Paste the form's link and it imports as a draft you can edit.",
      },
      {
        q: "Which alternative takes payments for free?",
        a: "Jotform lets you take a small number of payments on its free plan. On Livoform, payments through your own Stripe account are on {plan:payments}, from {price:payments} a month.",
      },
    ],
  },
  {
    slug: "fillout",
    updated: "2026-10-27",
    seo: "Best Fillout alternatives in 2026",
    meta: "The best Fillout alternatives in 2026: Livoform, Tally, Typeform, Jotform and more, compared on response limits, partial responses and custom domains.",
    intro:
      "Fillout is a capable form builder with strong ties to Airtable and Notion and unlimited seats on its free plan. People look elsewhere when they pass 1,000 responses a month, want partial responses without paying, or need a custom domain without moving to the Business plan. These are the tools worth trying instead. We make Livoform, so it is listed first; every fact about the others comes from their own pricing pages and help centres, checked October 2026.",
    criteria: [
      "Responses on the free plan",
      "Partial responses kept",
      "Custom domain, and on which plan",
      "Several people working on the same forms",
      "Integrations with your tools",
    ],
    picks: [
      {
        slug: "livoform",
        bestFor: "Unlimited responses and a custom domain from {price:domains}",
        why: "Livoform's free plan has no cap on responses and keeps partial responses. It publishes at livoform.com/your-name/your-form for free, and a domain like forms.acme.com is on {plan:domains} at {price:domains} a month for the whole company. On {plan:connect.apps}, responses also go to Notion, Airtable, HubSpot, Google Sheets and Slack.",
        free: LIVOFORM_FREE,
        paid: LIVOFORM_PAID,
      },
      {
        slug: "tally",
        bestFor: "Free integrations, with no response cap",
        why: "Tally is free with unlimited responses within fair use, and connects to Google Sheets, Notion, Airtable and webhooks on its free plan. Partial responses and collaborators are on Tally Pro.",
        free: "Unlimited, within fair use",
        paid: "Pro, $24 a month",
      },
      {
        slug: "typeform",
        bestFor: "A polished, conversational feel",
        why: "Typeform shows one question at a time and keeps partial responses. Its free plan caps responses each month.",
        free: "Capped each month",
      },
      {
        slug: "jotform",
        bestFor: "A huge catalogue of templates and widgets",
        why: "Jotform covers almost every kind of form. Its free Starter plan allows 5 forms and 100 submissions a month, with one user.",
        free: "5 forms, 100 submissions a month",
        paid: "Bronze, $39 a month",
      },
      {
        slug: "google-forms",
        bestFor: "Quick internal forms",
        why: "Free with no cap and answers in a spreadsheet in minutes. Published on a shared domain, with a colour and a header for branding.",
        free: "No cap",
      },
      {
        slug: "paperform",
        bestFor: "Page-style forms with products or bookings",
        why: "Paperform has unlimited users and a page-builder feel. Its free plan allows 30 submissions a month.",
        free: "30 submissions a month",
        paid: "Pro, $49 a month billed yearly",
      },
    ],
    faqs: [
      {
        q: "What is the best Fillout alternative with no response limit?",
        a: "Livoform and Tally both have no response cap on the free plan. Livoform also keeps partial responses for free; on Tally they need Tally Pro.",
      },
      {
        q: "Which alternative works with Airtable and Notion?",
        a: "Tally connects to both on its free plan. Livoform connects to Notion, Airtable, HubSpot, Google Sheets and Slack on {plan:connect.apps}, and to anything else through signed webhooks.",
      },
      {
        q: "Where can I get a custom domain for less?",
        a: "Livoform {plan:domains} includes a custom domain like forms.acme.com, for {price:domains} a month for the whole company. On Fillout, custom domains are on the Business plan.",
      },
      {
        q: "Does Livoform do one question at a time?",
        a: "Yes. Conversational mode shows one question per screen, and classic mode shows the whole page. It is a setting on each form.",
      },
    ],
  },
  {
    slug: "surveymonkey",
    updated: "2026-10-27",
    seo: "Best SurveyMonkey alternatives in 2026",
    meta: "The best SurveyMonkey alternatives in 2026: Livoform, Google Forms, Tally, Typeform and more, compared on question limits, logic, export and price.",
    intro:
      "SurveyMonkey is a long-standing survey tool with deep analysis, benchmarks and respondent panels. People look elsewhere when the free Basic plan's limits get in the way: 10 questions per survey, a limited number of responses you can see, and logic and export only on paid plans that start at $30 a user a month with three users minimum. These are the tools worth trying instead. We make Livoform, so it is listed first; every fact about the others comes from their own pricing pages and help centres, checked October 2026.",
    criteria: [
      "Questions per survey on the free plan",
      "Seeing every response you collect",
      "Logic on the free plan",
      "Exporting your data",
      "What a team plan costs",
    ],
    picks: [
      {
        slug: "livoform",
        bestFor: "Free surveys with every response, logic and export",
        why: "Livoform's free plan has no limit on questions or responses, shows every answer, includes skip, show and hide logic, and exports CSV, JSON and PDF. There are templates for NPS, satisfaction, event and course feedback. On {plan:ai.insights}, at {price:ai.insights} a month for the whole company, AI reads every response and sums up what people said.",
        free: LIVOFORM_FREE,
        paid: LIVOFORM_PAID,
      },
      {
        slug: "google-forms",
        bestFor: "Simple internal surveys",
        why: "Free with no cap and summary charts of the answers, with export to Sheets and CSV. There is no drop-off by question, and branding stops at a colour and a header.",
        free: "No cap",
      },
      {
        slug: "microsoft-forms",
        bestFor: "Surveys inside Microsoft 365",
        why: "Already there if your organisation runs on Microsoft, with branching and export to Excel. Personal accounts are limited to 200 responses per form.",
        free: "200 per form on personal accounts",
      },
      {
        slug: "tally",
        bestFor: "Free surveys with many integrations",
        why: "Tally allows unlimited responses within fair use, with logic and calculations, and connects to Google Sheets, Notion and Airtable on its free plan. Drop-off by question is on Tally Pro.",
        free: "Unlimited, within fair use",
        paid: "Pro, $24 a month",
      },
      {
        slug: "typeform",
        bestFor: "Surveys that feel like a conversation",
        why: "Typeform's one-question-at-a-time format suits surveys people should enjoy finishing, with completion reporting. Its free plan caps responses each month.",
        free: "Capped each month",
      },
      {
        slug: "jotform",
        bestFor: "A huge catalogue of survey templates",
        why: "Jotform covers almost every kind of form and survey. Its free Starter plan allows 5 forms and 100 submissions a month.",
        free: "5 forms, 100 submissions a month",
        paid: "Bronze, $39 a month",
      },
    ],
    faqs: [
      {
        q: "What is the best free alternative to SurveyMonkey?",
        a: "For most surveys, Livoform or Google Forms. Both are free with no cap on responses. Livoform adds branding, your own link, partial responses and drop-off by question.",
      },
      {
        q: "Which alternative lets me see every response for free?",
        a: "Livoform, Google Forms and Tally all show every response on the free plan. SurveyMonkey's Basic plan shows a limited number per survey.",
      },
      {
        q: "Do I still need SurveyMonkey for research?",
        a: "For panels of respondents, benchmarks and statistical tests, SurveyMonkey goes further than form builders. For feedback, NPS and satisfaction surveys, a form builder is usually enough.",
      },
      {
        q: "Can AI summarise survey responses?",
        a: "On Livoform {plan:ai.insights}, yes. AI reads each response and sums up how people feel and what they want.",
      },
    ],
  },
  {
    slug: "microsoft-forms",
    updated: "2026-10-27",
    seo: "Best Microsoft Forms alternatives in 2026",
    meta: "The best Microsoft Forms alternatives in 2026: Livoform, Google Forms, Tally, Typeform, Jotform and more, compared on response limits, branding and logic.",
    intro:
      "Microsoft Forms is simple and already there if your school or company runs on Microsoft 365, with answers going straight to Excel. People look elsewhere when the form goes outside their organisation, needs to carry their brand, or needs more than 200 responses on a personal account. These are the tools worth trying instead. We make Livoform, so it is listed first; every fact about the others comes from their own pricing pages and help centres, checked October 2026.",
    criteria: [
      "Responses on the free plan",
      "Your own colours, type and logo",
      "Publishing under your own link",
      "Logic that can go back as well as forward",
      "Getting answers into Excel",
    ],
    picks: [
      {
        slug: "livoform",
        bestFor: "Branded forms for people outside your organisation",
        why: "Livoform's free plan has no cap on responses, a full theme editor for colours, type and logo, and publishing at livoform.com/your-name/your-form. Logic can jump back as well as forward, with loop protection. Every plan exports CSV, which Excel opens, and {plan:exports.xlsx} adds a native Excel export.",
        free: LIVOFORM_FREE,
        paid: LIVOFORM_PAID,
      },
      {
        slug: "google-forms",
        bestFor: "Teams on Google Workspace",
        why: "The Google counterpart: free with no cap and answers in Sheets. Branding stops at a colour and a header, and forms are published on a shared domain.",
        free: "No cap",
      },
      {
        slug: "tally",
        bestFor: "A free, document-style editor",
        why: "Tally allows unlimited responses within fair use and connects to Google Sheets, Notion and Airtable for free. Custom domains are on Tally Pro.",
        free: "Unlimited, within fair use",
        paid: "Pro, $24 a month",
      },
      {
        slug: "typeform",
        bestFor: "A polished, conversational feel",
        why: "Typeform shows one question at a time with themes for your brand. Its free plan caps responses each month.",
        free: "Capped each month",
      },
      {
        slug: "jotform",
        bestFor: "A huge catalogue of templates and widgets",
        why: "Jotform covers almost every kind of form. Its free Starter plan allows 5 forms and 100 submissions a month.",
        free: "5 forms, 100 submissions a month",
        paid: "Bronze, $39 a month",
      },
      {
        slug: "surveymonkey",
        bestFor: "Research surveys with analysis",
        why: "SurveyMonkey adds benchmarks, panels and statistical analysis. Its free Basic plan limits questions per survey and the responses you can see.",
        free: "10 questions, a limited number of responses shown",
        paid: "Team plans from $30 a user a month, three users minimum",
      },
    ],
    faqs: [
      {
        q: "What is the best free alternative to Microsoft Forms?",
        a: "Livoform or Google Forms. Both are free with no cap on responses. Livoform adds a full theme editor, your own link, partial responses and drop-off by question.",
      },
      {
        q: "Can I still get answers into Excel?",
        a: "Yes. Livoform exports CSV on every plan, which Excel opens, and {plan:exports.xlsx} adds a native Excel export.",
      },
      {
        q: "Does Livoform do quizzes like Microsoft Forms?",
        a: "Yes, on {plan:quiz}: marking, a timer and results.",
      },
      {
        q: "Should I switch for internal forms?",
        a: "Probably not. If everyone filling it in is inside your Microsoft 365 organisation, Microsoft Forms is already there. Switch when the form goes outside or carries your brand.",
      },
    ],
  },
];

export function roundupBySlug(slug: string) {
  return ROUNDUPS.find((r) => r.slug === slug) ?? null;
}

/* ---------- Two products, head to head ----------

   "<A> vs <B>" pages, at /compare/<a>-vs-<b>. The table is built from the
   facts already checked above: each product's rows are matched up by what
   they describe, and a row appears only when both products have it. Livoform
   is the third column, as the option to consider if neither fits. */

export type FactKey =
  | "responses"
  | "logic"
  | "brand"
  | "link"
  | "oneAtATime"
  | "people"
  | "partials"
  | "dropoff"
  | "history"
  | "export"
  | "mcp"
  | "paid";

const FACT_LABELS: Record<FactKey, string> = {
  responses: "Responses on the free plan",
  logic: "Conditional logic",
  brand: "Your own colours, type and logo",
  link: "Publish under your own link",
  oneAtATime: "One question at a time",
  people: "People working on a form",
  partials: "Partial responses kept",
  dropoff: "Drop-off by question",
  history: "Version history with restore",
  export: "Export",
  mcp: "Works in Claude and ChatGPT (MCP)",
  paid: "First paid plan",
};

/** The labels the rows above use for each fact. */
const ROW_FACT: Record<string, FactKey> = {
  "Conditional logic": "logic",
  "Your own colours, type and logo": "brand",
  "Publish under your own link": "link",
  "One question at a time": "oneAtATime",
  "Collaborators on the free tier": "people",
  "People working on a form": "people",
  "Partial responses kept": "partials",
  "Drop-off by question": "dropoff",
  "Version history with restore": "history",
  "CSV and spreadsheet export": "export",
  Export: "export",
  "Works in Claude and ChatGPT (MCP)": "mcp",
  "Price of the first paid plan": "paid",
};

/** First paid plans stated in the FAQs above rather than in a row. */
const PAID_NOTES: Record<string, Cell> = {
  tally: p("Pro, $24 a month"),
  surveymonkey: p("From $30 a user a month, three users minimum"),
};

/** What we have checked about one product (or Livoform), by fact. */
export function factsOf(slug: string): Partial<Record<FactKey, Cell>> {
  const out: Partial<Record<FactKey, Cell>> = {};
  const limit = FREE_LIMITS.find((l) => (slug === "livoform" ? l.name === "Livoform" : l.slug === slug));
  if (limit) out.responses = limit.limit === Infinity ? y(limit.note) : p(limit.note);
  if (slug === "livoform") {
    for (const row of COMPARE_ROWS) {
      const key = ROW_FACT[row.label];
      if (key) out[key] = row.cells[2];
    }
    out.people = y("Unlimited members, 3 guests per form");
    out.paid = y("{plan:core}, {price:core} a month for the whole company");
    return out;
  }
  const r = rivalBySlug(slug);
  if (!r) return out;
  if (r.column !== undefined) {
    for (const row of COMPARE_ROWS) {
      const key = ROW_FACT[row.label];
      if (key) out[key] = row.cells[r.column];
    }
  }
  for (const row of r.rows ?? []) {
    const key = ROW_FACT[row.label];
    if (key) out[key] = row.them;
  }
  if (PAID_NOTES[slug]) out.paid = PAID_NOTES[slug];
  return out;
}

export type Pair = {
  a: string;
  b: string;
  updated: string;
  /** Under 50 characters; " | Livoform" is added after it. */
  seo: string;
  meta: string;
  intro: string;
  /** The short answer: which to pick, and when. */
  verdict: string;
  faqs: { q: string; a: string }[];
};

export const PAIRS: Pair[] = [
  {
    a: "typeform",
    b: "google-forms",
    updated: "2026-10-27",
    seo: "Typeform vs Google Forms: which to pick in 2026",
    meta: "Typeform vs Google Forms compared on the free plans: response limits, logic, branding, one question at a time, partial responses and collaborators.",
    intro:
      "Google Forms and Typeform sit at two ends of the form world. Google Forms is free, fast and already in your Google account. Typeform is polished and conversational, showing one question at a time. Here is how their free plans compare, from each product's own pricing page and help centre, checked October 2026.",
    verdict:
      "Pick Google Forms for quick internal forms where the look doesn't matter and the answers belong in a spreadsheet. Pick Typeform when the conversational feel is the point and its monthly response cap is enough. If you want both, a branded one-question-at-a-time form with no response cap, Livoform does that on its free plan.",
    faqs: [
      {
        q: "Is Typeform better than Google Forms?",
        a: "For a polished, one-question-at-a-time experience, yes. For free, unlimited, quick internal forms, Google Forms is hard to beat. Typeform's free plan caps responses each month; Google Forms does not.",
      },
      {
        q: "Which one keeps partial responses?",
        a: "Typeform shows partial responses. Google Forms keeps submitted responses only. Livoform keeps partial responses on every plan.",
      },
      {
        q: "Which is better for branding?",
        a: "Typeform, with themes. Google Forms lets you change a colour and a header. Livoform has a full theme editor and publishes at your own link for free.",
      },
    ],
  },
  {
    a: "tally",
    b: "typeform",
    updated: "2026-10-27",
    seo: "Tally vs Typeform: which to pick in 2026",
    meta: "Tally vs Typeform compared on the free plans: response limits, logic, partial responses, drop-off, collaborators, custom domains and price.",
    intro:
      "Tally and Typeform are two of the most popular form builders for people who care how a form feels. Tally writes like a document and is generous for free. Typeform is conversational and polished. Here is how their free plans compare, from each product's own pricing page and help centre, checked October 2026.",
    verdict:
      "Pick Tally if you work alone and want unlimited responses and free integrations with Sheets, Notion and Airtable. Pick Typeform when the conversational format matters and its monthly response cap is enough. If you want one question at a time, no response cap and a team working together for free, Livoform does that.",
    faqs: [
      {
        q: "Is Tally a good Typeform alternative?",
        a: "Yes, especially for free. Tally allows unlimited responses within fair use, where Typeform's free plan caps them each month. Typeform keeps partial responses; Tally keeps them for Tally Pro.",
      },
      {
        q: "Which is cheaper, Tally or Typeform?",
        a: "Tally Pro is $24 a month. Livoform {plan:core} is {price:core} a month for the whole company, however many members it has.",
      },
      {
        q: "Do both work in Claude and ChatGPT?",
        a: "Both have MCP servers: Tally's is free and in beta, and Typeform has one. Livoform's works on every plan, with in-chat views.",
      },
    ],
  },
  {
    a: "jotform",
    b: "google-forms",
    updated: "2026-10-27",
    seo: "Jotform vs Google Forms: which to pick in 2026",
    meta: "Jotform vs Google Forms compared on the free plans: form and response limits, logic, collaborators, payments, your own link and price.",
    intro:
      "Jotform and Google Forms are both used by millions. Jotform is a huge builder with thousands of templates and widgets. Google Forms is free, simple and already in your Google account. Here is how their free plans compare, from each product's own pricing page and help centre, checked October 2026.",
    verdict:
      "Pick Google Forms for free, unlimited internal forms with answers in Sheets. Pick Jotform when you need a specific widget or integration from its catalogue and 5 forms with 100 submissions a month will do. If you want no limits plus your own branding and link for free, Livoform does that.",
    faqs: [
      {
        q: "Is Jotform free like Google Forms?",
        a: "Jotform has a free Starter plan with 5 forms and 100 submissions a month. Google Forms has no cap. Livoform's free plan has no cap either.",
      },
      {
        q: "Which takes payments for free?",
        a: "Jotform lets you take 10 payments a month on its free plan. On Livoform, payments through your own Stripe account are on {plan:payments}, from {price:payments} a month.",
      },
      {
        q: "Which is better for teams?",
        a: "Google Forms lets you add editors for free. Jotform's Starter plan has one user. Livoform's free plan has unlimited members and three guests per form.",
      },
    ],
  },
  {
    a: "typeform",
    b: "jotform",
    updated: "2026-10-27",
    seo: "Typeform vs Jotform: which to pick in 2026",
    meta: "Typeform vs Jotform compared on the free plans: response limits, logic, collaborators, your own link, Claude and ChatGPT, and the first paid plan.",
    intro:
      "Typeform and Jotform take different routes to a good form. Typeform is conversational and polished, one question at a time. Jotform is a huge catalogue of templates, widgets and integrations. Here is how their free plans compare, from each product's own pricing page and help centre, checked October 2026.",
    verdict:
      "Pick Typeform when the respondent's experience is the point. Pick Jotform when you need a particular widget or integration and modest volumes. If you want a conversational form with no response cap and a team for free, Livoform does that, with {plan:core} at {price:core} a month for the whole company.",
    faqs: [
      {
        q: "Which is more expensive, Typeform or Jotform?",
        a: "Jotform's first paid plan, Bronze, is $39 a month. Livoform {plan:core} is {price:core} a month for the whole company.",
      },
      {
        q: "Which has more responses for free?",
        a: "Jotform's free plan allows 100 submissions a month across 5 forms, and Typeform's free plan caps responses each month. Livoform's free plan has no cap.",
      },
      {
        q: "Do both build forms with AI?",
        a: "Jotform has an AI form builder. Livoform builds a form from a sentence too, with 3 builds and 10 edits a month on the free plan.",
      },
    ],
  },
  {
    a: "tally",
    b: "google-forms",
    updated: "2026-10-27",
    seo: "Tally vs Google Forms: which to pick in 2026",
    meta: "Tally vs Google Forms compared on the free plans: response limits, logic, partial responses, collaborators, your own link and integrations.",
    intro:
      "Tally and Google Forms are both free with no response cap, which makes them the two most common choices for people who don't want to pay for a form. Here is how they compare, from each product's own pricing page and help centre, checked October 2026.",
    verdict:
      "Pick Google Forms for quick internal forms inside Google Workspace. Pick Tally for a nicer-looking form, logic with calculations and free integrations with Notion and Airtable. If several people work on your forms, or you want partial responses and drop-off for free, Livoform does that.",
    faqs: [
      {
        q: "Is Tally better than Google Forms?",
        a: "For forms people outside your organisation see, usually yes: it looks better and connects to more tools for free. For a quick internal poll, Google Forms is faster because you're already signed in.",
      },
      {
        q: "Can several people edit a Tally form for free?",
        a: "Collaborators are on Tally Pro. Google Forms lets you add editors for free, and Livoform's free plan has unlimited members and three guests per form.",
      },
      {
        q: "Which keeps partial responses?",
        a: "Neither does on the free plan: Tally keeps them for Tally Pro, and Google Forms keeps submitted responses only. Livoform keeps them on every plan.",
      },
    ],
  },
  {
    a: "fillout",
    b: "typeform",
    updated: "2026-10-27",
    seo: "Fillout vs Typeform: which to pick in 2026",
    meta: "Fillout vs Typeform compared on the free plans: response limits, logic, collaborators, partial responses, your own link and Claude and ChatGPT.",
    intro:
      "Fillout and Typeform both make polished forms. Fillout leans on databases like Airtable and Notion, with unlimited seats for free. Typeform leans on a conversational, one-question-at-a-time feel. Here is how their free plans compare, from each product's own pricing page and help centre, checked October 2026.",
    verdict:
      "Pick Fillout when your forms read from or write to Airtable or Notion and 1,000 responses a month is enough. Pick Typeform when the conversational format is the point. If you want no response cap, partial responses for free and a custom domain for {price:domains} a month, Livoform does that.",
    faqs: [
      {
        q: "Is Fillout a good Typeform alternative?",
        a: "Yes, especially for teams: Fillout gives unlimited seats on its free plan and 1,000 responses a month. Typeform's free plan caps responses each month and charges for extra seats.",
      },
      {
        q: "Which keeps partial responses for free?",
        a: "Typeform shows partial responses. Fillout keeps them for paid plans. Livoform keeps them on every plan.",
      },
      {
        q: "Which works with Claude and ChatGPT?",
        a: "Typeform has an MCP server. Fillout doesn't offer one for forms. Livoform's works on every plan.",
      },
    ],
  },
  {
    a: "google-forms",
    b: "microsoft-forms",
    updated: "2026-10-27",
    seo: "Google Forms vs Microsoft Forms in 2026",
    meta: "Google Forms vs Microsoft Forms compared: response limits, branching, themes, your own link and export to Sheets or Excel.",
    intro:
      "Google Forms and Microsoft Forms come free with the two big office suites. Most people use whichever their school or company already pays for. Here is how they compare, from each product's own pricing page and help centre, checked October 2026.",
    verdict:
      "Pick Google Forms if you work in Google Workspace and want answers in Sheets. Pick Microsoft Forms if everyone is inside your Microsoft 365 organisation and answers belong in Excel. If the form goes outside your organisation and should carry your brand, Livoform does that for free.",
    faqs: [
      {
        q: "Which has more responses for free?",
        a: "Google Forms has no cap. Microsoft Forms on a personal account allows 200 responses per form; work and school accounts allow far more. Livoform has no cap.",
      },
      {
        q: "Which is better for quizzes?",
        a: "Microsoft Forms is built for simple forms and quizzes. Livoform does quizzes on {plan:quiz}, with marking, a timer and results.",
      },
      {
        q: "Can I brand either one?",
        a: "Google Forms changes a colour and a header, and Microsoft Forms has built-in themes. Livoform has a full theme editor for your colours, type and logo.",
      },
    ],
  },
  {
    a: "surveymonkey",
    b: "google-forms",
    updated: "2026-10-27",
    seo: "SurveyMonkey vs Google Forms: which in 2026",
    meta: "SurveyMonkey vs Google Forms compared on the free plans: questions per survey, responses you can see, logic, export and price.",
    intro:
      "SurveyMonkey and Google Forms are the two names people know for surveys. SurveyMonkey is built for research, with analysis, benchmarks and panels. Google Forms is free and simple. Here is how their free plans compare, from each product's own pricing page and help centre, checked October 2026.",
    verdict:
      "Pick SurveyMonkey for large research surveys with statistical analysis, benchmarks or a respondent panel, on a paid plan. Pick Google Forms for free surveys with no cap and answers in Sheets. If you want free surveys that carry your brand, with drop-off by question, Livoform does that.",
    faqs: [
      {
        q: "Is Google Forms better than SurveyMonkey's free plan?",
        a: "For most simple surveys, yes: Google Forms has no question or response cap, while SurveyMonkey's Basic plan allows 10 questions per survey and shows a limited number of responses.",
      },
      {
        q: "Which has logic for free?",
        a: "Google Forms has section skipping for free. SurveyMonkey's logic is on paid plans. Livoform has skip, show and hide logic on every plan.",
      },
      {
        q: "How much does SurveyMonkey cost for a team?",
        a: "Team plans start at $30 a user a month, billed yearly, with three users minimum. Livoform {plan:core} is {price:core} a month for the whole company.",
      },
    ],
  },
];

export const pairSlug = (p: Pair) => `${p.a}-vs-${p.b}`;

export function pairBySlug(slug: string) {
  return PAIRS.find((p) => pairSlug(p) === slug) ?? null;
}

/** The pair's table: every fact both products have, with Livoform alongside. */
export function pairRows(p: Pair) {
  const [fa, fb, fk] = [factsOf(p.a), factsOf(p.b), factsOf("livoform")];
  return (Object.keys(FACT_LABELS) as FactKey[]).flatMap((k) => {
    const a = fa[k];
    const b = fb[k];
    const us = fk[k];
    return a && b && us ? [{ label: FACT_LABELS[k], cells: [a, b, us] }] : [];
  });
}
