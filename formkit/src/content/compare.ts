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

/** Column order: Google Forms, Typeform, Formkit. */
export type CompareRow = { label: string; cells: [Cell, Cell, Cell] };

const y = (note: string): Cell => ({ kind: "yes", note });
const p = (note: string): Cell => ({ kind: "part", note });
const n = (note: string): Cell => ({ kind: "no", note });

export const COLUMNS = ["Google Forms", "Typeform", "Formkit"] as const;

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
    cells: [y("Sheets and CSV"), y("CSV and XLSX"), y("CSV, JSON and PDF; Excel on Pro")],
  },
  {
    label: "Collaborators on the free tier",
    cells: [y("Editors"), p("Paid seats"), y("Three per form, unlimited on Pro")],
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
   * page, set against Formkit's free plan unless the label says otherwise.
   */
  rows?: { label: string; them: Cell; us: Cell }[];
  /** Formkit imports this product's forms from a link: what such a link looks like. */
  importExample?: string;
  line: string;
  meta: string;
  /** "Pick <them> when …" */
  when: string;
  /** "Pick Formkit when …" */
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
    meta: "Formkit compared with Google Forms on the free tier: branding, conditional logic, partial responses, analytics and publishing under your own link.",
    when: "the form is internal, the look does not matter, and you want the answers in a spreadsheet in the next five minutes.",
    ourWhen:
      "the form goes to a client and carries your name, or you need to know which question people stop on.",
    faqs: [
      {
        q: "Is Formkit a replacement for Google Forms?",
        a: "For client-facing work, yes. For a quick internal poll, Google Forms is genuinely hard to beat on speed. You are already signed in.",
      },
      {
        q: "Can I move my existing forms across?",
        a: "Yes. Paste the form’s link on this page and Formkit imports it as a draft you can edit.",
      },
      {
        q: "Does Formkit export to Sheets?",
        a: "Formkit exports CSV, which Sheets opens directly. On Pro, new responses also flow into a Google Sheet as they arrive.",
      },
      {
        q: "Which one is better for a long form?",
        a: "Both support pages. On every plan, Formkit keeps partial responses and shows you the question people abandon on, which matters more the longer the form gets.",
      },
    ],
  },
  {
    slug: "typeform",
    importExample: "https://yourname.typeform.com/to/…",
    name: "Typeform",
    column: 1,
    line: "Conversation-led forms with a polished respondent experience. It made one-question-at-a-time the default expectation for a considered form.",
    meta: "Formkit compared with Typeform on the free tier: response limits, conversational mode, branding, custom links, version history and collaborator cost.",
    when: "the conversational format is the point and you are happy within the free tier response cap.",
    ourWhen:
      "you need unlimited responses, your own link, or several people working on the form without paying per seat.",
    faqs: [
      {
        q: "Does Formkit do one question at a time?",
        a: "Yes. Conversational mode presents one question per screen with a sticky submit; classic mode puts everything on one page. It is a setting on the form.",
      },
      {
        q: "What about response limits?",
        a: "Formkit does not cap responses. Typeform's free tier does. Check their current figure, as it changes.",
      },
      {
        q: "Can I publish under my own domain?",
        a: "Formkit gives you formkit.app/your-name free. A fully custom domain, like forms.acme.com, is on Formkit Pro from $6 a month; neither product offers one on a free tier.",
      },
      {
        q: "How many people can work on a form?",
        a: "Three guests per form on Formkit's free plan, as Editor, Commenter or Viewer, plus unlimited members in each company. Pro and Business allow unlimited guests.",
      },
    ],
  },
  {
    slug: "jotform",
    importExample: "https://form.jotform.com/…",
    updated: "2026-10-15",
    name: "Jotform",
    line: "A huge form builder with thousands of templates, widgets and integrations. It has been around for years and covers almost every kind of form.",
    meta: "Formkit compared with Jotform on the free plan: form and submission limits, logic, AI building, collaborators and publishing under your own link.",
    when: "you need a very specific widget or integration from its large catalogue and a few forms with modest traffic will do.",
    ourWhen: "you need more than five forms or a hundred answers a month without paying, or a team working on the same forms.",
    rows: [
      { label: "Forms and responses", them: p("5 forms, 100 submissions a month"), us: y("Unlimited") },
      { label: "Conditional logic", them: y("Conditions"), us: y("Skip, show, hide") },
      { label: "Build a form with AI", them: y("AI form builder"), us: y("3 builds and 10 edits a month") },
      { label: "Publish under your own link", them: n("Shared domain"), us: y("formkit.app/your-name") },
      { label: "People working on a form", them: p("One user on Starter"), us: y("Unlimited members, 3 guests per form") },
      { label: "Take payments", them: y("10 payments a month free"), us: p("Pro, with your own Stripe") },
      { label: "Price of the first paid plan", them: p("Bronze, $39 a month"), us: y("Pro, $6 a month") },
      { label: "Works in Claude and ChatGPT (MCP)", them: y("All plans, with in-chat views"), us: y("Every plan, with in-chat views") },
      { label: "Sign in with a passkey", them: n("Not offered"), us: y("Every plan") },
      { label: "Responses as JSON", them: p("Through the API"), us: y("A download, or the API") },
      { label: "Many responses as PDFs", them: y("Emailed zip"), us: y("Zip or one PDF, in any language") },
    ],
    faqs: [
      {
        q: "Is Formkit as big as Jotform?",
        a: "No. Jotform has far more widgets, templates and integrations. Formkit covers the forms most teams run and keeps the builder simpler.",
      },
      {
        q: "Why does the response limit matter?",
        a: "Jotform's free Starter plan allows 100 submissions a month across 5 active forms. Formkit's free plan has no cap on forms or responses.",
      },
      {
        q: "Can I take payments on the free plan?",
        a: "Not on Formkit. Payments through your own Stripe account are on Pro. Jotform lets you take a small number of payments on its free plan.",
      },
      {
        q: "Can I move my Jotform forms across?",
        a: "Yes. Paste the form’s link on this page and Formkit imports it as a draft you can edit.",
      },
    ],
  },
  {
    slug: "tally",
    importExample: "https://tally.so/r/…",
    updated: "2026-10-15",
    name: "Tally",
    line: "A generous free form builder that feels like writing a document. Type your questions and it becomes a form.",
    meta: "Formkit compared with Tally on the free plan: logic, partial responses, drop-off analytics, collaborators, version history and your own link.",
    when: "you work alone, you like the document-style editor, and you want many integrations on the free plan.",
    ourWhen: "several people work on your forms, or you want partial responses, drop-off by question and version history without paying.",
    rows: [
      { label: "Unlimited forms and responses", them: y("Within fair use"), us: y("Included") },
      { label: "Conditional logic", them: y("Logic and calculations"), us: y("Skip, show, hide; calculations on Pro") },
      { label: "Partial responses kept", them: n("Pro"), us: y("On every plan") },
      { label: "Drop-off by question", them: n("Pro"), us: y("On every plan") },
      { label: "Version history with restore", them: n("Pro"), us: y("30 days on Free") },
      { label: "People working on a form", them: n("Pro"), us: y("Unlimited members, 3 guests per form") },
      { label: "Sheets, Notion, Airtable and webhooks", them: y("On the free plan"), us: p("Pro") },
      { label: "Publish under your own link", them: n("Custom domain on Pro"), us: y("formkit.app/your-name") },
      { label: "Works in Claude and ChatGPT (MCP)", them: y("Free on all plans, in beta"), us: y("Every plan, with in-chat views") },
      { label: "Responses as JSON", them: p("Through the API"), us: y("A download, or the API") },
    ],
    faqs: [
      {
        q: "Tally is free too. Why switch?",
        a: "If you work alone and your forms are simple, you may not need to. Formkit's free plan adds things Tally keeps for Pro: partial responses, drop-off by question, version history and people working together.",
      },
      {
        q: "Which one has more integrations for free?",
        a: "Tally. It connects to Google Sheets, Notion, Airtable, Zapier, Make and webhooks on its free plan. On Formkit, Google Sheets, Slack, Discord, Teams, Notion, Airtable, HubSpot and webhooks are on Pro, and any automation tool's webhook trigger can catch those webhooks.",
      },
      {
        q: "How do the paid plans compare?",
        a: "Tally Pro is $24 a month. Formkit Pro is $6 a month for the whole company, however many members it has, so it costs less on Formkit at any size.",
      },
      {
        q: "Does Formkit build forms with AI?",
        a: "Yes. Describe the form and Formkit writes the questions. The free plan includes 3 builds and 10 edits a month, and Pro can also build from a brief or a document.",
      },
    ],
  },
  {
    slug: "fillout",
    updated: "2026-10-15",
    name: "Fillout",
    line: "A capable form builder with a generous free response limit and strong ties to Airtable, Notion and other databases.",
    meta: "Formkit compared with Fillout on the free plan: response limits, logic, partial responses, collaborators and custom domains.",
    when: "your forms read from or write to Airtable or Notion and a thousand responses a month is enough.",
    ourWhen: "you want unlimited responses, partial responses on the free plan, and a custom domain without the top plan.",
    rows: [
      { label: "Responses", them: p("1,000 a month"), us: y("Unlimited") },
      { label: "Conditional logic", them: y("Included"), us: y("Skip, show, hide") },
      { label: "People working on a form", them: y("Unlimited seats"), us: y("Unlimited members, 3 guests per form") },
      { label: "Partial responses kept", them: n("Paid plans"), us: y("On every plan") },
      { label: "Publish under your own link", them: n("Shared domain"), us: y("formkit.app/your-name") },
      { label: "Custom domain", them: p("Business plan, $75 a month"), us: p("Pro, $6 a month") },
      { label: "Works in Claude and ChatGPT (MCP)", them: n("Not offered for forms"), us: y("Every plan") },
      { label: "Pay what you want", them: y("Included"), us: p("Pro, with a minimum") },
      { label: "Tax worked out for you", them: n("No automatic VAT"), us: p("Stripe Tax, on Pro") },
    ],
    faqs: [
      {
        q: "Which is better with Airtable or Notion?",
        a: "Fillout. It is built around those tools. Formkit connects to Notion, Airtable, HubSpot, Google Sheets and Slack on Pro, and to anything else through signed webhooks.",
      },
      {
        q: "What happens after 1,000 responses?",
        a: "On Fillout's free plan, that is the monthly limit. Formkit does not cap responses on any plan.",
      },
      {
        q: "Can I use my own domain?",
        a: "On Formkit, a domain like forms.acme.com is on Pro from $6 a month. On Fillout, custom domains are on the Business plan.",
      },
      {
        q: "Does Formkit do one question at a time?",
        a: "Yes. Conversational mode shows one question per screen, and classic mode shows the whole page. It is a setting on each form.",
      },
    ],
  },
  {
    slug: "microsoft-forms",
    updated: "2026-10-15",
    name: "Microsoft Forms",
    line: "Simple forms and quizzes built into Microsoft 365. If your school or company runs on Microsoft, it is already there.",
    meta: "Formkit compared with Microsoft Forms for personal accounts: response limits, branching, themes, your own link and export.",
    when: "everyone filling it in is inside your Microsoft 365 organisation and the answers belong in Excel.",
    ourWhen: "the form goes outside your organisation, carries your brand, or needs more than a couple of hundred answers on a personal account.",
    rows: [
      { label: "Responses", them: p("200 per form on personal accounts"), us: y("Unlimited") },
      { label: "Conditional logic", them: y("Branching"), us: y("Skip, show, hide") },
      { label: "Your own colours, type and logo", them: p("Built-in themes"), us: y("Full theme editor") },
      { label: "Publish under your own link", them: n("Shared domain"), us: y("formkit.app/your-name") },
      { label: "Export", them: y("Excel"), us: y("CSV, JSON and PDF; Excel on Pro") },
      { label: "Logic that jumps back", them: n("Branching goes forward only"), us: y("With loop protection") },
    ],
    faqs: [
      {
        q: "Microsoft Forms comes with our subscription. Why pay for anything else?",
        a: "For internal forms you may not need to. Formkit is for forms people outside your organisation see: your brand, your link, and logic that sends each person down the right path.",
      },
      {
        q: "Does Formkit do quizzes?",
        a: "Yes, on Pro: marking, a timer and results. See the quizzes page for how it works.",
      },
      {
        q: "Are there response limits?",
        a: "Microsoft Forms on a personal account allows 200 responses per form. Work and school accounts allow far more. Formkit does not cap responses on any plan.",
      },
      {
        q: "Can I get the answers into Excel?",
        a: "Yes. Every plan exports CSV, which Excel opens, as well as JSON and PDF. Pro adds a native Excel export.",
      },
    ],
  },
  {
    slug: "surveymonkey",
    updated: "2026-10-15",
    name: "SurveyMonkey",
    line: "A long-standing survey tool with deep analysis, benchmarks and panels for research at scale.",
    meta: "Formkit compared with SurveyMonkey's free Basic plan: questions per survey, responses you can see, logic and export.",
    when: "you run large research surveys and need statistical analysis, benchmarks or a panel of respondents.",
    ourWhen: "you want every answer you collect, logic and export without a paid plan, and a form that looks like your brand.",
    rows: [
      { label: "Questions per form", them: p("10 per survey on Basic"), us: y("No limit") },
      { label: "Responses you can see", them: p("A limited number per survey"), us: y("All of them") },
      { label: "Conditional logic", them: n("Paid plans"), us: y("Skip, show, hide") },
      { label: "Export", them: n("Paid plans"), us: y("CSV, JSON and PDF on every plan") },
      { label: "Publish under your own link", them: n("Shared domain"), us: y("formkit.app/your-name") },
      { label: "Logic that jumps back", them: n("Skip logic goes forward only"), us: y("With loop protection") },
      { label: "Many responses as PDFs", them: p("Paid plans"), us: y("Every plan") },
    ],
    faqs: [
      {
        q: "Is Formkit a survey tool?",
        a: "It works well for surveys: NPS, satisfaction, event and course feedback all have templates. For panels, benchmarks and statistical tests, SurveyMonkey goes further.",
      },
      {
        q: "Can I see every response on the free plan?",
        a: "On Formkit, yes, however many come in. SurveyMonkey's Basic plan collects responses but only shows a limited number per survey.",
      },
      {
        q: "How do the prices compare?",
        a: "SurveyMonkey's team plans start at $30 a user a month, billed yearly, with a minimum of three users. Formkit Pro is $6 a month for the whole company, however many members it has.",
      },
      {
        q: "Can AI read the responses for me?",
        a: "Yes, on Pro. Turn on Read every response with AI, or AI replies, and Formkit sums up what people said and what they want. See the AI insights page.",
      },
    ],
  },
  {
    slug: "paperform",
    updated: "2026-09-30",
    name: "Paperform",
    line: "A form builder that works like a page editor, with rich layouts, payments and bookings, aimed at small businesses.",
    meta: "Formkit compared with Paperform on the free plan: submission limits, logic, users and building with AI.",
    when: "the form is really a landing page with products or bookings on it and you have a paid plan in the budget.",
    ourWhen: "you need more than 30 answers a month for free, or a paid plan from $6 a month for the whole company.",
    rows: [
      { label: "Submissions", them: p("30 a month"), us: y("Unlimited") },
      { label: "Conditional logic", them: y("Included"), us: y("Skip, show, hide") },
      { label: "People working on a form", them: y("Unlimited users"), us: y("Unlimited members, 3 guests per form") },
      { label: "Build a form with AI", them: y("AI form creation"), us: y("3 builds and 10 edits a month") },
      { label: "Price of the first paid plan", them: p("Pro, $49 a month billed yearly"), us: y("Pro, $6 a month") },
    ],
    faqs: [
      {
        q: "Which one is better for selling things?",
        a: "Paperform has more for products, bookings and page-style layouts. Formkit takes payments through your own Stripe account on Pro, which covers deposits, fees and simple orders.",
      },
      {
        q: "How many answers can I collect for free?",
        a: "Paperform's free plan allows 30 submissions a month. Formkit's free plan does not cap them.",
      },
      {
        q: "Do both build forms with AI?",
        a: "Yes. On Formkit you describe the form and it writes the questions. The free plan includes 3 AI builds and 10 AI edits a month, and Pro can also build from a brief or a document.",
      },
      {
        q: "Can I remove the badge?",
        a: "Neither free plan removes it. On Formkit, Pro removes “Powered by Formkit” from $6 a month.",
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
  { name: "Formkit", limit: Infinity, note: "No cap on forms or responses" },
  { name: "Google Forms", slug: "google-forms", limit: Infinity, note: "No cap" },
  { name: "Tally", slug: "tally", limit: Infinity, note: "No cap, within fair use" },
  { name: "Fillout", slug: "fillout", limit: 1000, note: "1,000 a month" },
  { name: "Microsoft Forms", slug: "microsoft-forms", limit: 200, note: "200 per form, personal accounts" },
  { name: "Jotform", slug: "jotform", limit: 100, note: "100 a month, across 5 forms" },
  { name: "Paperform", slug: "paperform", limit: 30, note: "30 a month" },
  { name: "Typeform", slug: "typeform", limit: null, note: "Capped each month; the figure changes" },
  { name: "SurveyMonkey", slug: "surveymonkey", limit: null, note: "Collects them all, shows a limited number" },
];

/** The row where a rival and Formkit differ first: the headline for its card. */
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
   already stated in its rows, FAQs or FREE_LIMITS, and Formkit is listed
   first because it is our page, which the intro says plainly. */

export type RoundupPick = {
  /** "formkit", or a rival's slug. */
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
  /** Under 50 characters; " | Formkit" is added after it. */
  seo: string;
  meta: string;
  intro: string;
  /** What we looked at, in the order we weighed it. */
  criteria: string[];
  picks: RoundupPick[];
  faqs: { q: string; a: string }[];
};

const FORMKIT_FREE = "Unlimited forms and responses";
const FORMKIT_PAID = "Pro, $6 a month for the whole company";

export const ROUNDUPS: Roundup[] = [
  {
    slug: "typeform",
    updated: "2026-10-27",
    seo: "Best Typeform alternatives in 2026",
    meta: "The best Typeform alternatives in 2026, free and paid: Formkit, Tally, Fillout, Jotform, Google Forms and more, compared on response limits, logic and price.",
    intro:
      "Typeform made one question at a time the standard for a considered form, and it is still a polished choice. People look elsewhere mostly for three reasons: the free plan caps responses each month, publishing under your own link needs a paid plan, and every extra person working on a form costs a seat. These are the tools worth trying instead, and what each is best at. We make Formkit, so it is listed first; every fact about the others comes from their own pricing pages and help centres, checked October 2026.",
    criteria: [
      "How many responses the free plan collects",
      "One question at a time, for the Typeform feel",
      "Conditional logic on the free plan",
      "Your own link and branding",
      "What the first paid plan costs",
    ],
    picks: [
      {
        slug: "formkit",
        bestFor: "A free Typeform alternative with no response cap",
        why: "Formkit has a conversational mode that shows one question per screen, or a classic one-page mode, set per form. The free plan has no cap on forms or responses, keeps partial responses, shows drop-off by question and publishes at formkit.app/your-name. Describe a form and Formkit AI writes it. Paste a Typeform link and it imports as a draft.",
        free: FORMKIT_FREE,
        paid: FORMKIT_PAID,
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
        a: "For most people, Formkit or Tally. Both have no cap on responses. Formkit adds one question at a time, partial responses and drop-off on the free plan; Tally has more integrations for free.",
      },
      {
        q: "Which Typeform alternative does one question at a time?",
        a: "Formkit has a conversational mode that shows one question per screen with a sticky submit, or a classic mode with the whole page. It is a setting on each form.",
      },
      {
        q: "Can I move my Typeform forms to another tool?",
        a: "Into Formkit, yes. Paste the form's link and it imports as a draft you can edit, with anything that couldn't come across listed.",
      },
      {
        q: "Is there a cheaper alternative to Typeform for teams?",
        a: "Formkit Pro is $6 a month for the whole company, however many members it has, and the free plan already allows unlimited members.",
      },
    ],
  },
  {
    slug: "google-forms",
    updated: "2026-10-27",
    seo: "Best Google Forms alternatives in 2026",
    meta: "The best Google Forms alternatives in 2026: Formkit, Tally, Typeform, Fillout, Jotform and more, compared on branding, logic, your own link and price.",
    intro:
      "Google Forms is fast, free and familiar, and for a quick internal poll it is hard to beat. People outgrow it when the form goes to clients or customers: the look stops at a colour and a header, forms live on a shared domain, and there is no way to see which question people stop on. These are the tools worth trying instead. We make Formkit, so it is listed first; every fact about the others comes from their own pricing pages and help centres, checked October 2026.",
    criteria: [
      "Free with no response cap, like Google Forms",
      "Your own colours, type and logo",
      "Publishing under your own link",
      "Logic and partial responses",
      "Getting answers into a spreadsheet",
    ],
    picks: [
      {
        slug: "formkit",
        bestFor: "A free Google Forms alternative that carries your brand",
        why: "Formkit is free with no cap on forms or responses, like Google Forms, and adds a full theme editor, publishing at formkit.app/your-name, skip, show and hide logic, partial responses and drop-off by question. Paste a Google Forms link and it imports as a draft. Responses export as CSV, and on Pro they flow into a Google Sheet as they arrive.",
        free: FORMKIT_FREE,
        paid: FORMKIT_PAID,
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
        a: "Formkit and Tally are both free with no cap on responses. Formkit adds a full theme editor, your own link, partial responses and drop-off by question on the free plan.",
      },
      {
        q: "Can I move my Google Forms across?",
        a: "Into Formkit, yes. Paste the form's link and it imports as a draft you can edit.",
      },
      {
        q: "Which alternative still sends answers to Google Sheets?",
        a: "Tally does on its free plan. Formkit exports CSV on every plan, which Sheets opens directly, and on Pro new responses flow into a Google Sheet as they arrive.",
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
    meta: "The best Tally alternatives in 2026: Formkit, Fillout, Typeform, Jotform, Google Forms and more, compared on teamwork, partial responses, analytics and price.",
    intro:
      "Tally is one of the most generous free form builders, and its document-style editor is a pleasure to use. People look elsewhere when more than one person works on the forms, or when they need partial responses, drop-off by question or version history, which Tally keeps for Pro. These are the tools worth trying instead. We make Formkit, so it is listed first; every fact about the others comes from their own pricing pages and help centres, checked October 2026.",
    criteria: [
      "Free with no response cap, like Tally",
      "Several people working on the same forms",
      "Partial responses and drop-off on the free plan",
      "Version history",
      "What the first paid plan costs",
    ],
    picks: [
      {
        slug: "formkit",
        bestFor: "Teams who want Tally's free plan and more",
        why: "Formkit is free with no cap on forms or responses, and its free plan includes things Tally keeps for Pro: partial responses, drop-off by question, 30 days of version history, unlimited members and three guests per form. Pro is $6 a month for the whole company. Paste a Tally link and it imports as a draft.",
        free: FORMKIT_FREE,
        paid: FORMKIT_PAID,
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
        a: "Formkit. Both are free with no cap on responses, and Formkit's free plan adds partial responses, drop-off by question, version history and people working together.",
      },
      {
        q: "Which has more integrations for free, Tally or Formkit?",
        a: "Tally. It connects to Google Sheets, Notion, Airtable and webhooks on its free plan. On Formkit those are on Pro, at $6 a month for the whole company.",
      },
      {
        q: "Is there a cheaper alternative to Tally Pro?",
        a: "Formkit Pro is $6 a month for the whole company, however many members it has. Tally Pro is $24 a month.",
      },
      {
        q: "Can I move my Tally forms?",
        a: "Into Formkit, yes. Paste the form's link and it imports as a draft you can edit.",
      },
    ],
  },
];

export function roundupBySlug(slug: string) {
  return ROUNDUPS.find((r) => r.slug === slug) ?? null;
}
