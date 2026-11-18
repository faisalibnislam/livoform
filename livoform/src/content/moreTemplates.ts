import { builtinTemplate } from "../../convex/model/builtinTemplates";
import { templateSetsUp } from "../../convex/model/templateKit";
import type { FormTemplate, TemplateQuestion } from "./templates";

/**
 * Site copy for the rest of Livoform's templates. The questions, pages and
 * time come from the app's own definition of each (convex/model), so the page
 * always shows the form "Use this template" actually builds.
 */

/** Each field type, as the site names it and the glyph it shows. */
const TYPES: Record<string, [string, string]> = {
  "short-text": ["Short text", "type"],
  "long-text": ["Long text", "message-square"],
  email: ["Email", "at-sign"],
  name: ["Name", "user"],
  phone: ["Phone", "message-square"],
  url: ["Link", "link"],
  number: ["Number", "type"],
  date: ["Date", "calendar"],
  dropdown: ["Dropdown", "list-checks"],
  "single-choice": ["Multiple choice", "circle-dot"],
  "multi-choice": ["Checkboxes", "list-checks"],
  "yes-no": ["Yes / no", "circle-dot"],
  file: ["File upload", "paperclip"],
  voice: ["Voice recording", "mic"],
  scale: ["Scale", "sliders-horizontal"],
  rating: ["Rating", "star"],
  company: ["Company", "building-2"],
  address: ["Address", "globe"],
  signature: ["Signature", "pen-line"],
  time: ["Time", "calendar-clock"],
};

export type TemplateCopy = Omit<FormTemplate, "slug" | "name" | "icon" | "time" | "pages" | "questions" | "blurb" | "logic" | "sets"> & { blurb?: string };

export function fromApp(slug: string, copy: TemplateCopy): FormTemplate {
  const b = builtinTemplate(slug);
  if (!b) throw new Error(`No app template for ${slug}`);
  const fields = b.blocks.filter((k) => k.kind === "field");
  const breaks = b.blocks.filter((k) => k.kind === "pagebreak").length;
  const pages = b.blocks[0]?.kind === "pagebreak" ? breaks : breaks + 1;
  const questions: TemplateQuestion[] = fields.map((k) => {
    const [type, icon] = TYPES[k.kind === "field" ? k.type : ""] ?? ["Question", "circle-help"];
    return { title: k.kind === "field" ? k.title : "", type, icon };
  });
  return {
    slug,
    // Sentence case, as the site writes names, keeping acronyms.
    name: b.name
      .split(" ")
      .map((w, i) => (i === 0 || /^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase()))
      .join(" "),
    icon: b.icon,
    time: `${Math.max(1, Math.round(fields.length * 0.4))} min`,
    pages: String(pages),
    questions,
    blurb: copy.blurb ?? b.blurb,
    ...copy,
    // What the form "Use this template" builds really sets up.
    logic: !!b.logic?.length,
    sets: templateSetsUp(b),
  };
}

