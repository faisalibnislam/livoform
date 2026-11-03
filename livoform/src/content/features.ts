/**
 * The feature pages (/features/<slug>) and use-case pages (/use-cases/<slug>).
 * One shape for both: a hero, a few sections, steps, related templates and
 * help, questions, and the plan it needs. Every claim here matches the app
 * and the pricing page; keep them in step.
 */

import { MORE_FEATURE_PAGES } from "./featuresMore";

export type Story = {
  slug: string;
  /** The short name, for cards, the footer and breadcrumbs. */
  name: string;
  /** The page's own headline. */
  title: string;
  /**
   * The search-result and browser-tab title: the words people search for,
   * where the headline is written for people already on the page. Keep it
   * under 50 characters; " | Livoform" is added after it.
   */
  seo: string;
  /** Meta description, about 150 characters. */
  meta: string;
  kicker: string;
  lead: string;
  icon: string;
  /** Which plan it needs: "Every plan", "Pro"… */
  plan: string;
  sections: { title: string; body: string; points?: string[] }[];
  steps?: string[];
  templates: string[];
  help: string[];
  /** Other feature pages to point to. */
  related: string[];
  faqs: { q: string; a: string }[];
  updated: string;
  /** A free resource to point to, such as the client onboarding kit. */
  resource?: { label: string; href: string; body: string; cta: string };
  /** A second button beside Start free, for a page about another company's app. */
  cta?: { label: string; href: string };
};

