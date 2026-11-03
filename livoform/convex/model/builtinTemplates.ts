/**
 * The hundred and one templates Livoform ships with: the first thirteen here, forty-one
 * more in moreTemplates.ts, and the rest by industry under templates/.
 *
 * These are the real questions a new form is built from, and what comes with
 * them: logic rules, quiz marking, calculations, a payment and AI replies
 * (TemplateExtras), set up on the form by model/templateSetup.ts. The site's
 * copy for each lives under `src/content/`, matched by slug, so
 * `/templates/<slug>` and "Use this template" land on the same form.
 *
 * Convex only bundles what is under `convex/`, which is why the two are not one
 * module.
 */

import { MORE_ORDER, MORE_TEMPLATES } from "./moreTemplates";
import { HEALTH_TEMPLATES } from "./templates/health";
import { TRADES_TEMPLATES } from "./templates/trades";
import { LEGAL_TEMPLATES } from "./templates/legal";
import { TECH_TEMPLATES } from "./templates/tech";
import { EXTRA_TEMPLATES } from "./templates/extra";

type Field = {
  kind: "field";
  type: string;
  title: string;
  help?: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
  scaleMin?: number;
  scaleMax?: number;
  scaleLabels?: { start?: string; end?: string };
  /** A 0 to 10 scale read as Net Promoter Score. */
  nps?: boolean;
  allowOther?: boolean;
  accept?: string[];
  maxSeconds?: number;
  /** Matrix questions: the statements down the side. */
  rows?: string[];
  /** What formulas, links and later questions call it. */
  key?: string;
  /** Points for each option, in the options' order, for calculations. */
  scores?: number[];
  /** Quiz: the right answer or answers, and what the question is worth. */
  answerKey?: string[];
  marks?: number;
  /** How many people can pick each option; 0 is no limit. */
  limits?: number[];
  validation?: { min?: number; max?: number; minPicks?: number; maxPicks?: number };
};
type PageBreak = { kind: "pagebreak"; pageName: string };
export type TemplateBlock = Field | PageBreak;

/**
 * What a rule reads. `q` names a question by its key, or else its exact
 * title. An `ai` condition asks the AI a yes-or-no question about an answer
 * (Pro), and takes `fallback` until the AI has answered.
 */
export type TemplateWhen =
  | { q: string; op: string; value?: string; value2?: string }
  | { calc: string; op: string; value: string; value2?: string }
  | { ai: string; q: string; op?: "yes" | "no"; fallback?: boolean };

/**
 * A logic rule, written against the template's own questions. `target` names
 * a question (key or title) or, for a jump, a page by its name. A jump with
 * `ending: "default"` and no target sends the form there and then.
 */
export type TemplateRule = {
  name: string;
  when: TemplateWhen[];
  join?: "and" | "or";
  action: "show" | "hide" | "require" | "jump" | "ending" | "hide-options";
  target?: string;
  ending?: string;
  options?: string[];
};

/**
 * Everything a template sets up besides its questions, in the shapes the form
 * itself stores (convex/schema.ts). Applied by `applyTemplate` when a form is
 * made from it; what the owner's plan does not include arrives switched off.
 */
export type TemplateExtras = {
  logic?: TemplateRule[];
  /** Other endings a rule can send people to. */
  endings?: { id: string; name: string; title: string; message: string }[];
  /** Named formulas over question keys and other calculations. */
  calc?: { name: string; formula: string }[];
  quiz?: {
    timeLimit?: number;
    passMark?: number;
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
    oneAttempt?: boolean;
    results?: "instant" | "later";
    showAnswers?: boolean;
    emailResults?: boolean;
  };
  payment?: {
    currency: string;
    /** A fixed amount in minor units (cents)… */
    amount?: number;
    /** …or one of the calculations, in major units… */
    fromCalc?: string;
    /** …or what the person chooses, in minor units. */
    choose?: { minimum: number; suggested?: number };
    label?: string;
    /** How many: one, a number question's answer (`q`), or picked at checkout. */
    quantity?: { from: "one" | "question" | "checkout"; q?: string; max?: number };
    promoCodes?: boolean;
  };
  /** A reply written by AI for each person (Pro). */
  aiReply?: {
    prompt: string;
    delivery?: "form" | "email" | "both";
    subject?: string;
    knowledge?: string;
    review?: "auto" | "unsure" | "always";
  };
  /** AI reads each response for sentiment, topics and urgency (Pro). */
  aiClassify?: boolean;
};