export const MORE_TEMPLATES: FormTemplate[] = [
  fromApp("contact-form", {
    category: "Business",
    meta: "A free contact form template: name, email, topic and message, with notifications to your inbox and spam protection built in.",
    lead: "Five short questions: who, what it is about, the message and a news opt-in. Answers land in your inbox and your email, and an invisible check keeps bots out.",
    who: ["Anyone with a website. Embed it on your contact page, or share the link from your email signature and social profiles."],
    faqs: [
      { q: "Can messages go to different people?", a: "Yes. Routing rules send each message to the right inbox by the topic someone picks." },
      { q: "Will I get spam?", a: "Every form has a Cloudflare Turnstile check, usually unseen, with no tick box: when Turnstile can’t run, the browser solves a puzzle by itself. Each device can send a limited number of responses an hour too, on every plan." },
    ],
    features: ["branding"],
  }),
  fromApp("branding-questionnaire", {
    updated: "2026-11-03",
    category: "Agency",
    meta: "A free branding questionnaire template: the business, its audience, personality, competitors and references, before a brand project starts.",
    lead: "The questions a brand designer asks in the first meeting, answered before it. Clients pick the words that fit and upload what they have, and a brand-new business skips the questions about what is not working and existing assets. An AI reply that plays their answers back is written and ready; it switches on with {plan:ai.reply}.",
    who: ["Brand designers and studios who want to start the discovery conversation with the answers already in."],
    faqs: [
      { q: "Can clients upload moodboards?", a: "Yes, files up to 20 MB on Free, 150 MB on {plan:core} and 250 MB on Business." },
      { q: "What does the AI reply say?", a: "On {plan:ai.reply}, it thanks the client, sums up what the business does, who it is for and the words they chose, and lists what they asked you to deliver. It never comments on budget or promises dates, and you can rewrite its instructions." },
      { q: "Can I put my own logo on it?", a: "Yes. Add your logo and colours on any plan, and your own domain on {plan:domains}." },
    ],
    features: ["branding", "ai-replies", "logic"],
  }),
  fromApp("job-application", {
    category: "HR",
    meta: "A free job application form template: eligibility, role, experience, portfolio, resume upload and a one-minute voice intro, across three pages.",
    lead: "Three pages, about seven minutes, and no cover letter. Resumes upload straight into each response, applicants can record a one-minute intro you play back in the inbox, and internship applicants skip the salary and experience questions. On {plan:ai.reply}, an AI reply confirms each application once you have checked it, and AI insights read across every one.",
    who: ["Small teams hiring without an applicant tracking system. Share one link per role, or one form with a role dropdown."],
    faqs: [
      { q: "Does the AI decide who gets through?", a: "No. On {plan:ai.reply}, the AI reply only thanks each applicant and confirms the role, and it waits for you to read it before it is sent. AI insights sort responses by topic and sentiment; the decisions stay with you." },
      { q: "Can colleagues review applications?", a: "Yes. Invite them to your company as members, or as guests to this form alone." },
      { q: "How does the voice intro work?", a: "Applicants press record and talk for up to a minute, then listen back before they send. It is optional, and you can change the limit to anything from 15 seconds to 5 minutes, or remove it. Recordings play in each response." },
    ],
    features: ["ai-replies", "insights"],
  }),
  fromApp("rsvp", {
    category: "Events",
    meta: "A free RSVP form template: attending or not, how many are coming, dietary needs and a message.",
    lead: "Can you make it, how many are coming, dietary needs and a message. People who cannot come skip the head count and dietary questions and go straight to the message, with rules that work on every plan.",
    who: ["Weddings, parties, dinners and team events. Anyone who needs a head count and a list of dietary needs."],
    faqs: [
      { q: "Can I close it at a date?", a: "Yes. Closing rules stop answers at a date or after a number of responses." },
      { q: "Can people change their answer?", a: "They can send it again; you see both and the latest is marked." },
    ],
    features: ["logic"],
  }),
  fromApp("project-discovery", {
    category: "Agency",
    meta: "A free project discovery form template: goals, audience, scope, constraints and success measures, before you write a proposal.",
    lead: "The discovery call as a form: what they want, for whom, by when and how success will be measured. An AI reply that sums up the brief and suggests a discovery call is written and ready; it switches on with {plan:ai.reply}.",
    who: ["Consultants, developers and agencies who write proposals and want the facts first."],
    faqs: [
      { q: "Can AI draft my reply?", a: "Yes, on {plan:ai.reply}. The template comes with instructions for a first reply that plays back their goals and suggests a call. Add your booking link, and your prices to its knowledge if you want it to mention them; it never promises a fee or a start date." },
      { q: "Can I send the answers to my CRM?", a: "On {plan:connect.apps}, straight into HubSpot, or to any other CRM through a signed webhook, the moment a response arrives." },
    ],
    features: ["ai-replies", "integrations"],
  }),
  fromApp("support-request", {
    category: "Business",
    meta: "A free support request form template: who, what, how urgent and a screenshot, routed to the right person.",
    lead: "A tidy support form: topic, urgency, what happened, then the page and a screenshot. Anyone blocked is asked for a phone number. On {plan:logic.advanced}, blocking requests{core:, and on {plan:logic.ai} any|, and any} the AI reads as stopping work or risking money or data, see an urgent ending{core:. On {plan:ai.reply},|,} an AI reply is ready to answer from your help notes, and AI insights track urgency across requests.",
    who: ["Small teams without a help desk, or anyone who wants requests in one place instead of scattered email."],
    faqs: [
      { q: "Can urgent requests go to someone else?", a: "Yes. Notification routing sends each response to a person by what was picked." },
      { q: "How does the AI decide something is urgent?", a: "On {plan:logic.ai}, after the first page it reads what happened and answers one question: does this stop them working, or put money or data at risk. If it cannot answer, the form carries on as if not. It counts towards your monthly AI checks." },
      { q: "Can people get an instant answer?", a: "On {plan:ai.reply}, the AI reply gives the steps to fix a problem when the facts you add to its knowledge cover it, and otherwise says a person will reply. It never guesses or promises a refund." },
    ],
    features: ["ai-replies", "insights", "logic"],
  }),
  fromApp("order-form", {
    category: "Business",
    meta: "A free order form template: products, quantities, delivery details and a date. Take payment through your own Stripe on {plan:payments}.",
    lead: "Product, quantity, specification, artwork and delivery, in two short pages, and a custom job must come with its specification. On {plan:payments}, a calculation works out the total from the product, the quantity and the paper, and the form takes that payment through your own Stripe account.",
    who: ["Small shops, makers and caterers taking orders without a full online store."],
    faqs: [
      { q: "How is the total worked out?", a: "Each product carries a price per item and each paper stock a multiplier, and the total is price times quantity times paper. The prices it comes with are examples: set your own. A custom job comes to nothing, so nobody pays until you send a quote. Calculations and payments are on {plan:logic.calc}." },
      { q: "Does Livoform take a cut of payments?", a: "No. Payments go straight to your own Stripe account, and nothing is charged until you connect it." },
    ],
    features: ["payments", "calculations", "logic"],
  }),
  fromApp("customer-satisfaction-survey", {
    category: "Feedback",
    meta: "A free customer satisfaction (CSAT) survey template: overall satisfaction, what went well, what to fix and permission to follow up.",
    lead: "Five questions that measure satisfaction and tell you why. A score of 1 or 2 makes the question about what to fix required, and the email box only appears for people happy to hear back.",
    who: ["Businesses of any size that want a steady read on how customers feel, after a purchase, a project or a support conversation."],
    faqs: [
      { q: "Can I see the average score?", a: "Yes. Analytics show the spread and average for every scale question." },
      { q: "Can AI tell me what people are unhappy about?", a: "AI insights are set up to read every answer for sentiment, topics and urgency; they switch on with {plan:ai.insights}." },
      { q: "Does anyone get a reply?", a: "An AI reply is written and ready for those who leave an email: an apology for a low score, thanks for a high one. It switches on with {plan:ai.reply}, and a person checks each one before it goes." },
    ],
    features: ["insights", "ai-replies", "logic"],
  }),
  fromApp("nps-survey", {
    category: "Feedback",
    meta: "A free NPS survey template: the 0 to 10 recommend question, the reason behind the score, and how long they have been a customer.",
    lead: "The 0 to 10 recommend question and the reason behind it. A score of 6 or under asks what would earn a higher one; 9 or 10 asks for a review.",
    who: ["Product, success and marketing teams tracking loyalty over time."],
    faqs: [
      { q: "Does it work out the NPS?", a: "Scores appear in analytics on every plan. A calculation is also set up that marks each person a promoter (1), passive (0) or detractor (-1); it works on {plan:logic.calc}." },
      { q: "Can detractors get a personal reply?", a: "An AI reply is written and ready: low scores get an acknowledgement and an offer to talk, high ones a thank-you. It switches on with {plan:ai.reply}." },
    ],
    features: ["logic", "ai-replies", "insights"],
  }),
  fromApp("event-feedback", {
    category: "Events",
    meta: "A free event feedback form template: overall rating, the best session, the venue and what to change next time.",
    lead: "Six questions sent the morning after, while the event is fresh. A rating of 1 or 2 makes the change-next-time question required, and only people who would come again are asked for an email.",
    who: ["Conference, meetup and workshop organisers who want to make the next one better."],
    faqs: [
      { q: "Can I share it with a QR code?", a: "Yes. Every form has a QR code for slides and printed signs." },
      { q: "Can I compare events?", a: "Duplicate the form for each event and compare the analytics side by side." },
      { q: "Can AI sum up what people wrote?", a: "AI insights are set up to read the written answers for sentiment and topics; they switch on with {plan:ai.insights}." },
    ],
    features: ["insights", "logic"],
  }),
  fromApp("employee-feedback", {
    category: "HR",
    meta: "A free employee feedback survey template: happiness, workload, support, growth and what to change, as a regular pulse.",
    lead: "Seven questions for a monthly or quarterly pulse, short enough to answer honestly. Anyone who cannot see a way to grow is asked what would help.",
    who: ["HR teams and team leads who want an honest read on morale without a big annual survey."],
    faqs: [
      { q: "Can it be anonymous?", a: "Yes. There are no name or email questions, so responses carry no identity." },
      { q: "Can I spot themes quickly?", a: "AI insights are set up to group what people wrote into topics and sentiment; they switch on with {plan:ai.insights}." },
    ],
    features: ["insights", "logic"],
  }),
  fromApp("exit-interview", {
    category: "HR",
    meta: "A free exit interview form template: why someone is leaving, what went well, what would have kept them, and whether they would return.",
    lead: "About eight questions, asked kindly. It skips what could have kept them when they are moving or leaving for personal reasons, and asks for a personal email only from those who would come back.",
    who: ["HR teams and founders who want to learn why people leave, and keep the next person longer."],
    faqs: [
      { q: "Who can see the answers?", a: "Only the people you give access to. Keep it to HR by inviting only them to the form." },
      { q: "Can I track reasons over time?", a: "Analytics count every answer to the main-reason question across all responses, and on {plan:ai.insights}, AI insights read the written answers for themes." },
    ],
    features: ["insights", "logic"],
  }),
  fromApp("employee-onboarding", {
    category: "HR",
    meta: "A free new hire onboarding form template: personal details, equipment, working pattern and an emergency contact before day one.",
    lead: "Everything you need from a new starter before their first day, in three short pages. People working from home, or partly, are asked what kit they need there.",
    who: ["Office managers and HR teams getting laptops, access and welcome packs ready in time."],
    faqs: [
      { q: "Is the data kept safe?", a: "Responses are stored in the United States, sign-in can use two-factor or a passkey, and on Business you can set retention rules to erase them after a period." },
      { q: "Can IT get the equipment answers?", a: "Yes. Route notifications to IT, or send them to Slack on {plan:connect.slack}." },
    ],
    features: ["integrations", "logic"],
  }),
  fromApp("time-off-request", {
    category: "HR",
    meta: "A free time off request form template: type of leave, dates and cover, sent straight to the right manager.",
    lead: "A leave request: type, dates and who covers. Sick leave skips the cover question, and unpaid or other leave needs a note for the manager.",
    who: ["Small teams that track leave in a spreadsheet and want requests in one place."],
    faqs: [
      { q: "Can requests go to each person's manager?", a: "Yes. Notification routing sends each request to the right manager by its answers; add a team question to route on." },
      { q: "Can it fill a spreadsheet?", a: "On {plan:connect.sheets}, Google Sheets stays up to date with every request." },
    ],
    features: ["integrations", "logic"],
  }),
  fromApp("volunteer-signup", {
    category: "Events",
    meta: "A free volunteer sign-up form template: availability, roles and anything organisers should know.",
    lead: "Who can help, when, and doing what. Only people who can take on shifts in person are asked about times and roles; everyone else can say how they would like to help.",
    who: ["Charities, clubs, schools and event organisers building a volunteer rota."],
    faqs: [
      { q: "Can I cap how many sign up for a role?", a: "On {plan:logic.advanced}, limited places close an option once it is full." },
      { q: "Is it free for a charity?", a: "Yes. The free plan has unlimited forms, responses and members." },
    ],
    features: ["logic"],
  }),
  fromApp("workshop-registration", {
    category: "Events",
    meta: "A free workshop registration form template: date, experience level and places, with payment through your own Stripe on {plan:payments}.",
    lead: "A date, an experience level and up to six places. Anyone booking more than one place is asked who else is coming, and a payment of $45 a place is set up for your own Stripe on {plan:payments}.",
    who: ["Trainers, studios, teachers and coaches running paid sessions."],
    faqs: [
      { q: "Does it charge per place?", a: "Yes. The payment is set up at $45 a place, times the number of places booked; change the price to yours. It works on {plan:payments}, once you connect your own Stripe account, and Livoform takes no cut." },
      { q: "Can dates close when full?", a: "On {plan:logic.advanced}, limited places close a date once it is booked out." },
    ],
    features: ["payments", "logic"],
  }),
  fromApp("webinar-registration", {
    category: "Marketing",
    meta: "A free webinar registration form template: name, work email, company and role, plus the question each person wants answered.",
    lead: "Short enough to fill in on a phone, with one question that tells you what to cover.",
    who: ["Marketing teams running webinars, live demos and online events."],
    faqs: [
      { q: "Can registrations go to my email tool?", a: "On {plan:connect.webhooks}, through a signed webhook, which any automation tool's webhook trigger can catch." },
      { q: "Can I send the joining link automatically?", a: "Yes. The confirmation email can include the link and any details." },
    ],
    features: ["integrations"],
  }),
  fromApp("newsletter-signup", {
    category: "Marketing",
    meta: "A free newsletter sign-up form template: email, first name and topics, ready to embed on your site.",
    lead: "Three questions. Embed it on your site or share the link, and send subscribers to your email tool on {plan:connect.webhooks}.",
    who: ["Writers, shops and brands growing a mailing list."],
    faqs: [
      { q: "Can I embed it?", a: "Yes, on any plan, inline or as a popup, or share the link." },
      { q: "Does it connect to my email tool?", a: "On {plan:connect.webhooks}, through a signed webhook, which any automation tool's webhook trigger can catch." },
    ],
    features: ["integrations", "branding"],
  }),
  fromApp("waitlist", {
    category: "Marketing",
    meta: "A free product waitlist form template: email, company, urgency and the problem they want solved.",
    lead: "Early-access sign-ups that also tell you who is keenest and why. Anyone who would use it straight away has to say what problem it would solve.",
    who: ["Founders and product teams launching something new."],
    faqs: [
      { q: "Can I see who to let in first?", a: "Filter responses by how soon people would use it. AI insights are also set up to tag each sign-up's topics and urgency; they switch on with {plan:ai.insights}." },
      { q: "Can I put it on my own domain?", a: "Yes, on {plan:domains}: forms.yourproduct.com." },
    ],
    features: ["insights", "branding", "logic"],
  }),
  fromApp("testimonial-request", {
    category: "Marketing",
    meta: "A free testimonial request form template: a quote, a photo and clear permission to use it.",
    lead: "Collect testimonials with the permission built in, so you never have to ask twice. The photo question only appears for people happy to be named.",
    who: ["Freelancers, agencies, coaches and shops who want social proof on their site."],
    faqs: [
      { q: "Can people upload a photo?", a: "Yes. Uploads are on every plan, up to 20 MB each on Free." },
      { q: "Can I thank them automatically?", a: "An AI reply is written and ready: a personal thank-you that mentions what they said and how you will use it. It switches on with {plan:ai.reply}." },
    ],
    features: ["ai-replies", "logic"],
  }),
  fromApp("quote-request", {
    category: "Sales",
    meta: "A free quote request form template: what someone needs, their budget and deadline, with enough detail to price it first time.",
    lead: "Everything you need to send a price without booking a discovery call first. The phone number is only asked for, and then required, when someone would rather talk, and a calculation adds up a starting price for the services picked.",
    who: ["Builders, designers, developers and any service business that quotes."],
    faqs: [
      { q: "Can the form work out the price?", a: "Each service carries a starting price, and a calculation adds up the ones picked into a first estimate. Change the prices to yours; calculations work on {plan:logic.calc}." },
      { q: "Can AI send a first reply?", a: "An AI reply is written and ready to answer each request from your price list, with a person checking it before it goes. It switches on with {plan:ai.reply}." },
    ],
    features: ["logic", "ai-replies", "calculations"],
  }),
  fromApp("booking-request", {
    category: "Business",
    meta: "A free appointment booking form template: service, preferred date and time, and anything you should know beforehand.",
    lead: "Requests for an appointment, with the details you need to confirm it by email. Follow-ups are asked when the last visit was, and a $20 deposit is set up for when they book.",
    who: ["Salons, clinics, coaches and consultants who confirm bookings by hand."],
    faqs: [
      { q: "Can people pay a deposit?", a: "Yes. A $20 deposit is set up; change it to yours. It works on {plan:payments} once you connect your own Stripe account, and the money goes straight to you, with no cut taken by Livoform." },
      { q: "Can the confirmation be personal?", a: "An AI reply is written and ready to acknowledge each request in your voice, repeating the service and time asked for. It switches on with {plan:ai.reply}." },
      { q: "Is it suitable for a clinic?", a: "For booking, yes. Livoform is not built for medical records, so the form asks for no health details; the practitioner goes through those in person." },
    ],
    features: ["payments", "ai-replies", "logic"],
  }),
  fromApp("bug-report", {
    category: "Business",
    meta: "A free bug report form template: what broke, steps to reproduce, severity, device and a screenshot.",
    lead: "The questions an engineer needs to fix a bug on the first try. People blocked by it are asked whether they have found a way round it for now.",
    who: ["Software teams collecting bug reports from customers or testers."],
    faqs: [
      { q: "Can reports go to our issue tracker?", a: "On {plan:connect.webhooks}, send each report through a signed webhook, which any automation tool's webhook trigger can catch." },
      { q: "Can urgent bugs alert us?", a: "Routing sends blockers to a person, and Slack on {plan:connect.slack} posts each one to a channel. AI insights are set up to tag each report's urgency and topic; they switch on with {plan:ai.insights}." },
    ],
    features: ["integrations", "insights", "logic"],
  }),
  fromApp("partnership-inquiry", {
    category: "Sales",
    meta: "A free partnership inquiry form template: who they are, the kind of partnership and what they propose.",
    lead: "Questions that tell you whether a partnership is worth a call. Integrations are asked for their API docs and affiliates where they would promote you.",
    who: ["Founders and partnership teams fielding reseller, integration and co-marketing requests."],
    faqs: [
      { q: "Can AI sort the good ones?", a: "An AI rule is set up that reads each proposal and sends the specific ones to an ending promising a reply within two working days, and AI insights tag each one's topics. Both switch on with {plan:logic.ai}." },
      { q: "Can I reply straight away?", a: "An AI reply is written and ready to acknowledge each proposal personally, without agreeing to anything. It switches on with {plan:ai.reply}." },
    ],
    features: ["logic", "insights", "ai-replies"],
  }),
  fromApp("creative-brief", {
    category: "Agency",
    updated: "2026-11-03",
    meta: "A free creative brief template: objective, success measure, audience, one message with proof, mandatories, deliverables, deadline, budget and approver.",
    lead: "A creative brief the client fills in, so the team starts from an agreed goal: what it should achieve and how you will know, who it is for, the one thing to remember and why to believe it, and what must be included or avoided. Picking other deliverables asks what they are, and the last question names the one person who approves.",
    who: [
      "Agencies and in-house creative teams taking briefs from clients or colleagues.",
      "Send it once per piece of work, not once per client. A website project might have one brief; a year of campaigns has one for each.",
    ],
    faqs: [
      { q: "Can clients attach guidelines?", a: "Yes, files up to 20 MB on Free, 150 MB on {plan:core} and 250 MB on Business." },
      { q: "Can I brand it as my agency?", a: "Yes. Your logo and colours on any plan; your domain and no Livoform badge on {plan:domains}." },
    ],
    features: ["branding", "logic"],
  }),
  fromApp("project-handover", {
    category: "Agency",
    updated: "2026-11-03",
    meta: "A free project handover checklist template: files received, accounts in the client's name, aftercare, anything missing and a signed sign-off.",
    lead: "The end of a project, confirmed in writing. The client says whether everything was delivered and what is missing, which final files they have, and, for a website, which accounts are now in their name. Then who looks after it, what aftercare was agreed, and a signature to sign off, or what has to happen first.",
    who: [
      "Studios, freelancers and agencies finishing client work, who want a record of what was handed over and when it was accepted.",
      "Walk through it on the handover call, then let the client sign in their own time. Six months later, the response answers \"did we ever get the font licences?\"",
    ],
    faqs: [
      { q: "Should clients send passwords through it?", a: "No, and the form says so. It asks which accounts are in the client's name and whether they have logged in, never for the logins themselves. Share those with a password manager." },
      { q: "What if the client is not ready to sign off?", a: "Answering no hides the signature and asks what needs to happen first, so you get a list to work through rather than silence." },
      { q: "Does it suit projects that are not websites?", a: "Yes. The account questions only appear for a website. A brand, a campaign or anything else goes straight from the files to looking after it." },
    ],
    features: ["logic", "branding", "notifications"],
  }),
  fromApp("client-feedback", {
    updated: "2026-11-03",
    category: "Agency",
    meta: "A free project feedback form template: satisfaction with the result and the process, what stood out and permission to quote.",
    lead: "Send it when a project wraps. A few questions tell you how it went and hand you a testimonial: a result rated 1 or 2 makes the what-could-be-better question required, and a yes to being quoted asks how to credit them.",
    who: ["Studios, freelancers and agencies closing out client work."],
    faqs: [
      { q: "Can I use their answers as testimonials?", a: "Yes. The form asks permission, and how they would like to be credited, so you know which quotes you can use." },
      { q: "Can I see how clients feel overall?", a: "Analytics show the averages on every plan. AI insights are set up to read the written answers too; they switch on with {plan:ai.insights}." },
    ],
    features: ["insights", "logic"],
  }),
  fromApp("photography-booking", {
    category: "Personal",
    meta: "A free photography booking form template: shoot type, date, location, hours and the shots that matter.",
    lead: "The questions that tell you enough to confirm availability and send a quote. Weddings and events are asked roughly how many guests, and a $100 deposit to hold the date is set up.",
    who: ["Photographers and videographers taking bookings from their website or Instagram."],
    faqs: [
      { q: "Can I take a deposit?", a: "Yes. A $100 deposit is set up; change it to yours. It works on {plan:payments} once you connect your own Stripe account, and Livoform takes no cut." },
      { q: "Can it match my site?", a: "Yes. Your colours, fonts and logo; your own domain on {plan:domains}." },
    ],
    features: ["payments", "branding", "logic"],
  }),
  fromApp("quiz", {
    category: "Education",
    meta: "A free quiz template: four marked questions with answer keys, a 60% pass mark, and the score and right answers shown at the end.",
    lead: "A short knowledge check that comes marked. The four questions have their right answers set, the pass mark is 60%, options are shuffled, and each person sees their score and the answers as soon as they finish. Quiz marking is on {plan:quiz}.",
    who: ["Teachers, trainers and HR teams checking what people have learned. Swap the sample questions for your own and keep the marking."],
    faqs: [
      { q: "Can written answers be marked?", a: "Yes. The last question carries no marks as it comes; give it some and you mark it by hand in the response, while the rest are marked automatically." },
      { q: "Can people see their results?", a: "This one shows the score and the right answers straight away. You can switch to releasing results later, hide the answers, or add a timer." },
      { q: "What happens on Free?", a: "The questions work as a normal form and the answer keys are kept, with marking switched off. It turns on with {plan:quiz}." },
    ],
    features: ["quizzes"],
  }),
  fromApp("course-evaluation", {
    category: "Education",
    meta: "A free course evaluation form template: overall rating, teaching, pace, what helped and what to change.",
    lead: "Seven anonymous questions at the end of a course, so the next group gets a better one. Anyone who rates it 2 or lower has to say what they would change, and on {plan:ai.insights}, AI insights read the written answers for themes.",
    who: ["Teachers, lecturers and trainers asking students what worked."],
    faqs: [
      { q: "Can it be anonymous?", a: "Yes. There are no name or email questions, and responses carry no identity." },
      { q: "Can I compare courses?", a: "The course dropdown lets you filter responses and analytics by course." },
      { q: "What do AI insights add?", a: "On {plan:ai.insights}, each response is read for sentiment and topics, so you see what students keep praising or asking to change without reading every answer." },
    ],
    features: ["insights", "logic"],
  }),
  fromApp("course-registration", {
    category: "Education",
    meta: "A free course registration form template: student details, a guardian for under-18s, course level, schedule and the fee for that level.",
    lead: "Two short pages to register a student. A parent or guardian's name is asked for, and required, only when the student is under 18. The fee is worked out from the level chosen ($120, $150 or $180 to start with) and, on {plan:payments}, taken through your own Stripe account.",
    who: ["Schools, academies, tutors and clubs taking enrolments."],
    faqs: [
      { q: "How are fees taken?", a: "On {plan:payments}, connect your own Stripe account and the fee for the chosen level is charged as the form is sent. The money goes straight to you, and Livoform takes no cut. Change the prices in the level question's scores." },
      { q: "Can levels fill up?", a: "Yes. Each level has 12 places to start with, and on {plan:logic.advanced} a level closes once they are taken." },
    ],
    features: ["payments", "calculations", "logic"],
  }),
  fromApp("course-application", {
    category: "Education",
    meta: "A free program application form template: background, experience, a statement and a CV, for courses, bootcamps and scholarships.",
    lead: "Three pages that applicants can save and come back to, with a document upload at the end.",
    who: ["Bootcamps, fellowships, scholarships and selective courses."],
    faqs: [
      { q: "Can applicants save and come back?", a: "Yes. Half-finished applications are kept and come with a link to carry on." },
      { q: "Can AI help shortlist?", a: "AI insights come set up: on {plan:ai.insights}, each application is read for sentiment, topics and urgency, so the strongest are easier to find." },
    ],
    features: ["insights"],
  }),
  fromApp("donation-form", {
    category: "Nonprofit",
    meta: "A free donation form template for charities: the giver's details, a gift in someone's name, a message, and a gift amount they choose, through your own Stripe.",
    lead: "Who is giving, whether it's in someone's name, and how they'd like to hear from you. The name of the person honoured is asked only for a dedicated gift. The gift comes set up as pay what you want, from $5 with $25 suggested, and is taken through your own Stripe account on {plan:payments}.",
    who: ["Charities, nonprofits and community groups taking one-off gifts online, from a website, an email or a QR code at an event."],
    faqs: [
      { q: "How does the payment work?", a: "On {plan:payments}, connect your own Stripe account and each giver chooses an amount, from a $5 minimum with $25 suggested. Change the amounts, or set a fixed gift, in the form's payment settings." },
      { q: "Does the money go to us?", a: "Yes, straight to your Stripe account. Stripe's own fees apply; Livoform takes nothing from the gift." },
    ],
    features: ["payments", "logic", "branding"],
  }),
  fromApp("supporter-survey", {
    category: "Nonprofit",
    meta: "A free supporter survey template for nonprofits: how people support you, how they found you, why your work matters to them and what they want to hear about.",
    lead: "Six questions about why people give their time or money, how they found you and what they'd like to hear about, ending with an optional email for updates. Anyone who picks “Nothing, thanks” isn't asked for an email, and on {plan:ai.insights}, AI insights read the written answers for themes.",
    who: ["Charities and community groups planning their newsletter, events or next appeal around what supporters care about."],
    faqs: [
      { q: "Can I see the answers summed up?", a: "Yes. Analytics show the totals for each choice on every plan, and on {plan:ai.insights}, AI insights read the written answers for themes." },
      { q: "Can supporters answer anonymously?", a: "Yes. The email question is optional, and you can remove it." },
    ],
    features: ["insights", "logic", "analytics"],
  }),
  fromApp("feature-request", {
    category: "Feedback",
    meta: "A free feature request form template: what people want to do, why, how important it is and how they manage today.",
    lead: "Five questions that get past “please add X” to the job behind it and how much it matters, with an optional email so you can follow up. How people manage without it is asked only when they say it's important, and on {plan:ai.insights}, AI insights read every request.",
    who: ["Product and support teams who want requests in one place, with the reason attached, instead of scattered across emails and chats."],
    faqs: [
      { q: "Can I find the common requests?", a: "AI insights come set up: on {plan:ai.insights}, every written answer is read and the topics that keep coming up are reported." },
      { q: "Can requests go to our tools?", a: "On {plan:connect.slack}, each one can post to Slack, Discord or Teams, add a row to Google Sheets or Notion, or go to any tool through a webhook." },
    ],
    features: ["insights", "logic", "integrations"],
  }),
  fromApp("ticket-follow-up", {
    category: "Feedback",
    meta: "A free support ticket follow-up template: was the problem solved, a rating, what went well and what could be better.",
    lead: "Four quick questions to send after a ticket closes, so you know whether the problem was really solved and how the help felt. A low rating skips “what went well”, and an unsolved problem or a low rating makes “what could we have done better” required. On {plan:ai.insights}, AI insights read each answer for sentiment and urgency.",
    who: ["Support teams measuring satisfaction (CSAT) after each conversation, from a link in the closing email."],
    faqs: [
      { q: "Can I see the average rating?", a: "Yes. Analytics show the average and how it changes over 7, 30 or 90 days, on every plan." },
      { q: "Can I tie an answer to a ticket?", a: "Yes. A hidden field takes a ticket number from the link and saves it with the response, on every plan." },
    ],
    features: ["analytics", "insights", "logic"],
  }),
  fromApp("user-interview-screener", {
    category: "Feedback",
    meta: "A free user interview screener template: role, how often they use products like yours, when they're free and consent to recording.",
    lead: "Six questions that find the right people for a research call. Anyone who rarely or never uses products like yours finishes after the usage question, without being asked for times or consent, and on {plan:ai.insights}, AI insights read each answer.",
    who: ["Product designers and researchers recruiting for interviews and usability tests."],
    faqs: [
      { q: "Can I screen people out?", a: "It already does: a rule on every plan ends the form for rare users. Change the answer it looks at, or add more. On {plan:logic.advanced}, several endings can send each group to a different message." },
      { q: "Can I tie answers to a user?", a: "Yes. A hidden field takes a user id from the link and saves it with the response without showing it, on every plan." },
    ],
    features: ["logic", "insights"],
  }),
  fromApp("beta-tester-application", {
    category: "Feedback",
    meta: "A free beta tester application template: devices, what they'd use it for and how much time they can give each week.",
    lead: "Five questions to pick testers who have the right devices and the time to use what you're building. Anyone who can give under an hour a week finishes there, before the longer question about how they'd use it.",
    who: ["Product teams opening a beta or an early-access programme."],
    faqs: [
      { q: "Can I close it when the beta is full?", a: "Yes. A form can close after a number of responses or at a date, on every plan." },
      { q: "Can applicants join a waitlist instead?", a: "Yes. Use this alongside the waitlist template, and send people who aren't picked to it from the thank-you page." },
    ],
    features: ["logic", "analytics"],
  }),
  fromApp("lead-magnet-download", {
    category: "Marketing",
    meta: "A free lead magnet form template: name, email, role and consent, in exchange for a guide, checklist or e-book.",
    lead: "Four questions, and the download link goes out in the confirmation email. Each entry keeps the campaign it came from.",
    who: ["Marketers and creators growing a list with a guide, template or e-book."],
    faqs: [
      { q: "How do people get the download?", a: "Put the link in the confirmation email, which goes to the address they typed. On {plan:forms.redirect}, you can also send them to a page of your own after they finish." },
      { q: "Can new contacts go to our CRM?", a: "On {plan:connect.apps}, each one can go to HubSpot, Google Sheets, Notion or Airtable as it arrives." },
    ],
    features: ["integrations", "branding"],
  }),
  fromApp("giveaway-entry", {
    category: "Marketing",
    meta: "A free giveaway entry form template: name, email, a skill question and agreement to the terms.",
    lead: "Four questions, with a skill question you write yourself and a required agreement to your terms. Turn off “more than one response” to keep it to one entry per device.",
    who: ["Brands and creators running a giveaway or contest on social media or at an event."],
    faqs: [
      { q: "Can I stop people entering twice?", a: "Turn off multiple responses in the form's security settings to limit it to one from each device. The spam check and rate limits are on by default." },
      { q: "Can it close at a date?", a: "Yes. Set the form to close at a date and time, on every plan." },
    ],
    features: ["security", "share-and-embed"],
  }),
  fromApp("coaching-intake", {
    category: "Business",
    meta: "A free coaching intake form template: a new client's goals, what they've tried, what success looks like, a session package and when they're free.",
    lead: "Eight questions over two short pages, so you know what a client wants before the first session. The package they pick (one, four or eight sessions) sets the price, and on {plan:payments} it is taken through your own Stripe account as they send the form.",
    who: ["Coaches, consultants and mentors starting work with a new client."],
    faqs: [
      { q: "How does payment work?", a: "On {plan:payments}, connect your own Stripe account and the price of the chosen package is charged as the form is sent, with no cut taken by Livoform. Change the prices in the package question's scores." },
      { q: "Should clients tell me about their health here?", a: "No. Livoform isn't built for health or medical records and doesn't offer HIPAA compliance, so the form asks people to leave health details for the session, where you can talk in person." },
      { q: "Can it look like my brand?", a: "Yes. Your logo and colours on every plan; your fonts, custom CSS and domain on {plan:design.css}." },
    ],
    features: ["payments", "calculations", "branding"],
  }),
  fromApp("session-check-in", {
    category: "Business",
    meta: "A free session check-in template for coaches: how it's gone, wins, blockers and what to focus on next.",
    lead: "Five questions a client answers before each session, so you start where it matters instead of catching up. A score of 2 or lower makes “what got in the way” required, and anyone moving the next session is asked when would suit instead.",
    who: ["Coaches, mentors and consultants who meet clients regularly."],
    faqs: [
      { q: "Can I see a client's check-ins over time?", a: "Yes. Search the inbox by their name or email to see every check-in they've sent." },
      { q: "Can I get each one by email?", a: "Yes. Notifications send each response to your inbox as it arrives, on every plan." },
    ],
    features: ["logic", "inbox", "notifications"],
  }),
  fromApp("viewing-request", {
    category: "Real estate",
    meta: "A free property viewing request template: which property, buying or renting, contact details and when they're free.",
    lead: "A viewing request: the property, whether they want to buy or rent, and the times that suit them. Buyers are asked how they're buying; renters are asked when they'd move in and how many would live there.",
    who: ["Estate and letting agents taking viewing requests from listings, a website or a QR code on a board."],
    faqs: [
      { q: "Can requests go to the right agent?", a: "Yes. Notification rules send each request to the right inbox by its answers, on every plan." },
      { q: "Can I put it on a sign or flyer?", a: "Yes. Every form has a QR code to print." },
    ],
    features: ["logic", "notifications", "share-and-embed"],
  }),
  fromApp("tenant-application", {
    category: "Real estate",
    meta: "A free tenant application template: details, move-in date, work and references, ID and proof of income uploads, and a signature.",
    lead: "Three short pages: who's applying, their work and references, then their documents and a signature confirming it's true. The employer question appears only for people in work, and the landlord reference only for people renting now.",
    who: ["Letting agents and landlords who want complete applications, with the documents attached, before a viewing turns into an offer."],
    faqs: [
      { q: "How big can uploads be?", a: "Up to 20 MB a file on Free, 150 MB on {plan:core} and 250 MB on Business." },
      { q: "Can I protect the form with a password?", a: "Yes. Give the form a password and only people you send it to can open it." },
    ],
    features: ["file-uploads", "security", "logic"],
  }),
  fromApp("table-reservation", {
    category: "Hospitality",
    meta: "A free table reservation form template: day, time, party size, name, phone, email and any dietary needs or occasion.",
    lead: "Seven questions for a table request, with a confirmation email to the guest and a notification to you as it arrives.",
    who: ["Restaurants, cafés and bars taking booking requests from a website or social profile."],
    faqs: [
      { q: "Does it confirm the table automatically?", a: "It sends the guest a confirmation that you've received the request; you confirm the table yourself. Livoform doesn't manage seating." },
      { q: "Can guests book in another language?", a: "On {plan:forms.languages}, the form can be offered in several languages{core:, translated by AI on {plan:ai.reply}|, translated by AI}." },
    ],
    features: ["notifications", "multi-language"],
  }),
  fromApp("catering-order", {
    category: "Hospitality",
    meta: "A free catering order form template: event date, number of guests, menu choices, dietary needs and delivery details.",
    lead: "Two short pages: the event and the menu, then where and when to deliver. Each menu choice has a price per guest, the form works out the total from the number of guests, and on {plan:payments} it takes a 25% deposit through your own Stripe account.",
    who: ["Restaurants and caterers taking orders for offices, parties and events."],
    faqs: [
      { q: "Can it add up the order?", a: "Yes, on {plan:logic.calc}. The prices per guest sit in the menu question's scores (from $4 for drinks to $22 for a hot buffet, to start with); change them to yours, and the total and deposit follow." },
      { q: "Where does the deposit go?", a: "Straight to your own Stripe account, with no cut taken by Livoform. Until you connect Stripe, orders arrive without payment." },
      { q: "Can I stop orders for dates we're full?", a: "Set the form to close at a date, or take it down and reopen it when you have room." },
    ],
    features: ["calculations", "payments"],
  }),
  fromApp("class-booking", {
    category: "Health and wellness",
    meta: "A free class booking form template for gyms and studios: the class, the time slot, experience level and contact details.",
    lead: "Five questions to book a place in a class, and newcomers are offered a short introduction before it starts. Each time slot has 12 places that close when they're taken, and the $15 class fee is taken through your own Stripe account, both on {plan:payments}.",
    who: ["Gyms, yoga, dance and pilates studios taking bookings for classes and workshops."],
    faqs: [
      { q: "Can a class have limited places?", a: "It comes with 12 places in each time slot. On {plan:logic.advanced}, a slot closes for new people when they're gone; change the number in the time question's settings." },
      { q: "Can people pay when they book?", a: "Yes, on {plan:payments}. Connect your own Stripe account and the $15 fee is charged as the booking is sent, with no cut taken by Livoform. Change the price in the form's payment settings." },
    ],
    features: ["payments", "logic"],
  }),
  fromApp("new-member-intake", {
    category: "Health and wellness",
    meta: "A free new member intake template for studios: goals, experience, emergency contact and a signed waiver. Not for medical history.",
    lead: "Two short pages: goals and experience, then an emergency contact and a signature on your waiver. Members new to it are offered a free introduction with an instructor. It doesn't ask for medical history, and Livoform isn't built for health records.",
    who: ["Gyms and wellness studios welcoming new members."],
    faqs: [
      { q: "Can I ask about medical conditions?", a: "Livoform isn't built for medical or health records and doesn't offer HIPAA compliance, so keep those questions out of the form. The form asks members to tell an instructor about health or injuries in person." },
      { q: "How do members sign?", a: "A signature question lets them sign with a finger or a mouse, and the signature is kept with their response." },
    ],
    features: ["logic", "security"],
  }),
];