const CORE_FEATURE_PAGES: Story[] = [
  {
    slug: "ai-form-builder",
    name: "AI form builder",
    title: "Describe a form. Livoform builds it.",
    seo: "AI form builder: build a form from a sentence",
    meta: "Livoform's AI form builder turns a sentence into a working form with questions, pages and logic. Free for {ai:free.builds} forms a month; {plan:ai.brief} builds from briefs and documents.",
    kicker: "AI form builder",
    lead: "Write what you need in plain words, or on {plan:ai.brief} paste a brief, a document or an old form. Livoform AI drafts the questions, splits them into pages and writes the logic, in your wording. Then keep changing it by asking.",
    icon: "sparkles",
    plan: "Every plan",
    sections: [
      {
        title: "From a sentence, a brief or a document",
        body: "Start from “an intake form for a branding studio, with budget and timeline”. On {plans:ai.brief}, paste the brief a client sent you, upload a document or pick one of your existing forms, and Livoform AI builds from that.",
      },
      {
        title: "Edit by asking",
        body: "Once there is a draft, ask for changes the way you would ask a colleague: “make the budget question a range”, “add a thank-you page”, “only ask about print if they need it”. Each change lands on the canvas where you can see it, and rewrites are shown side by side before you accept them.",
        points: ["Reword questions and options", "Add or reorder pages", "Write logic rules from a sentence", "Suggest a theme from a brand description"],
      },
      {
        title: "More of the builder",
        body: "Livoform AI can draft matrix, ranking and NPS (0 to 10) questions, hidden fields with a key, and content blocks: statements, image captions and YouTube or Vimeo videos. It writes logic that jumps ahead or to one of several endings, scoring with points and calculations, and quizzes with right answers and a pass mark. Anything your company's plan doesn't include is left out of the draft.",
      },
      {
        title: "On every screen, about what is open",
        body: "Livoform AI sits in the corner of every screen in the app. It reads the page you have open, including what is on screen, and answers about it. It can also act on that page: views, filters, exports and moving between pages happen at once, and anything that changes your data waits for you to press Confirm.",
        points: ["Filter, search and tag responses in the inbox", "Change a form's settings, like closing it or its notifications", "Set the date range on analytics, or export", "Answer questions across up to 10 of your forms", "Chat in any language"],
      },
      {
        title: "It drafts, you decide",
        body: "Everything the AI makes is an ordinary draft. Nothing is published until you publish it, and every question can be edited by hand like any other.",
      },
    ],
    steps: ["Open Livoform AI from the corner of any screen", "Describe the form (or, on {plan:ai.brief}, paste a brief)", "Review the draft on the canvas", "Ask for changes, then publish"],
    templates: ["client-onboarding", "quote-request", "creative-brief"],
    help: ["ai-what", "ai-credits", "ai-access"],
    related: ["logic", "ai-replies"],
    faqs: [
      { q: "How many forms can the AI build?", a: "{ai:free.builds} a month on Free and {ai:pro.builds} on {plan:pro}, for the whole company however many people are in it. On Business each seat adds {ai:business.builds} to the company's allowance. Past that, AI credits keep it going, from $5 for 100.{core: {plan:core} has no AI.}" },
      { q: "Does talking to it cost anything?", a: "Plain chat is free, and so is asking about the page you have open. Building a form counts as a build, and changing one counts as an edit. An action it proposes on a page uses an AI edit, and so does a question across your forms." },
      { q: "Can people answering my form ask it things?", a: "On {plan:forms.helper}, if you switch on Settings → AI → Let people ask Livoform AI. It is off by default. People can ask what a question means or what happens after they send it, and it answers from your form's own words. It never answers the questions for them. Each question it answers uses one of your responses AI works on." },
      { q: "Which AI does it use?", a: "Google's Gemini models, through Google's API. It sends Google your prompt, the form and what is on the page you have open, which can include respondents' answers and details." },
    ],
    updated: "2026-10-26",
  },
  {
    slug: "builder",
    name: "Drag-and-drop builder",
    title: "Drag a question in. Drop it where it goes.",
    seo: "Drag-and-drop form builder with voice answers",
    meta: "Livoform's form builder: drag fields onto the canvas, reorder them by their grip, split long forms into pages, and take voice answers. Free on every plan.",
    kicker: "Form builder",
    lead: "Every question type in a library on the left, your form on the canvas in the middle. Drag a field in and a blue line shows where it lands. Drag a card by its grip to move it. That is most of it.",
    icon: "layout-template",
    plan: "Every plan",
    sections: [
      {
        title: "Fields for everything a form asks",
        body: "Contact fields that check the format as people type, short and long text, choices, ratings and scales, numbers, dates, addresses, file uploads, signatures and voice recordings. Add statements, pictures and YouTube or Vimeo videos between questions.",
        points: ["Name, email, phone, company, website", "Dropdown, single and multiple choice, yes/no, ranking", "Rating, opinion scale, NPS and matrix", "Date, time, address, file upload and signature", "Voice recording, from 15 seconds to 5 minutes"],
      },
      {
        title: "Controls that work the same everywhere",
        body: "Date, time, dropdown, number and colour controls are Livoform's own, in your forms and in the app, so they look and behave the same in every browser. Dates and times are typed the way the person answering writes them, and in a dropdown, typing jumps to the matching option.",
      },
      {
        title: "Answers people can say out loud",
        body: "Add a Voice recording question and the people answering press a button and talk. They see a timer, can listen back, and can record again before they send it. You choose the longest recording, anywhere from 15 seconds to 5 minutes, and it plays right in the response.",
        points: ["You pick the limit: 15 or 30 seconds, or 1, 2, 3 or 5 minutes", "Stops by itself at the limit", "Listen back and record again before sending", "Plays in the inbox; a link in exports"],
      },
      {
        title: "Move things by hand",
        body: "Drop a field between two cards, or hover the gap and use the insert point. Drag any card up or down, or use Move up and Move down from its menu. Duplicate copies the question and its options.",
      },
      {
        title: "Undo anything",
        body: "Undo and redo the last 40 changes to your questions, options, pages and logic, from the header or with ⌘Z and ⇧⌘Z. A deleted question comes back with its logic rules and the answers it already had.",
      },
      {
        title: "Pages, not a wall of questions",
        body: "Add a page break and everything below it becomes the next page, with a progress bar for the people filling it in. Drag pages around whole from the page list. Or switch the form to conversational, one question at a time.",
      },
      {
        title: "A check before you publish",
        body: "The publish dialog checks the form for what costs answers, like repeated wording or a choice with one option, with an AI read of your wording. In the builder, press ? for the keyboard shortcuts.",
      },
    ],
    steps: ["Create a form, or start from a template", "Drag fields from the library onto the canvas", "Reorder by the grip and add page breaks", "Pick a theme, then publish"],
    templates: ["contact-form", "client-onboarding", "event-registration"],
    help: ["add-reorder", "undo-redo", "field-types", "voice-recording", "pages"],
    related: ["ai-form-builder", "logic"],
    faqs: [
      { q: "Is the builder free?", a: "Yes. Every question type, pages, logic, themes and your own link are on the free plan, with no limit on forms or responses." },
      { q: "Can people answer by voice?", a: "Yes, on every plan. Add a Voice recording question and choose how long a recording can be, from 15 seconds to 5 minutes. People record in the browser and can listen back before they send it." },
      { q: "Can I undo a change?", a: "Yes. Undo and redo cover your last 40 changes to questions, options, pages and logic, with ⌘Z and ⇧⌘Z too. A deleted question comes back with its rules." },
      { q: "Can people work on a form together?", a: "Yes. Members of your company can edit it, and you can invite guests to one form: three on Free, as many as you like on {plan:collaborators}." },
    ],
    updated: "2026-10-26",
  },
  {
    slug: "logic",
    name: "Conditional and AI logic",
    title: "Logic that reads like a sentence, and AI that reads the answer.",
    seo: "Conditional logic and AI logic for forms",
    meta: "Conditional logic in plain words: skip, show and hide questions on every plan. {core:Calculations and several endings on {plan:logic.calc}, and AI logic that reads what people wrote on {plan:logic.ai}.|On {plan:pro}, calculations, several endings and AI logic that reads what people wrote.}",
    kicker: "Logic",
    lead: "Every person should only see what applies to them. Livoform's rules read like sentences, a map shows every path, and on {plan:logic.ai} the AI can read a written answer and decide where someone goes next.",
    icon: "git-branch",
    plan: "Every plan · AI logic on {plan:logic.ai}",
    sections: [
      {
        title: "Rules in plain words",
        body: "When someone answers a question a certain way, skip ahead, go back, show a follow-up, or hide what does not apply. Group conditions with and/or, and the first rule that matches wins.",
        points: ["Jump to any page, ahead or back", "Finish the form there and then", "Show or hide questions", "Groups of conditions", "Test a path before you publish"],
      },
      {
        title: "See every path",
        body: "The logic map draws the whole form as a flow, with every branch, so you can spot a dead end before a respondent does. The tester walks a made-up person through it. A jump back that someone could never get out of is flagged, and the live form moves on after five rounds anyway.",
      },
      {
        title: "AI decides ({plan:logic.ai})",
        body: "Describe the decision in words, “is this a good fit for us?”, and the AI reads the person's answer and picks the path. It can also pull facts out of a written answer, like a budget or a company size, and use them in later rules and calculations. When a written answer is vague, it can ask one follow-up question, which people can always skip.",
      },
      {
        title: "Calculations, endings and more ({plan:logic.calc})",
        body: "Add answers up into a price or a score, send people to one of several endings, hide options that are full, and quote earlier answers in later questions.",
      },
    ],
    templates: ["lead-qualification", "client-onboarding", "quote-request"],
    help: ["logic-basics", "logic-skip", "logic-jumps", "logic-show-hide", "logic-map", "logic-ai", "calculations"],
    related: ["quizzes", "ai-form-builder"],
    faqs: [
      { q: "Is logic on the free plan?", a: "Yes. Skip, show and hide rules, groups and the logic map are on every plan. Hidden fields are on every plan too. {core:Calculations, several endings and piping are on {plan:logic.calc}, and AI logic on {plan:logic.ai}.|Calculations, several endings, piping and AI logic are on {plan:pro}.}" },
      { q: "How is AI logic counted?", a: "Each response that goes through AI logic counts once towards your company's monthly responses, however many checks it needs." },
    ],
    updated: "2026-09-30",
  },
  {
    slug: "quizzes",
    name: "Quizzes and exams",
    title: "Quizzes with right answers, a timer and results.",
    seo: "Online quiz maker with marking and a timer",
    meta: "Make a quiz or exam in Livoform: right answers, marks, a timer, shuffling, a pass mark, marking by hand and results released when you are ready. On {plan:quiz}.",
    kicker: "Quizzes and exams",
    lead: "Turn any form into a quiz. Mark the right answers, set what each question is worth, add a timer and a pass mark, and decide whether people see their results straight away or when you release them.",
    icon: "graduation-cap",
    plan: "{plan:quiz}",
    sections: [
      {
        title: "Right answers and marks",
        body: "Pick the right option, every right option on a multiple-choice question, or accepted answers for a short text. Written answers and uploads are marked by hand.",
      },
      {
        title: "Fair attempts",
        body: "A countdown kept by Livoform, not the person's browser. Questions and options shuffled into each person's own order. One attempt per device and email address.",
        points: ["Timer that submits at zero", "Shuffled questions and options", "One attempt each", "A pass mark"],
      },
      {
        title: "Results when you are ready",
        body: "Show the mark on the thank-you screen, with or without the right answers, or hold results until everything is marked and release them at a time you set. People can get their results by email.",
      },
    ],
    templates: ["quiz", "course-evaluation", "course-registration"],
    help: ["quizzes", "quiz-results"],
    related: ["logic", "insights"],
    faqs: [
      { q: "Can I mark long answers?", a: "Yes. Open a response and type a mark for anything waiting; the totals update." },
      { q: "Can I see which questions people got wrong?", a: "The quiz summary shows the average, pass rate, spread of scores and how many got each question right." },
    ],
    updated: "2026-09-30",
  },
  {
    slug: "ai-replies",
    name: "AI replies",
    title: "A personal reply to every response.",
    seo: "AI replies to every form response",
    meta: "Livoform's AI writes each person a reply from your instructions and your own facts, on the thank-you screen or by email. Included with {plan:ai.reply}.",
    kicker: "AI replies",
    lead: "Brief the AI like a colleague: who the reply is from, what to look at, what to offer. It writes each person who answers a reply of their own, on the thank-you screen, by email or both.",
    icon: "mail",
    plan: "{plan:ai.reply}",
    sections: [
      {
        title: "Your instructions, your facts",
        body: "Add the background it may use: services, prices, links, answers to common questions. It only uses what you give it and never invents offers.",
      },
      {
        title: "Where it goes",
        body: "On the thank-you screen as soon as it is written, by email from your own address in place of the usual confirmation, or both. Plain text or your branded template.",
      },
      {
        title: "You stay in charge",
        body: "Try it on your latest response before turning it on. Every reply is kept with the response, and you can edit it, send it again or write it again.",
      },
    ],
    steps: ["Open a form's Settings → AI reply", "Write your instructions and background", "Try it on a real response", "Turn it on"],
    templates: ["lead-qualification", "project-discovery", "support-request"],
    help: ["ai-replies", "ai-replies-allowance"],
    related: ["insights", "logic"],
    faqs: [
      { q: "How many replies do I get?", a: "{ai:pro.responses} responses AI works on a month on {plan:pro}, for the whole company. On Business each seat adds {ai:business.responses}. Credits cover more, 1 credit a response." },
      { q: "What if a reply fails?", a: "It does not count, and the person gets your usual confirmation instead." },
    ],
    updated: "2026-09-30",
  },
  {
    slug: "insights",
    name: "AI insights",
    title: "Know what your responses are telling you.",
    seo: "AI insights and analytics for form responses",
    meta: "AI insights read every response for sentiment, intent, topics, a lead score and urgency, and write a report of what stands out. Included with {plan:ai.insights}.",
    kicker: "AI insights",
    lead: "Stop reading every answer to find the three that matter. The AI reads each response for how the person feels, what they want and how promising they are, then writes a report across all of them.",
    icon: "scan-search",
    plan: "{plan:ai.insights}",
    sections: [
      {
        title: "On every response",
        body: "Sentiment, what the person wants, the topics they touch, a lead score out of 100 by your goal, and how urgent it is.",
        points: ["Sentiment", "Intent and topics", "Lead score", "Urgency"],
      },
      {
        title: "A report on request",
        body: "Select Write a report and the AI reads across your latest responses: themes, opportunities, things to watch and what to do next.",
      },
      {
        title: "In your exports",
        body: "Sentiment, lead score, urgency, the AI summary and the reply all come out as columns in CSV and Excel.",
      },
    ],
    templates: ["customer-satisfaction-survey", "nps-survey", "lead-qualification"],
    help: ["ai-insights"],
    related: ["ai-replies", "integrations"],
    faqs: [
      { q: "How many reports can I run?", a: "{ai:pro.reports} a month on {plan:pro}, for the whole company. On Business each seat adds {ai:business.reports}. Credits cover more, 3 credits a report." },
      { q: "Does it work on any form?", a: "Yes, on {plan:ai.insights}. Turn on Read every response with AI in a form's AI insights, or turn on AI replies, which read each response as the reply is written." },
    ],
    updated: "2026-09-30",
  },
  {
    slug: "payments",
    name: "Payments",
    title: "Paid for first, then sent.",
    seo: "Forms that take payment with Stripe",
    meta: "Take payments with Livoform forms through your own Stripe: fixed, calculated or pay what you want, quantities, promotion codes and Stripe Tax. On {plan:payments}.",
    kicker: "Payments",
    lead: "Connect your own Stripe account and people pay as they send the form: a fixed price, the total your form worked out, or what they choose. Their answers arrive once the payment has gone through, and the money goes straight to you.",
    icon: "credit-card",
    plan: "{plan:payments}",
    sections: [
      {
        title: "Your Stripe, your money",
        body: "Livoform never holds the payment. A restricted Stripe key lets Livoform open a checkout and nothing else, and refunds happen in Stripe as usual.",
      },
      {
        title: "Fixed, calculated, or what they choose",
        body: "Charge a set amount, the result of a calculation (places times price, a quote that adds up the options someone picked), or let people pay what they want above a minimum you set.",
        points: ["How many: one, a number they answered, or picked at checkout", "Promotion codes you made in Stripe", "Stripe Tax, added on top or already in the price"],
      },
      {
        title: "Answers arrive paid for",
        body: "The last button says Pay and send. The answers wait while the person pays, and become a response only once Stripe confirms it, by webhook the moment it happens. Nobody turns up unpaid, and if they leave without paying, nothing is sent.",
      },
    ],
    templates: ["order-form", "workshop-registration", "event-registration"],
    help: ["payments", "calculations"],
    related: ["logic", "integrations"],
    faqs: [
      { q: "Does Livoform charge a fee on payments?", a: "No. Stripe's own fees apply; Livoform adds nothing." },
      { q: "Can people use a discount code?", a: "Yes. Turn on promotion codes and they can enter any code you made in Stripe on the payment page." },
      { q: "What if someone closes the tab while paying?", a: "If the payment went through, Stripe tells Livoform and the response arrives anyway. If it didn't, nothing is sent, and the answers are forgotten after two days." },
      { q: "Can I test it first?", a: "Yes. Use a Stripe test key and try it without real money." },
    ],
    updated: "2026-10-15",
  },
  {
    slug: "integrations",
    name: "Connections",
    title: "Send every response where it needs to go.",
    seo: "Connect forms to Sheets, Slack and your CRM",
    meta: "Connect Livoform to Google Sheets, Notion, Airtable, HubSpot, Slack, Discord, Teams and webhooks, so every response lands in your tools as it arrives.",
    kicker: "Connections",
    lead: "Post new responses to Slack, Discord or Teams, keep a Google Sheet, Notion database or Airtable table up to date, add contacts to HubSpot, or send them anywhere through a signed webhook (to an automation tool or your own code), the moment they arrive.",
    icon: "webhook",
    plan: "{plan:connect.webhooks}",
    sections: [
      { title: "Slack", body: "A short message in the channel you choose for each response, and a line of its own for each payment." },
      { title: "Google Sheets", body: "Connect your Google account and Livoform makes a spreadsheet in your Drive with a row for each response, kept up to date. Or use a private link your sheet reads from, with nothing to authorise." },
      { title: "Notion, Airtable and HubSpot", body: "Livoform makes a Notion database or an Airtable table with a column for each question and adds a row for each response. HubSpot gets each respondent as a contact." },
      {
        title: "Webhooks, to your tools or your code",
        body: "Every response as JSON, signed so you know it came from Livoform, retried if your end is down, with recent deliveries and their status codes listed so you can see what happened. The address must be public and https, and Livoform checks it again before every delivery. Any automation tool's webhook trigger can catch them.",
      },
      {
        title: "The API and AI assistants",
        body: "On every plan: build, publish and read forms from your own code, or ask Claude, ChatGPT or Cursor to do it for you. Forms and responses can't be deleted that way, and drafts stay drafts until you say.",
      },
      {
        title: "Set up in a minute",
        body: "Each connection card shows the service's logo. Slack, Discord, Teams and webhooks each take three steps, with a link to a full guide. Google Sheets, Notion, Airtable and HubSpot sign in in a new tab, which closes itself when you are done.",
      },
    ],
    templates: ["bug-report", "webinar-registration", "lead-qualification"],
    help: ["webhooks", "slack", "google-sheets", "notion-airtable-hubspot", "api"],
    related: ["google-sheets", "notion", "hubspot", "ai-assistants"],
    faqs: [
      { q: "Can I test a connection?", a: "Yes, for webhooks, Slack, Discord and Microsoft Teams: send a test delivery before real answers arrive. Google Sheets, Notion, Airtable and HubSpot have no test; they update when the first real response comes in." },
      { q: "What if my endpoint is down?", a: "Livoform tries again after a minute, then after ten, and shows the status code your end returned." },
    ],
    updated: "2026-10-26",
  },
  {
    slug: "ai-assistants",
    name: "AI assistants and agents",
    title: "Livoform in your AI assistant, and forms AI agents can fill in.",
    seo: "Forms in Claude and ChatGPT, and for AI agents",
    meta: "Use Livoform from Claude, ChatGPT or Cursor: build forms, see them and your responses in the chat. And let people's AI agents fill in your forms. Every plan.",
    kicker: "AI assistants and agents",
    lead: "Ask your AI assistant to build a form, publish it when you say, and show you what people said, right in the chat. And when someone's own assistant answers a form for them, let it, on the forms you choose.",
    icon: "sparkles",
    plan: "Every plan",
    sections: [
      {
        title: "Livoform in Claude, ChatGPT and Cursor",
        body: "Add Livoform as a connector and your assistant can make forms from a description, change drafts, publish when you say, and read, search and tag responses. You choose what it may do. It can't delete forms or responses; it can remove questions from a draft.",
      },
      {
        title: "See it in the chat",
        body: "In assistants that show apps, reading a form shows a preview of its questions, and listing responses shows a table you can search, filter and sort, with a link to open each one in Livoform.",
      },
      {
        title: "Forms AI agents can fill in",
        body: "Switch it on for a form and someone's AI assistant can read the questions and send the answers for them, without a browser. Answers get the same checks as anyone's, plus a spam check and limits, and arrive labelled as sent by an agent.",
        points: ["Off until you switch it on, form by form", "Your rules and required questions apply", "At most 60 an hour per form", "Labelled with the agent's name, and who it acted for"],
      },
    ],
    steps: ["In Claude or ChatGPT, add a connector for livoform.com/api/mcp", "Sign in to Livoform and choose what it may do", "Ask it to build a form, or to show you this week's responses", "To let agents answer a form, switch it on under Settings → Security"],
    templates: ["contact-form", "quote-request", "event-registration"],
    help: ["api", "agent-forms"],
    related: ["integrations", "ai-form-builder"],
    faqs: [
      { q: "Which assistants work?", a: "Any that connect to MCP servers: Claude, ChatGPT and Cursor among them. Claude Code and other tools can use an API key instead." },
      { q: "Is it on the free plan?", a: "Yes. The assistant connection, the in-chat views and forms agents can fill in are on every plan. Summaries and AI insights through it are on {plan:ai.insights}." },
      { q: "Can an agent spam my form?", a: "Agents are off unless you switch them on. When they are, each answer is checked for spam, limited to 60 an hour per form and 10 from any one caller, and labelled so you can tell." },
    ],
    updated: "2026-10-15",
  },
  {
    slug: "custom-domains",
    name: "Custom domains",
    title: "Your forms, at your own address.",
    seo: "Forms on your own custom domain",
    meta: "Put Livoform forms on your own subdomain with one DNS record. Livoform checks it for you, and your livoform.com links keep working.",
    kicker: "Custom domains",
    lead: "Type a subdomain you own, add the one record Livoform shows you, and your forms move to your own address. Livoform checks the record for you and tells you when it is live.",
    icon: "globe",
    plan: "{plan:domains}",
    sections: [
      {
        title: "One record, then it is live",
        body: "Settings → Company → Custom domains. Enter something like forms.acme.com and Livoform shows the CNAME record to add where your DNS is managed. It checks every ten minutes, or straight away when you select Check now.",
        points: ["Step-by-step help for your DNS provider", "Shows what public DNS sees right now", "Usually live within minutes"],
      },
      {
        title: "What changes",
        body: "Share links for that company use your domain, like forms.acme.com/intake, and the domain's home page lists the company's open forms. Your livoform.com links keep working, so nothing you have already sent breaks.",
      },
      {
        title: "A domain for each brand",
        body: "Each company in Livoform has its own domain, logos and theme, so an agency can run a client's forms on the client's own address.",
      },
    ],
    steps: ["Open Settings, then Company, then Custom domains", "Enter a subdomain you own", "Add the CNAME record Livoform shows", "Wait for Live, then share the new link"],
    templates: ["contact-form", "quote-request", "newsletter-signup"],
    help: ["custom-domain", "domain-not-working", "email-domain", "add-company"],
    related: ["branding", "integrations"],
    faqs: [
      { q: "Can I use my main domain, like acme.com?", a: "Use a subdomain such as forms.acme.com. That way your website stays where it is and only the forms move." },
      { q: "What if I stop paying for {plan:domains}?", a: "Nothing breaks. Visits to your domain are sent on to the matching livoform.com link." },
      { q: "My domain is stuck on Waiting for DNS.", a: "Usually the whole domain was typed into the Host field, or Cloudflare's proxy is on. The help article walks through each fix." },
    ],
    updated: "2026-10-01",
  },
  {
    slug: "branding",
    name: "Branding and custom domains",
    title: "Forms that look like you, on your own domain.",
    seo: "Branded forms with your colours, logo and fonts",
    meta: "Brand your Livoform forms with your colours, fonts, logo and CSS, publish at livoform.com/you/your-form, and on {plan:domains} at forms.yourcompany.com without the Livoform badge.",
    kicker: "Branding",
    lead: "Ten ready-made looks, then your own colours, type and logo, at your own livoform.com link. On {plan:domains}, put forms on your own domain, send emails from your address and remove the Livoform badge.",
    icon: "palette",
    plan: "Every plan · domain on {plan:domains}",
    sections: [
      {
        title: "On every plan",
        body: "Themes, your colours and logo, two logos side by side for client work, and a link of your own: livoform.com/your-name/your-form or a name for each company.",
      },
      {
        title: "On {plan:domains}",
        body: "forms.yourcompany.com with step-by-step DNS help for your provider, confirmation emails from your own domain, custom fonts and CSS, and no “Powered by Livoform”.",
        points: ["Custom domain", "Emails from your domain", "Custom fonts and CSS", "No Livoform badge"],
      },
      {
        title: "A company per brand",
        body: "Each company has its own logos, link, domain and theme defaults, so client work never mixes.",
      },
    ],
    templates: ["contact-form", "branding-questionnaire", "newsletter-signup"],
    help: ["custom-domain", "email-domain", "pick-theme", "logos", "claim-handle"],
    related: ["custom-domains", "builder"],
    faqs: [
      { q: "What happens to my domain if I downgrade?", a: "Nothing breaks: visits are sent on to the matching livoform.com link." },
      { q: "Can I embed forms on my site?", a: "Yes, on every plan: inline, as a popup, or with a link or QR code." },
    ],
    updated: "2026-09-30",
  },
  {
    slug: "versions",
    name: "Version history and exports",
    title: "Go back to any version. Take your answers anywhere.",
    seo: "Form version history, and CSV, JSON or PDF export",
    meta: "Every publish in Livoform is a version you can restore, and responses export to CSV, JSON or PDFs on every plan, or Excel on {plan:exports.xlsx}, with your filters carried over.",
    kicker: "Versions and exports",
    lead: "Each time you publish, Livoform keeps a copy of the questions as they were. Restore an older one in a click. And when the answers need to go somewhere else, export them to CSV, Excel, JSON or PDF.",
    icon: "history",
    plan: "Every plan · Excel on {plan:exports.xlsx}",
    sections: [
      {
        title: "Every publish is kept",
        body: "Open Version history from the form's menu to see each published version, newest first, with the date and who published it. Restoring puts those questions back on the canvas.",
        points: ["Your current questions are saved first, so a restore can be undone", "Restoring does not publish until you do", "The builder counts changes since the live version"],
      },
      {
        title: "How far back",
        body: "Free keeps the last 30 days of versions, {core:{plan:core} and {plan:pro}|{plan:pro}} a year, and Business all of them. Older versions are never deleted, so upgrading brings them back into the list.",
      },
      {
        title: "Exports that match what you are looking at",
        body: "Export from above the responses table. You get one row per response and one column per question, in the order of the form. Filter first and the file only has those rows; select rows and you can export just those.",
        points: ["CSV, JSON and PDFs on every plan", "Excel on {plan:exports.xlsx}", "PDFs in any language, Arabic, Hindi and Japanese included (non-Latin scripts as page images)", "A copy of every response by email on {plan:exports.copy}", "Calculation and payment columns included"],
      },
    ],
    steps: ["Publish your form", "Open Version history from the form's menu", "Restore any version, then publish it", "Export responses to CSV, Excel, JSON or PDF"],
    templates: ["customer-feedback", "job-application", "lead-qualification"],
    help: ["version-history", "export-responses", "bulk-actions", "publish-share"],
    related: ["insights", "integrations"],
    faqs: [
      { q: "Does restoring a version lose my latest changes?", a: "No. Your current questions are saved as a version first, so you can go back to them." },
      { q: "Do I lose responses when I restore?", a: "No. Versions are about the questions. Every response you have collected stays where it is." },
      { q: "What is in an export?", a: "One row per response, one column per question, plus when it was sent and whether it was finished. Uploaded files appear as links." },
      { q: "Can I get the responses as PDFs?", a: "Yes, on every plan: one PDF each in a zip, or all of them in one document, up to 500 at a time, in any language. Answers in scripts like Arabic, Hindi or Japanese are drawn in the right shape and direction, with the pages saved as images, so that text can't be selected or searched in the PDF." },
    ],
    updated: "2026-10-01",
  },
];