const page = (pageName: string): PageBreak => ({ kind: "pagebreak", pageName });

const f = (type: string, title: string, extra: Partial<Field> = {}): Field => ({
  kind: "field",
  type,
  title,
  ...extra,
});

export type BuiltinTemplate = TemplateExtras & {
  slug: string;
  name: string;
  /** The library's filter: one of SaveTemplateDialog's TEMPLATE_TOPICS. */
  topic: string;
  /** A lucide icon name, and the tint behind it, for the library's tiles. */
  icon: string;
  accent: string;
  blurb: string;
  audience: string;
  blocks: TemplateBlock[];
  welcome: { title: string; message: string; button?: string };
  thanks: { title: string; message: string };
};

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  {
    slug: "client-onboarding",
    name: "Client Onboarding",
    topic: "Agency",
    icon: "briefcase",
    accent: "var(--blue-300)",
    blurb:
      "Everything you need from a new client before the work starts, in one form they can finish over a coffee.",
    audience: "Studios, freelancers and agencies",
    welcome: {
      title: "Let's start your project",
      message: "Eleven questions, four short pages. It takes about four minutes.",
      button: "Start",
    },
    thanks: {
      title: "Thank you, we have everything",
      message: "We will come back to you with a proposal within two working days.",
    },
    blocks: [
      f("short-text", "Who is the main contact for this project?", { required: true }),
      f("email", "Where should we send the proposal?", { required: true }),
      f("yes-no", "Have we worked together before?", { key: "returning" }),
      page("The project"),
      f("short-text", "What are we building, in one line?", { required: true }),
      f("single-choice", "Which brand is this brief for?", {
        key: "brand",
        options: ["A new brand", "An existing brand", "A sub-brand", "Not sure yet"],
      }),
      f("multi-choice", "Which parts of the brand are already fixed?", {
        key: "brand_fixed",
        options: ["Name", "Logo", "Colours", "Typography", "Tone of voice", "None of it"],
      }),
      page("Practicalities"),
      f("file", "Anything we should read first?", {
        help: "A brief, a deck, a moodboard. Up to 10 MB.",
      }),
      f("scale", "Where does the budget sit?", { scaleMin: 1, scaleMax: 5 }),
      f("date", "When does this need to be live?"),
      page("Sign-off"),
      f("short-text", "Who signs off on the final work?"),
      f("long-text", "Anything else we should know?"),
    ],
    logic: [
      {
        name: "Returning clients skip the brand question",
        when: [{ q: "returning", op: "is", value: "Yes" }],
        action: "hide",
        target: "brand",
      },
      {
        name: "Returning clients skip what is already fixed",
        when: [{ q: "returning", op: "is", value: "Yes" }],
        action: "hide",
        target: "brand_fixed",
      },
    ],
    aiReply: {
      prompt:
        "You are writing from [your studio name] to a client who has filled in our onboarding form. " +
        "Thank them by name, then play back in a sentence or two what we are building and when it needs to be live, so they can correct anything we have misread. " +
        "If they are new to us, say we will look at the brand questions closely; if they have worked with us before, say we will pick up from what we already know. " +
        "Say a proposal follows within two working days. Do not quote prices or promise dates. " +
        "Under 150 words, warm and plain, no sales language.",
      delivery: "email",
      subject: "Thanks, we have your brief",
    },
  },
  {
    slug: "website-questionnaire",
    name: "Website Questionnaire",
    topic: "Agency",
    icon: "layout-template",
    accent: "var(--blue-200)",
    blurb: "The fifteen questions that decide what a website build actually costs.",
    audience: "Anyone scoping a site",
    welcome: {
      title: "About your website",
      message: "Fifteen questions about scope, content and launch.",
      button: "Start",
    },
    thanks: {
      title: "Got it",
      message: "We will read this through and come back with a scope and a number.",
    },
    logic: [
      {
        name: "Ask about the current platform only for a redesign",
        when: [{ q: "site_stage", op: "is", value: "A redesign of an existing site" }],
        action: "show",
        target: "Which platform are you on today?",
      },
    ],
    blocks: [
      f("short-text", "Who is the main contact for this site?", { required: true }),
      f("short-text", "What is the site for, in one sentence?", { required: true }),
      f("single-choice", "Is this a new site or a redesign?", {
        key: "site_stage",
        options: ["A new site", "A redesign of an existing site"],
      }),
      f("multi-choice", "Which pages are in scope?", {
        options: ["Home", "About", "Services", "Work", "Blog", "Contact", "Shop"],
      }),
      f("file", "Do you have a sitemap already?"),
      page("Content"),
      f("single-choice", "Who writes the copy?", {
        options: ["We do", "You do", "A writer we bring in", "Not decided"],
      }),
      f("single-choice", "Where do the images come from?", {
        options: ["A photoshoot", "Stock", "Our own library", "Not decided"],
      }),
      page("Technical"),
      f("short-text", "Which platform are you on today?"),
      f("yes-no", "Is the domain already registered?"),
      f("yes-no", "Do you need a content management system?"),
      f("multi-choice", "Which browsers and devices matter most?", {
        options: ["Desktop", "Phone", "Tablet", "Older browsers"],
      }),
      page("Launch"),
      f("long-text", "What must launch first?"),
      f("short-text", "Who maintains the site after launch?"),
      f("date", "What is the launch date you are working to?"),
      f("long-text", "Which sites do you admire, and why?"),
    ],
  },
  {
    slug: "customer-feedback",
    name: "Customer Feedback",
    topic: "Business",
    icon: "message-square",
    accent: "var(--mint-200)",
    blurb: "Six questions people will actually finish, asked right after the work lands.",
    audience: "Anyone who has delivered something",
    welcome: {
      title: "How did we do?",
      message: "Six questions. Under two minutes, and it genuinely helps.",
      button: "Start",
    },
    thanks: { title: "Thank you", message: "We read every one of these." },
    blocks: [
      f("rating", "How did the work land?", { scaleMax: 5 }),
      f("long-text", "What worked best?"),
      f("long-text", "What would you change?"),
      f("scale", "How clear was the process?", { scaleMin: 1, scaleMax: 5 }),
      f("yes-no", "Would you work with us again?"),
      f("long-text", "Anything else we should hear?"),
    ],
    aiReply: {
      prompt:
        "You are writing from [your business name] to someone who has left feedback on work we delivered. " +
        "Thank them, then answer what they actually said: name one thing they liked, and if they suggested a change, acknowledge it plainly and say we will take it into the next project. " +
        "If the rating is low or they would not work with us again, apologise without excuses and say someone will be in touch. " +
        "Do not argue with criticism or offer discounts. Under 100 words, warm and plain.",
      delivery: "form",
    },
    aiClassify: true,
  },
  {
    slug: "lead-qualification",
    name: "Lead Generation",
    topic: "Marketing",
    icon: "magnet",
    accent: "var(--blue-200)",
    blurb: "Enough to know whether a new enquiry is worth a call, and nothing more.",
    audience: "Anyone taking enquiries",
    welcome: {
      title: "Tell us about the work",
      message: "Eight questions so we can come back with something useful.",
      button: "Start",
    },
    thanks: {
      title: "Thanks, we will be in touch",
      message: "Someone will reply within one working day.",
    },
    blocks: [
      f("short-text", "What is your name?", { required: true }),
      f("email", "What is the best email to reach you on?", { required: true }),
      f("long-text", "What are you trying to solve?", { key: "problem", required: true }),
      page("The details"),
      f("single-choice", "What kind of work is this?", {
        key: "work_type",
        options: ["A new project", "Ongoing work", "A one-off fix", "Advice"],
        scores: [2, 3, 1, 0],
      }),
      f("single-choice", "What is the timeline?", {
        key: "timeline",
        options: ["This month", "This quarter", "This year", "No fixed date"],
        scores: [3, 2, 1, 0],
      }),
      f("scale", "Where does the budget sit?", {
        key: "budget",
        scaleMin: 1,
        scaleMax: 5,
        scaleLabels: { start: "Small", end: "Large" },
      }),
      f("short-text", "Who else is involved in the decision?"),
      f("dropdown", "How did you find us?", {
        options: ["A recommendation", "Search", "Social", "An event", "Somewhere else"],
      }),
    ],
    calc: [{ name: "lead_score", formula: "work_type + timeline + budget" }],
    endings: [
      {
        id: "priority",
        name: "Strong fit",
        title: "Thanks, this looks like a good fit",
        message: "Someone will call or email you within the day to talk it through.",
      },
      {
        id: "later",
        name: "Not a fit right now",
        title: "Thanks for getting in touch",
        message: "We will read this and reply within a few working days, with a pointer elsewhere if we are not the right people.",
      },
    ],
    logic: [
      {
        name: "Skip the decision question for small jobs and advice",
        when: [{ q: "work_type", op: "any-of", value: "A one-off fix|Advice" }],
        action: "hide",
        target: "Who else is involved in the decision?",
      },
      {
        name: "Strong leads see the call-back ending",
        when: [{ calc: "lead_score", op: "at-least", value: "9" }],
        action: "ending",
        ending: "priority",
      },
      {
        name: "Weak leads see the slower ending",
        when: [{ calc: "lead_score", op: "at-most", value: "3" }],
        action: "ending",
        ending: "later",
      },
    ],
    aiReply: {
      prompt:
        "You are writing from [your business name] to someone who has sent us an enquiry. " +
        "Thank them by name and say back, in one sentence, the problem they want solved, so they know a person will read it. " +
        "If the timeline is this month or this quarter, offer a short call and include [your booking link]. Otherwise say we will reply properly within one working day. " +
        "Do not quote prices or promise that we can take the work on. Under 120 words, plain and friendly.",
      delivery: "both",
      subject: "Thanks for your enquiry",
    },
    aiClassify: true,
  },
  {
    slug: "event-registration",
    name: "Event Registration",
    topic: "Events",
    icon: "calendar",
    accent: "var(--yellow-200)",
    blurb: "Names, tickets, access needs and dietary requirements, asked once.",
    audience: "Anyone running an event",
    welcome: {
      title: "Save your place",
      message: "Ten quick questions and your ticket is on its way.",
      button: "Register",
    },
    thanks: {
      title: "You're registered",
      message: "Your ticket is on its way to the address you gave us.",
    },
    blocks: [
      f("short-text", "What is your name?", { required: true }),
      f("email", "Which email should we send the ticket to?", { required: true }),
      f("multi-choice", "Which sessions are you joining?", {
        options: ["Morning keynote", "Workshops", "Lunch", "Afternoon panel", "Drinks"],
      }),
      f("single-choice", "Are you attending in person or online?", {
        key: "attendance",
        required: true,
        options: ["In person", "Online"],
      }),
      f("number", "How many tickets would you like?", {
        key: "tickets",
        required: true,
        help: "Including your own. Up to 10.",
        validation: { min: 1, max: 10 },
      }),
      page("Before you arrive"),
      f("short-text", "Any dietary requirements?"),
      f("yes-no", "Do you need accessible seating?"),
      f("short-text", "Who are you bringing?"),
      f("short-text", "What is your organisation?"),
      f("long-text", "Anything we should know before you arrive?"),
    ],
    logic: [
      {
        name: "Ask about food only for people coming in person",
        when: [{ q: "attendance", op: "is", value: "In person" }],
        action: "show",
        target: "Any dietary requirements?",
      },
      {
        name: "Ask about seating only for people coming in person",
        when: [{ q: "attendance", op: "is", value: "In person" }],
        action: "show",
        target: "Do you need accessible seating?",
      },
      {
        name: "Ask who they are bringing only when they book more than one ticket",
        when: [{ q: "tickets", op: "at-least", value: "2" }],
        action: "show",
        target: "Who are you bringing?",
      },
    ],
    payment: {
      currency: "usd",
      amount: 2500,
      label: "Ticket",
      quantity: { from: "question", q: "tickets", max: 10 },
    },
  },
  {
    slug: "product-research",
    name: "Product Survey",
    topic: "Marketing",
    icon: "chart-pie",
    accent: "var(--mint-200)",
    blurb: "Ten open questions that get people talking about the problem, not your product.",
    audience: "Product and research teams",
    welcome: {
      title: "Tell us how you work",
      message: "Ten questions about the problem, not about us. Around six minutes.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "This goes straight to the people building the thing.",
    },
    blocks: [
      f("long-text", "What are you trying to get done?", { required: true }),
      f("long-text", "How do you do it today?"),
      f("long-text", "What breaks most often?"),
      f("single-choice", "How often does this come up?", {
        options: ["Every day", "Every week", "Every month", "A few times a year"],
      }),
      page("What you have tried"),
      f("long-text", "What have you already tried?"),
      f("long-text", "What made you stop using it?"),
      f("scale", "How much time does this cost you a week?", { scaleMin: 1, scaleMax: 5 }),
      f("long-text", "What would make this worth paying for?"),
      page("About you"),
      f("dropdown", "What is your role?", {
        options: ["Founder", "Product", "Design", "Engineering", "Research", "Something else"],
      }),
      f("email", "Can we follow up?", { help: "Only if you want us to." }),
    ],
    logic: [
      {
        name: "Ask why they stopped only when they tried something",
        when: [{ q: "What have you already tried?", op: "is-not-empty" }],
        action: "show",
        target: "What made you stop using it?",
      },
    ],
    aiClassify: true,
  },
  {
    slug: "contact-form",
    name: "Contact Form",
    topic: "Business",
    icon: "mail",
    accent: "var(--blue-300)",
    blurb: "Name, email, subject and message. The one every site needs.",
    audience: "Any website",
    welcome: {
      title: "Get in touch",
      message: "Tell us what you need and we will come back to you within one working day.",
      button: "Start",
    },
    thanks: { title: "Message sent", message: "Thank you. We reply to everything within one working day." },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email address", { help: "We reply to this address", required: true }),
      f("dropdown", "What is this about?", {
        required: true,
        options: ["New project", "Existing project", "Billing", "Press", "Something else"],
      }),
      f("long-text", "How can we help?", { help: "A couple of sentences is plenty", required: true }),
      f("yes-no", "Happy to receive occasional studio news?"),
    ],
  },
  {
    slug: "branding-questionnaire",
    name: "Branding Questionnaire",
    topic: "Agency",
    icon: "palette",
    accent: "var(--mint-200)",
    blurb: "Positioning, audience and taste, without the jargon.",
    audience: "Brand studios",
    welcome: {
      title: "Brand discovery",
      message: "The more honest you are here, the better the work gets.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We will read every word and come back with a direction to react to.",
    },
    blocks: [
      page("The business"),
      f("company", "Company name", { required: true }),
      f("email", "Email address", { required: true }),
      f("long-text", "What do you do, in one sentence?", { required: true }),
      f("long-text", "Who is it for?", { help: "Be as specific as you can", required: true }),
      page("Where you are now"),
      f("single-choice", "Is this a new brand or a refresh?", {
        key: "brand_stage",
        required: true,
        options: ["Brand new", "Refresh of an existing brand", "Full rebrand"],
      }),
      f("long-text", "What is not working today?"),
      f("long-text", "Who else does this well?", { help: "Inside or outside your industry" }),
      page("Taste and scope"),
      f("multi-choice", "Which words should the brand feel like?", {
        options: ["Warm", "Precise", "Playful", "Quiet", "Bold", "Classic", "Technical"],
      }),
      f("long-text", "Anything you actively dislike?"),
      f("multi-choice", "What do you need delivered?", {
        required: true,
        options: ["Logo suite", "Colour and type system", "Brand guidelines", "Packaging", "Social templates", "Website"],
      }),
      f("dropdown", "Budget range", {
        required: true,
        options: ["Under $3,000", "$3,000 to $10,000", "$10,000 to $25,000", "Over $25,000"],
      }),
      f("file", "Existing brand assets", { help: "Logos, type, guidelines, whatever you have" }),
    ],
    logic: [
      {
        name: "A brand new brand skips what is not working",
        when: [{ q: "brand_stage", op: "is", value: "Brand new" }],
        action: "hide",
        target: "What is not working today?",
      },
      {
        name: "A brand new brand skips the asset upload",
        when: [{ q: "brand_stage", op: "is", value: "Brand new" }],
        action: "hide",
        target: "Existing brand assets",
      },
    ],
    aiReply: {
      prompt:
        "You are writing from [your studio name] to a client who has filled in our brand discovery questionnaire. " +
        "Thank them, then reflect back in two or three sentences what the business does, who it is for and the words they chose for how the brand should feel, so they can see we listened. " +
        "List what they asked us to deliver, and say we will come back with a first direction to react to. " +
        "Do not comment on their budget, give design opinions or promise dates. Under 150 words, warm and precise.",
      delivery: "both",
      subject: "Your brand discovery answers",
    },
  },
  {
    slug: "job-application",
    name: "Job Application",
    topic: "HR",
    icon: "user-round",
    accent: "var(--neutral-150)",
    blurb: "Eligibility, role, availability, portfolio, resume upload and a short voice intro.",
    audience: "Anyone hiring",
    welcome: {
      title: "Apply to join us",
      message: "Three pages, about seven minutes. No cover letter needed.",
      button: "Start",
    },
    thanks: {
      title: "Application received",
      message: "We review every application ourselves and reply within ten working days.",
    },
    blocks: [
      page("About you"),
      f("name", "Full name", { required: true }),
      f("email", "Email address", { required: true }),
      f("phone", "Phone number"),
      f("short-text", "Where are you based?", { help: "City and country", required: true }),
      f("single-choice", "Are you authorised to work there?", {
        required: true,
        options: ["Yes", "I would need sponsorship"],
      }),
      page("The role"),
      f("dropdown", "Which role are you applying for?", {
        key: "role",
        required: true,
        options: ["Product designer", "Design engineer", "Brand designer", "Design lead", "Internship"],
      }),
      f("dropdown", "Years of relevant experience", {
        required: true,
        options: ["Less than 1", "1 to 3", "3 to 5", "5 to 8", "More than 8"],
      }),
      f("single-choice", "Preferred working pattern", { options: ["Full time", "Part time", "Contract"] }),
      f("dropdown", "Earliest start date", {
        required: true,
        options: ["Immediately", "Within two weeks", "Within a month", "Within three months"],
      }),
      f("short-text", "Salary expectation", { help: "A range is fine" }),
      page("Your work"),
      f("url", "Portfolio or website", { required: true }),
      f("url", "LinkedIn profile"),
      f("file", "Resume", { help: "PDF, up to 10 MB", required: true, accept: [".pdf", ".doc", ".docx"] }),
      f("voice", "Introduce yourself in a minute", {
        help: "Optional. Press record and tell us who you are, in your own words.",
        maxSeconds: 60,
      }),
      f("long-text", "Why this role, and why us?", {
        help: "A short paragraph beats a cover letter",
        required: true,
      }),
      f("long-text", "Tell us about one project you are proud of"),
      f("single-choice", "How did you hear about this role?", {
        options: ["Our website", "LinkedIn", "A referral", "A job board", "Somewhere else"],
      }),
    ],
    logic: [
      {
        name: "Internship applicants skip the salary question",
        when: [{ q: "role", op: "is", value: "Internship" }],
        action: "hide",
        target: "Salary expectation",
      },
      {
        name: "Internship applicants skip years of experience",
        when: [{ q: "role", op: "is", value: "Internship" }],
        action: "hide",
        target: "Years of relevant experience",
      },
    ],
    aiReply: {
      prompt:
        "You are writing from [your company name] to someone who has applied for a role with us. " +
        "Thank them by name, confirm the role they applied for, and mention one specific thing from the project they told us about, so they know a person will read it. " +
        "Say we review every application ourselves and reply within ten working days. " +
        "Never judge their suitability, hint at an outcome, or comment on salary. Under 120 words, warm and plain.",
      delivery: "email",
      subject: "We have your application",
      review: "always",
    },
    aiClassify: true,
  },
  {
    slug: "rsvp",
    name: "RSVP",
    topic: "Personal",
    icon: "party-popper",
    accent: "var(--yellow-200)",
    blurb: "Coming or not, headcount, and a line for a message.",
    audience: "Parties, weddings and gatherings",
    welcome: {
      title: "Are you coming?",
      message: "Let us know by the end of the month so we can plan numbers.",
      button: "Reply",
    },
    thanks: {
      title: "Thank you",
      message: "Your reply is in. We will send the final details closer to the day.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("yes-no", "Can you make it?", { key: "attending", required: true }),
      f("number", "How many of you are coming?", { help: "Including you.", validation: { min: 1, max: 20 } }),
      f("dropdown", "Dietary requirements", {
        options: ["None", "Vegetarian", "Vegan", "Gluten free", "Other"],
      }),
      f("long-text", "Leave a message"),
    ],
    logic: [
      {
        name: "People who cannot come skip the head count",
        when: [{ q: "attending", op: "is", value: "No" }],
        action: "hide",
        target: "How many of you are coming?",
      },
      {
        name: "People who cannot come skip the dietary question",
        when: [{ q: "attending", op: "is", value: "No" }],
        action: "hide",
        target: "Dietary requirements",
      },
    ],
  },
  {
    slug: "project-discovery",
    name: "Project Discovery",
    topic: "Agency",
    icon: "compass",
    accent: "var(--blue-300)",
    blurb: "A longer intake for complex or multi-phase work.",
    audience: "Agencies and consultancies",
    welcome: {
      title: "Project discovery",
      message: "Thirteen questions. Skip anything you are not sure about yet.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We will review this and suggest a discovery call with the right people.",
    },
    blocks: [
      page("About you"),
      f("name", "Your name", { required: true }),
      f("email", "Email address", { required: true }),
      f("company", "Company", { required: true }),
      f("short-text", "Your role"),
      page("The work"),
      f("dropdown", "Project type", {
        required: true,
        options: ["Website", "Brand", "Product", "Campaign", "Something else"],
      }),
      f("long-text", "What are you trying to achieve?", { required: true }),
      f("long-text", "What has been tried already?"),
      f("long-text", "How will you know it worked?", { help: "The measure you actually care about" }),
      f("multi-choice", "Who needs to sign this off?", {
        options: ["Founder", "Marketing", "Product", "Finance", "Board"],
      }),
      page("Shape and scale"),
      f("dropdown", "Budget range", {
        required: true,
        options: ["Under $10,000", "$10,000 to $30,000", "$30,000 to $80,000", "Over $80,000"],
      }),
      f("date", "Ideal start date"),
      f("date", "Hard deadline, if there is one"),
      f("file", "Anything useful to read first"),
    ],
    aiReply: {
      prompt:
        "You are writing from [your agency name] to a prospect who has filled in our project discovery form. " +
        "Thank them by name and sum up in two or three sentences what they want to achieve and how they will measure it, so they can correct anything we have misread. " +
        "Suggest a discovery call with the people who sign it off, and include [your booking link]. " +
        "Only mention prices or ways of working if they are in the knowledge below; never promise a start date or a fee. Under 150 words, plain and confident.",
      delivery: "email",
      subject: "Your project, and a call to talk it through",
      review: "unsure",
    },
  },
  {
    slug: "support-request",
    name: "Support Request",
    topic: "Business",
    icon: "life-buoy",
    accent: "var(--neutral-150)",
    blurb: "Triage by topic and urgency, with a screenshot upload.",
    audience: "Anyone running support",
    welcome: {
      title: "Tell us what is wrong",
      message: "The more detail here, the faster we can fix it.",
      button: "Start",
    },
    thanks: {
      title: "Request logged",
      message: "You will get a confirmation email with your ticket number.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email address", { required: true }),
      f("dropdown", "What do you need help with?", {
        required: true,
        options: ["Something is broken", "Billing", "My account", "A feature question", "Something else"],
      }),
      f("dropdown", "How urgent is it?", {
        key: "urgency",
        required: true,
        options: ["Blocking my work", "Painful but not blocking", "A minor annoyance", "Just a question"],
      }),
      f("long-text", "What happened?", {
        key: "details",
        help: "What you expected, and what happened instead",
        required: true,
      }),
      page("Anything that helps"),
      f("url", "Which page or form?", { help: "Paste the link if you have it" }),
      f("file", "Screenshot or recording", {
        help: "PNG, JPG or MP4, up to 10 MB",
        accept: [".png", ".jpg", ".jpeg", ".mp4"],
      }),
      f("phone", "A phone number, if a call would help", {
        help: "Only if you would like us to call. We use it for this request and nothing else.",
      }),
    ],
    logic: [
      {
        name: "Ask for a phone number only when the problem is blocking",
        when: [{ q: "urgency", op: "is", value: "Blocking my work" }],
        action: "show",
        target: "A phone number, if a call would help",
      },
      {
        name: "Urgent requests see the urgent ending",
        join: "or",
        when: [
          { q: "urgency", op: "is", value: "Blocking my work" },
          { ai: "Does this stop them working, or put their money or data at risk?", q: "details", fallback: false },
        ],
        action: "ending",
        ending: "urgent",
      },
    ],
    endings: [
      {
        id: "urgent",
        name: "Urgent",
        title: "Logged as urgent",
        message: "This goes to the top of our list. You will get a confirmation email with your ticket number, and we will be in touch as soon as someone is free.",
      },
    ],
    aiReply: {
      prompt:
        "You are writing from the support team at [your business name] to someone who has sent a support request. " +
        "Thank them, say back in one sentence what went wrong, and confirm we have it. " +
        "If the knowledge below covers their problem, give the steps to fix it, numbered and short. If it does not, do not guess: say a person will look at it and reply. " +
        "Never promise a refund, a fix date or a change to their account. Under 150 words, calm and practical.",
      delivery: "both",
      subject: "We have your support request",
      review: "unsure",
    },
    aiClassify: true,
  },
  {
    slug: "order-form",
    name: "Order Form",
    topic: "Business",
    icon: "shopping-bag",
    accent: "var(--yellow-200)",
    blurb: "Product, quantity, specification, artwork and delivery.",
    audience: "Print shops and makers",
    welcome: {
      title: "Place an order",
      message: "Two pages: what you need, then where it is going.",
      button: "Start",
    },
    thanks: {
      title: "Order received",
      message: "We will confirm a delivery date by email today, and a price for any custom job.",
    },
    blocks: [
      page("What you need"),
      f("dropdown", "Product", {
        key: "product",
        required: true,
        options: [
          "Print run: business cards",
          "Print run: posters",
          "Print run: booklets",
          "Custom job",
        ],
        // Price per item, in dollars. A custom job is quoted, so it is 0.
        scores: [0.12, 3.5, 6, 0],
      }),
      f("number", "Quantity", { key: "quantity", required: true, validation: { min: 1 } }),
      f("dropdown", "Paper stock", {
        key: "paper_stock",
        required: true,
        options: ["Uncoated 300gsm", "Coated 350gsm", "Recycled 300gsm", "Not sure, advise me"],
        // How much each stock adds to the price per item.
        scores: [1, 1.2, 1.1, 1],
      }),
      f("long-text", "Specification and notes", { help: "Sizes, finishes, anything unusual" }),
      f("file", "Artwork", { help: "PDF preferred, up to 10 MB", accept: [".pdf", ".ai", ".png"] }),
      page("Delivery and contact"),
      f("name", "Contact name", { required: true }),
      f("email", "Email address", { required: true }),
      f("phone", "Phone number", { required: true }),
      f("address", "Delivery address", { required: true }),
      f("date", "Needed by", { required: true }),
    ],
    logic: [
      {
        name: "A custom job needs the specification",
        when: [{ q: "product", op: "is", value: "Custom job" }],
        action: "require",
        target: "Specification and notes",
      },
    ],
    calc: [{ name: "total", formula: "round(product * quantity * paper_stock, 2)" }],
    payment: { currency: "usd", fromCalc: "total", label: "Your order" },
  },
];

/** By industry: health, trades, legal and finance, tech, and more for the thinner groups. */
const BY_INDUSTRY = [...HEALTH_TEMPLATES, ...TRADES_TEMPLATES, ...LEGAL_TEMPLATES, ...TECH_TEMPLATES, ...EXTRA_TEMPLATES];

BUILTIN_TEMPLATES.push(...MORE_TEMPLATES, ...BY_INDUSTRY);

/** The order the library shows them in. */
const ORDER = [
  "contact-form",
  "client-onboarding",
  "website-questionnaire",
  "branding-questionnaire",
  "customer-feedback",
  "job-application",
  "event-registration",
  "rsvp",
  "lead-qualification",
  "product-research",
  "project-discovery",
  "support-request",
  "order-form",
  ...MORE_ORDER,
  ...BY_INDUSTRY.map((t) => t.slug),
];
BUILTIN_TEMPLATES.sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));

export function builtinTemplate(slug: string) {
  return BUILTIN_TEMPLATES.find((t) => t.slug === slug) ?? null;
}