/** The core pages, then the smaller ones (featuresMore.ts). */
export const FEATURE_PAGES: Story[] = [...CORE_FEATURE_PAGES, ...MORE_FEATURE_PAGES];

export const USE_CASES: Story[] = [
  {
    slug: "agencies",
    name: "Agencies and freelancers",
    title: "Forms for client work, under each client's name.",
    seo: "Forms for agencies and freelancers",
    meta: "Livoform for agencies and freelancers: onboarding, briefs and quote requests, a company per client, your own domain, AI replies and payments.",
    kicker: "For agencies and freelancers",
    lead: "Onboard clients, take briefs and quote jobs with forms that look like you, or like them. Keep each client in its own company, and let the AI send the first reply.",
    icon: "briefcase",
    plan: "Free to start",
    sections: [
      { title: "A company per client", body: "Each client gets its own workspace with its own forms, logos, link and plan, and you switch between them from the top bar." },
      { title: "Briefs that come back complete", body: "Onboarding and brief templates split into short pages, with uploads for assets. Add a rule so returning clients skip what you already know." },
      { title: "Quote faster", body: "{core:On {plan:logic.calc}, calculations turn answers into an estimate and payments take a deposit, and on {plan:ai.reply} AI replies send a first response from your price list.|On {plan:pro}, calculations turn answers into an estimate, AI replies send a first response from your price list, and payments take a deposit.}" },
    ],
    templates: ["client-onboarding", "creative-brief", "quote-request", "website-questionnaire", "project-handover", "client-feedback"],
    resource: { label: "Client onboarding kit", href: "/resources/client-onboarding-kit", cta: "Open the kit", body: "Free templates for every stage of a client project, from the first inquiry to a signed handover, with when to send each one and what to do with the answers." },
    help: ["add-company", "team", "custom-domain"],
    related: ["branding", "ai-replies", "payments"],
    faqs: [
      { q: "Can clients see each other's forms?", a: "No. Each company is separate, with its own members and forms." },
      { q: "Can I put a client's logo on the form?", a: "Yes, on any plan, and two logos side by side for joint work." },
    ],
    updated: "2026-11-03",
  },
  {
    slug: "education",
    name: "Teachers and trainers",
    title: "Quizzes, registrations and feedback, marked and sorted.",
    seo: "Forms for teachers: quizzes and registrations",
    meta: "Livoform for teachers and trainers: quizzes with a timer and marking, course registration, applications and course evaluations.",
    kicker: "For teachers and trainers",
    lead: "Run knowledge checks with a timer and a pass mark, take registrations and applications, and ask students what worked, all in one place.",
    icon: "graduation-cap",
    plan: "Free to start · quizzes on {plan:quiz}",
    sections: [
      { title: "Quizzes that mark themselves", body: "Right answers, marks, shuffling, a timer and a pass mark. Mark written answers by hand, then release results when you are ready." },
      { title: "Registration and applications", body: "Enrol students, take applications with a statement and a CV, and let applicants save and come back." },
      { title: "Hear from students", body: "Anonymous course evaluations with averages per course, and on {plan:ai.insights}, AI insights across the written answers." },
    ],
    templates: ["quiz", "course-registration", "course-application", "course-evaluation"],
    help: ["quizzes", "quiz-results", "partials"],
    related: ["quizzes", "insights"],
    faqs: [
      { q: "Is Livoform free for schools?", a: "The free plan has unlimited forms, responses and members. Quizzes with marking are on {plan:quiz}." },
      { q: "Can students see their results?", a: "Straight away or when you release them, with or without the right answers." },
    ],
    updated: "2026-09-30",
  },
  {
    slug: "sales",
    name: "Sales and lead generation",
    title: "Qualify every lead, and answer it in seconds.",
    seo: "Lead capture forms that qualify and reply",
    meta: "Livoform for sales: lead qualification forms with AI logic, a personal AI reply to every lead, lead scores, and routing to your CRM.",
    kicker: "For sales teams",
    lead: "Ask the questions that matter, let the AI decide which leads fit, reply to every one in your voice, and send the good ones to your CRM straight away.",
    icon: "magnet",
    plan: "Free to start · AI on {plan:ai.reply}",
    sections: [
      { title: "Qualify as they answer", body: "Rules send small budgets one way and big ones another; on {plan:logic.ai}, AI logic reads a written answer and decides whether someone is a fit." },
      { title: "Reply in seconds", body: "On {plan:ai.reply}, every lead gets a personal reply from your instructions and your own facts, on the thank-you screen or by email." },
      { title: "Score and route", body: "AI insights give each lead a score and urgency, and connections post hot leads to Slack, straight into HubSpot, or to any other CRM through a signed webhook." },
    ],
    templates: ["lead-qualification", "quote-request", "partnership-inquiry", "waitlist"],
    help: ["logic-ai", "ai-replies", "ai-insights", "webhooks"],
    related: ["logic", "ai-replies", "insights"],
    faqs: [
      { q: "Can it book a call?", a: "Send qualified leads to your booking page with a redirect, and quote their answers in the link." },
      { q: "Does it work with my CRM?", a: "HubSpot connects directly on {plan:connect.apps}. Any other CRM works through a signed webhook, which any automation tool's webhook trigger can pick up." },
    ],
    updated: "2026-09-30",
  },
  {
    slug: "events",
    name: "Events",
    title: "Registrations, RSVPs, payments and feedback.",
    seo: "Event registration forms, RSVPs and payments",
    meta: "Livoform for events: registrations with payments and limited places, RSVPs, volunteer sign-ups and event feedback, with QR codes.",
    kicker: "For event organisers",
    lead: "Take registrations and payments, cap places, collect RSVPs and dietary needs, sign up volunteers and ask for feedback the morning after.",
    icon: "calendar",
    plan: "Free to start",
    sections: [
      { title: "Registration and payment", body: "On {plan:payments}, take the fee through your own Stripe, work out totals per place, and close dates or sessions once they are full." },
      { title: "RSVPs and volunteers", body: "Head counts, dietary needs and a rota of who can help, when. Close the form at a date or after a number of answers." },
      { title: "Share anywhere", body: "A link, an embed on your site, or a QR code on slides and signs." },
    ],
    templates: ["event-registration", "workshop-registration", "rsvp", "volunteer-signup", "event-feedback"],
    help: ["qr-code", "embed", "payments"],
    related: ["payments", "logic"],
    faqs: [
      { q: "Can I limit places?", a: "On {plan:logic.advanced}, limited places close an option once it is full." },
      { q: "Can people pay by card?", a: "On {plan:payments}, through your own Stripe account." },
    ],
    updated: "2026-09-30",
  },
  {
    slug: "hr",
    name: "HR and hiring",
    title: "Hiring, onboarding and feedback, without the spreadsheets.",
    seo: "HR forms for hiring, onboarding and feedback",
    meta: "Livoform for HR: job applications with uploads, new hire onboarding, time off requests, employee feedback and exit interviews.",
    kicker: "For HR teams",
    lead: "Take job applications with resumes, get new starters ready for day one, handle time off requests and hear honestly from the team.",
    icon: "users",
    plan: "Free to start",
    sections: [
      { title: "Hiring", body: "Applications with portfolio links and resume uploads, reviewed by the people you invite. On {plan:ai.insights}, AI insights help shortlist." },
      { title: "Onboarding and requests", body: "New hire details, equipment and emergency contacts before day one; time off requests routed to the right manager." },
      { title: "Listening", body: "Pulse surveys and exit interviews, anonymous if you like, with retention rules on Business to erase old answers." },
    ],
    templates: ["job-application", "employee-onboarding", "time-off-request", "employee-feedback", "exit-interview"],
    help: ["team", "notify-routing", "data"],
    related: ["insights", "integrations"],
    faqs: [
      { q: "Can responses be deleted after a while?", a: "On Business, retention rules erase responses and their files once they reach an age you choose." },
      { q: "Who can see applications?", a: "Only members of your company and guests you invite to the form." },
    ],
    updated: "2026-09-30",
  },
  {
    slug: "nonprofits",
    name: "Nonprofits and charities",
    title: "Volunteers, donations and supporters, on one free plan.",
    seo: "Nonprofit forms: volunteers, donations and events",
    meta: "Livoform for nonprofits and charities: volunteer sign-ups, event RSVPs and supporter surveys free, and donations through your own Stripe on {plan:payments}.",
    kicker: "For nonprofits and charities",
    lead: "Sign up volunteers, fill your events, take donations and hear from the people you support, without paying per response. The free plan has unlimited forms, responses and members.",
    icon: "heart",
    plan: "Free to start · donations on {plan:payments}",
    sections: [
      { title: "Volunteers who show up", body: "A volunteer sign-up asks for availability and skills, a confirmation email goes out at once, and a reminder can follow anyone who stopped partway ({plan:forms.reminders})." },
      { title: "Donations, the amount they choose", body: "On {plan:payments}, take payments through your own Stripe account: a fixed gift, pay what you want above a minimum, or a quantity of tickets. The response is kept once it's paid for." },
      { title: "Events that don't overfill", body: "RSVPs and registrations open and close on a schedule you set, and on {plan:logic.advanced} a choice can have limited places that close when they're gone." },
    ],
    steps: ["Start from the volunteer sign-up or RSVP template", "Add your logo and colours under Design", "Connect Stripe for donations on {plan:payments}", "Share the link, embed it, or print the QR code"],
    templates: ["donation-form", "supporter-survey", "volunteer-signup", "rsvp", "event-registration", "event-feedback", "newsletter-signup"],
    help: ["payments", "partials", "qr-code"],
    related: ["payments", "partial-responses", "multi-language"],
    faqs: [
      { q: "Is Livoform free for charities?", a: "The Free plan has unlimited forms, responses and members, with no time limit. Donations through Stripe, limited places and reminders are on {plan:payments}." },
      { q: "Do donations go to our own Stripe account?", a: "Yes. You connect your own Stripe account, so payments go straight to you, and Stripe's own fees apply." },
      { q: "Can volunteers fill the form in another language?", a: "On {plan:forms.languages}, a form can be offered in several languages, and people pick theirs on the form. {core:On {plan:core} you write the translations; from {plan:pro}, AI drafts them for you to check.|AI drafts the translations for you to check.}" },
    ],
    updated: "2026-10-26",
  },
  {
    slug: "customer-support",
    name: "Customer support",
    title: "Support requests answered in minutes, and every rating read.",
    seo: "Support request forms with AI replies",
    meta: "Livoform for customer support: support requests and bug reports routed to the right person, AI-written first replies, and CSAT and NPS surveys with AI insights.",
    kicker: "For support teams",
    lead: "Take support requests and bug reports that arrive complete, route each to the right person, send a first reply written from your own help text, and see what customers think in every survey.",
    icon: "life-buoy",
    plan: "Free to start · AI on {plan:ai.reply}",
    sections: [
      { title: "Requests that arrive complete", body: "Required fields, file uploads for screenshots and logic that asks the right follow-up questions mean fewer back-and-forth emails." },
      { title: "The right person, straight away", body: "Notification rules send each response to the right inbox by its answers, and Slack, Discord or Teams can post it to a channel ({plan:connect.slack})." },
      { title: "A first reply in seconds", body: "On {plan:ai.reply}, AI replies write a personal first answer from the facts you give it, and hold back anything that needs a person." },
    ],
    steps: ["Start from the support request or bug report template", "Add routing rules in Settings → Notifications", "Turn on AI replies on {plan:ai.reply}, with your own facts", "Send a CSAT or NPS survey after each ticket"],
    templates: ["ticket-follow-up", "feature-request", "support-request", "bug-report", "customer-satisfaction-survey", "nps-survey", "customer-feedback"],
    help: ["notify-routing", "ai-replies", "file-uploads"],
    related: ["ai-replies", "insights", "slack-discord-teams"],
    faqs: [
      { q: "Can the AI reply to customers for us?", a: "On {plan:ai.reply}, AI replies write a first answer to each response from the facts you set, in your voice. Replies it isn't sure about are held for a person to check." },
      { q: "Can customers attach screenshots?", a: "Yes. A file upload question takes files up to 20 MB on Free, 150 MB on {core:{plan:core} and {plan:pro}|{plan:pro}} and 250 MB on Business." },
      { q: "Can we see trends across tickets?", a: "On {plan:ai.insights}, AI insights read the written answers and report what keeps coming up, with sentiment and topics." },
    ],
    updated: "2026-10-26",
  },
  {
    slug: "product-research",
    name: "Product and UX research",
    title: "Find the right people, and hear what they really think.",
    seo: "Product research and user feedback forms",
    meta: "Livoform for product and UX research: screeners that qualify participants, feature requests, NPS, and AI insights that read every written answer.",
    kicker: "For product teams",
    lead: "Screen participants with logic, collect feature requests and NPS, and let AI read every open answer so you see the themes without tagging by hand.",
    icon: "scan-search",
    plan: "Free to start · AI insights on {plan:ai.insights}",
    sections: [
      { title: "Screeners that qualify", body: "Logic skips or ends the form for people who don't fit, and on {plan:logic.advanced}, several endings send each group to the right next step." },
      { title: "Context that comes along", body: "Hidden fields carry a user id or plan from your link into each response, on every plan, so feedback is tied to who sent it." },
      { title: "Themes, not spreadsheets", body: "On {plan:ai.insights}, AI insights read every written answer and report topics, sentiment and what to look at first." },
    ],
    steps: ["Start from the product research or NPS template", "Add logic to screen out who doesn't fit", "Pass a user id in the link with a hidden field", "Read the AI insights report on {plan:ai.insights}"],
    templates: ["user-interview-screener", "beta-tester-application", "product-research", "nps-survey", "customer-feedback", "waitlist", "bug-report"],
    help: ["logic-basics", "hidden-fields", "ai-insights"],
    related: ["insights", "logic", "analytics"],
    faqs: [
      { q: "Can I screen out people who don't fit?", a: "Yes, on every plan. Logic can skip questions or end the form; on {plan:logic.advanced}, several endings send each group somewhere different." },
      { q: "Does Livoform train AI on our research?", a: "No. Livoform doesn't train AI on your responses. AI features send Google's Gemini models only what each request needs." },
      { q: "Can I tie feedback to a user?", a: "Yes, on every plan. Hidden fields take values like a user id from the link, and they're saved with each response but never shown." },
    ],
    updated: "2026-10-26",
  },
  {
    slug: "marketing",
    name: "Marketing teams",
    title: "Lead magnets, quizzes and sign-ups that know where people came from.",
    seo: "Marketing forms: lead capture, quizzes, waitlists",
    meta: "Livoform for marketing: newsletter and waitlist sign-ups, scored quizzes, webinar registrations and testimonials, with UTM tracking and your CRM connected.",
    kicker: "For marketing teams",
    lead: "Grow a list, run a quiz that scores people, fill a webinar and collect testimonials, and see which campaign each person came from.",
    icon: "rocket",
    plan: "Free to start · scoring on {plan:logic.calc}",
    sections: [
      { title: "Know which campaign worked", body: "Each response keeps the utm_ tags from its link, and on {plan:analytics.full}, analytics show where people came from and on which device." },
      { title: "Quizzes that score", body: "On {plan:logic.calc}, give each answer points, add up a score with calculations, and send people to an ending that fits their result." },
      { title: "Straight into your tools", body: "On {plan:connect.apps}, every new contact can go to HubSpot, Google Sheets, Notion or Airtable, or to any tool through a webhook." },
    ],
    steps: ["Start from the newsletter, waitlist or webinar template", "Use your brand under Design, or a custom domain on {plan:domains}", "Add your campaign's utm_ tags to the link", "Connect HubSpot or Google Sheets on {plan:connect.apps}"],
    templates: ["lead-magnet-download", "giveaway-entry", "newsletter-signup", "waitlist", "webinar-registration", "testimonial-request", "lead-qualification"],
    help: ["share-link", "calculations", "notion-airtable-hubspot"],
    related: ["calculations", "integrations", "branding"],
    faqs: [
      { q: "Does Livoform keep UTM tags?", a: "Yes. The utm_source, medium, campaign, term and content in a form's link are saved with each response." },
      { q: "Can a quiz give people a result?", a: "On {plan:logic.calc}, calculations add up points from their answers, and logic sends them to the ending that matches their score." },
      { q: "Can I remove the Livoform badge?", a: "On {plan:brand.badge}, the “Powered by Livoform” badge can be turned off, and the form can live on your own domain." },
    ],
    updated: "2026-10-26",
  },
  {
    slug: "coaches",
    name: "Coaches and consultants",
    title: "Intake, discovery and paid sessions, in your own name.",
    seo: "Client intake forms for coaches and consultants",
    meta: "Livoform for coaches and consultants: client intake and discovery forms, booking requests, paid sessions through Stripe, and check-ins between sessions.",
    kicker: "For coaches and consultants",
    lead: "Learn about a client before the first call, take bookings and payment for sessions, and check in between them, all under your own brand.",
    icon: "compass",
    plan: "Free to start · payments on {plan:payments}",
    sections: [
      { title: "Know them before the call", body: "An intake or discovery form splits into short pages, and lets people save and finish later with a link to their answers." },
      { title: "Paid before you meet", body: "On {plan:payments}, take payment for a session or a package through your own Stripe account as the form is sent." },
      { title: "A reply in your voice", body: "Confirmation emails go to the address they gave, and on {plan:ai.reply}, AI replies send a personal first answer from your own notes." },
    ],
    steps: ["Start from the client onboarding or project discovery template", "Add your logo, colours and fonts", "Connect Stripe to take payment on {plan:payments}", "Share the link from your site or your email signature"],
    templates: ["coaching-intake", "session-check-in", "client-onboarding", "project-discovery", "booking-request", "client-feedback", "testimonial-request"],
    help: ["partials", "payments", "notify-respondent"],
    related: ["payments", "branding", "ai-replies"],
    faqs: [
      { q: "Can clients pay when they book?", a: "On {plan:payments}, a form takes payment through your own Stripe account, and the answers are kept once it's paid for." },
      { q: "Can a client finish the form later?", a: "Yes. They can save their answers and get a link by email to carry on, on every plan." },
      { q: "Can the form look like my brand?", a: "Yes. Your logo and colours on every plan; your own fonts, custom CSS and domain on {plan:design.fonts}." },
    ],
    updated: "2026-10-26",
  },
  {
    slug: "real-estate",
    name: "Real estate",
    title: "Viewings, applications and valuations, with the documents attached.",
    seo: "Real estate forms for viewings and applications",
    meta: "Livoform for estate and letting agents: viewing requests, tenant applications with document uploads, valuation requests and open-house sign-ins by QR code.",
    kicker: "For estate and letting agents",
    lead: "Take viewing requests, tenant applications with their documents, and valuation enquiries, and sign people in at an open house with a QR code.",
    icon: "building-2",
    plan: "Free to start",
    sections: [
      { title: "Applications with their documents", body: "File uploads take ID and references with the application, and a signature question takes their agreement." },
      { title: "Sign-ins at the door", body: "Print the form's QR code for an open house, and every visitor's details land in the inbox as they arrive." },
      { title: "The right agent, at once", body: "Notification rules send each enquiry to the agent for that area or property, and on {plan:connect.slack}, to Slack or your CRM." },
    ],
    steps: ["Start from the booking request or contact form template", "Add file uploads and a signature for applications", "Print the QR code for open houses", "Route enquiries by area in Settings → Notifications"],
    templates: ["viewing-request", "tenant-application", "booking-request", "contact-form", "quote-request", "customer-feedback"],
    help: ["file-uploads", "qr-code", "notify-routing"],
    related: ["file-uploads", "integrations", "branding"],
    faqs: [
      { q: "Can applicants upload documents?", a: "Yes. A file upload question takes files up to 20 MB each on Free, 150 MB on {core:{plan:core} and {plan:pro}|{plan:pro}} and 250 MB on Business." },
      { q: "Can people sign the application?", a: "Yes. A signature question lets them sign with a finger or a mouse, and the signature is kept with the response." },
      { q: "Is the data stored securely?", a: "Everything travels over HTTPS and is stored in the United States. Forms can have a password, and you can delete responses whenever you need to." },
    ],
    updated: "2026-10-26",
  },
  {
    slug: "restaurants",
    name: "Restaurants and hospitality",
    title: "Bookings, catering orders and guest feedback, from one link.",
    seo: "Restaurant forms: bookings, catering and feedback",
    meta: "Livoform for restaurants, cafés and hotels: booking requests, catering orders with totals and payment, guest feedback by QR code, and staff applications.",
    kicker: "For restaurants and hospitality",
    lead: "Take booking requests and catering orders, add up the total and take payment, and hear from guests with a QR code on the table.",
    icon: "receipt",
    plan: "Free to start · orders and payment on {plan:payments}",
    sections: [
      { title: "Orders that add themselves up", body: "On {plan:logic.calc}, calculations total an order from quantities and prices, and Stripe takes payment as it's sent." },
      { title: "Feedback at the table", body: "Print the QR code on a menu or receipt, and guests rate their visit from their phone in a minute." },
      { title: "Staff too", body: "Job applications with CV uploads, and on {plan:ai.insights}, the AI can say which applicants fit what you're looking for." },
    ],
    steps: ["Start from the order form or booking request template", "Add prices and a total with calculations on {plan:logic.calc}", "Connect Stripe to take payment on {plan:payments}", "Print the feedback form's QR code"],
    templates: ["table-reservation", "catering-order", "order-form", "booking-request", "customer-satisfaction-survey", "job-application", "event-registration"],
    help: ["calculations", "payments", "qr-code"],
    related: ["calculations", "payments", "multi-language"],
    faqs: [
      { q: "Can customers pay for an order?", a: "On {plan:payments}, through your own Stripe account, with quantities, a total from calculations and promotion codes." },
      { q: "Can guests leave feedback from the table?", a: "Yes. Every form has a QR code to print, and it works on any phone without an app." },
      { q: "Can the form be in several languages?", a: "On {plan:forms.languages}, a form can be offered in several languages, and guests pick theirs. {core:On {plan:core} you write the translations; from {plan:pro}, AI drafts them for you to check.|AI drafts the translations for you to check.}" },
    ],
    updated: "2026-10-26",
  },
  {
    slug: "wellness",
    name: "Health and wellness studios",
    title: "Class sign-ups and new-member intake for gyms, yoga and studios.",
    seo: "Forms for gyms, yoga and wellness studios",
    meta: "Livoform for gyms, yoga and wellness studios: class registrations with limited places, new-member intake, signed waivers and member feedback.",
    kicker: "For gyms and studios",
    lead: "Fill classes and workshops without overbooking, welcome new members with an intake and a signed waiver, and ask members what they think.",
    icon: "calendar-clock",
    plan: "Free to start · places and payment on {plan:logic.advanced}",
    sections: [
      { title: "Classes that don't overfill", body: "On {plan:logic.advanced}, each class or time slot can have limited places that close when they're gone, and payment can be taken as people sign up." },
      { title: "Intake and waivers", body: "A new-member form asks about goals and experience, and a signature question takes their agreement to your terms." },
      { title: "Hear from members", body: "Send a satisfaction or NPS survey after a class or a course, and see the averages in analytics." },
    ],
    steps: ["Start from the workshop registration template", "Add limited places for each slot on {plan:logic.advanced}", "Add a signature question for your waiver", "Send an NPS survey after each course"],
    templates: ["class-booking", "new-member-intake", "workshop-registration", "booking-request", "nps-survey", "customer-satisfaction-survey", "event-feedback"],
    help: ["payments", "field-types", "analytics"],
    related: ["payments", "logic", "analytics"],
    faqs: [
      { q: "Can a class have a limited number of places?", a: "On {plan:logic.advanced}, a choice can have limited places, and it closes for new people when they're taken." },
      { q: "Can members sign a waiver?", a: "Yes. A signature question lets them sign with a finger or a mouse, and it's kept with their response." },
      { q: "Is Livoform suitable for medical records?", a: "No. Livoform isn't built for medical or health records, and doesn't offer HIPAA compliance. Use it for sign-ups, intake about goals and experience, and feedback." },
    ],
    updated: "2026-10-26",
  },
];

export const featureBySlug = (slug: string) => FEATURE_PAGES.find((f) => f.slug === slug) ?? null;
export const caseBySlug = (slug: string) => USE_CASES.find((u) => u.slug === slug) ?? null;
