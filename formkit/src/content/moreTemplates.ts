import { builtinTemplate } from "../../convex/model/builtinTemplates";
import type { FormTemplate, TemplateQuestion } from "./templates";

/**
 * Site copy for the rest of Formkit's templates. The questions, pages and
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

type Copy = Omit<FormTemplate, "slug" | "name" | "icon" | "time" | "pages" | "questions" | "blurb"> & { blurb?: string };

function fromApp(slug: string, copy: Copy): FormTemplate {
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
  };
}

export const MORE_TEMPLATES: FormTemplate[] = [
  fromApp("contact-form", {
    category: "Business",
    logic: false,
    meta: "A free contact form template: name, email, topic and message, with notifications to your inbox and spam protection built in.",
    lead: "Five short questions: who, what it is about, the message and a news opt-in. Answers land in your inbox and your email, and an invisible check keeps bots out.",
    who: ["Anyone with a website. Embed it on your contact page, or share the link from your email signature and social profiles."],
    faqs: [
      { q: "Can messages go to different people?", a: "Yes. Routing rules send each message to the right inbox by the topic someone picks." },
      { q: "Will I get spam?", a: "Every form has a Cloudflare Turnstile check, usually unseen, with no tick box: when Turnstile can’t run, the browser solves a small puzzle by itself. There are limits on floods too, on every plan." },
    ],
    features: ["branding"],
  }),
  fromApp("branding-questionnaire", {
    category: "Agency",
    logic: false,
    meta: "A free branding questionnaire template: the business, its audience, personality, competitors and references, before a brand project starts.",
    lead: "The questions a brand designer asks in the first meeting, answered before it. Clients can upload references and pick the words that fit.",
    who: ["Brand designers and studios who want the discovery conversation to start from answers, not a blank page."],
    faqs: [
      { q: "Can clients upload moodboards?", a: "Yes, files up to 20 MB on Free, 150 MB on Pro and 250 MB on Business." },
      { q: "Can I put my own logo on it?", a: "Yes. Add your logo and colours on any plan, and your own domain on Pro." },
    ],
    features: ["branding", "ai-replies"],
  }),
  fromApp("job-application", {
    category: "HR",
    logic: false,
    meta: "A free job application form template: eligibility, role, experience, portfolio, resume upload and a one-minute voice intro, across three pages.",
    lead: "Three pages, about seven minutes, and no cover letter. Resumes upload straight into each response, and applicants can record a one-minute intro you play back in the inbox.",
    who: ["Small teams hiring without an applicant tracking system. Share one link per role, or one form with a role dropdown."],
    faqs: [
      { q: "Can I score applicants?", a: "On Pro, calculations can score answers, and AI insights can rate how well each fits what you are looking for." },
      { q: "Can colleagues review applications?", a: "Yes. Invite them to your company as members, or as guests to just this form." },
      { q: "How does the voice intro work?", a: "Applicants press record and talk for up to a minute, then listen back before they send. It is optional, and you can change the limit to anything from 15 seconds to 5 minutes, or remove it. Recordings play in each response." },
    ],
    features: ["ai-replies", "insights"],
  }),
  fromApp("rsvp", {
    category: "Events",
    logic: false,
    meta: "A free RSVP form template: attending or not, how many are coming, dietary needs and a message.",
    lead: "Can you make it, how many are coming, dietary needs and a message. Add one rule, on any plan, so people who cannot come skip straight to the end.",
    who: ["Weddings, parties, dinners and team events. Anyone who needs a head count and a list of dietary needs."],
    faqs: [
      { q: "Can I close it at a date?", a: "Yes. Closing rules stop answers at a date or after a number of responses." },
      { q: "Can people change their answer?", a: "They can send it again; you see both and the latest is marked." },
    ],
    features: ["logic"],
  }),
  fromApp("project-discovery", {
    category: "Agency",
    logic: false,
    meta: "A free project discovery form template: goals, audience, scope, constraints and success measures, before you write a proposal.",
    lead: "The discovery call as a form: what they want, for whom, by when and how success will be measured.",
    who: ["Consultants, developers and agencies who write proposals and want the facts first."],
    faqs: [
      { q: "Can AI draft my reply?", a: "On Pro, AI replies can write each prospect a first response from your instructions and your own prices." },
      { q: "Can I send the answers to my CRM?", a: "On Pro, straight into HubSpot, or to any other CRM through a signed webhook, the moment a response arrives." },
    ],
    features: ["ai-replies", "integrations"],
  }),
  fromApp("support-request", {
    category: "Business",
    logic: false,
    meta: "A free support request form template: who, what, how urgent and a screenshot, routed to the right person.",
    lead: "A tidy support form: topic, urgency, what happened, the page and a screenshot. Add routing so urgent issues go straight to the right person.",
    who: ["Small teams without a help desk, or anyone who wants requests in one place instead of scattered email."],
    faqs: [
      { q: "Can urgent requests go to someone else?", a: "Yes. Notification routing sends each response to a person by what was picked." },
      { q: "Can people get an instant answer?", a: "On Pro, AI replies can answer common questions from facts you give it, straight away." },
    ],
    features: ["ai-replies", "integrations"],
  }),
  fromApp("order-form", {
    category: "Business",
    logic: false,
    meta: "A free order form template: products, quantities, delivery details and a date. Take payment through your own Stripe on Pro.",
    lead: "Product, quantity, specification, artwork and delivery, in two short pages. On Pro, add a calculation for the total and take the payment through your own Stripe.",
    who: ["Small shops, makers and caterers taking orders without a full online store."],
    faqs: [
      { q: "Can it work out the total?", a: "On Pro, calculations add up prices and quantities, and the payment can charge that total." },
      { q: "Does Formkit take a cut of payments?", a: "No. Payments go straight to your Stripe account." },
    ],
    features: ["payments", "logic"],
  }),
  fromApp("customer-satisfaction-survey", {
    category: "Feedback",
    logic: false,
    meta: "A free customer satisfaction (CSAT) survey template: overall satisfaction, what went well, what to fix and permission to follow up.",
    lead: "Five questions that measure satisfaction and tell you why. Short enough that people finish it.",
    who: ["Businesses of any size that want a steady read on how customers feel, after a purchase, a project or a support conversation."],
    faqs: [
      { q: "Can I see the average score?", a: "Yes. Analytics show the spread and average for every scale question." },
      { q: "Can AI tell me what people are unhappy about?", a: "On Pro, AI insights read every answer for sentiment and topics, and write a report." },
    ],
    features: ["insights", "ai-replies"],
  }),
  fromApp("nps-survey", {
    category: "Feedback",
    logic: false,
    meta: "A free NPS survey template: the 0 to 10 recommend question, the reason behind the score, and how long they have been a customer.",
    lead: "Net Promoter Score in two questions and a follow-up. The reason matters more than the number, so it asks for both.",
    who: ["Product, success and marketing teams tracking loyalty over time."],
    faqs: [
      { q: "Does it work out the NPS?", a: "Scores appear in analytics; on Pro, a calculation can label each person a promoter, passive or detractor." },
      { q: "Can detractors get a personal reply?", a: "On Pro, AI replies can answer low scores with an apology and an offer to talk." },
    ],
    features: ["logic", "ai-replies", "insights"],
  }),
  fromApp("event-feedback", {
    category: "Events",
    logic: false,
    meta: "A free event feedback form template: overall rating, the best session, the venue and what to change next time.",
    lead: "Six questions sent the morning after, while the event is fresh. People who want to hear about the next one can leave an email.",
    who: ["Conference, meetup and workshop organisers who want to make the next one better."],
    faqs: [
      { q: "Can I share it with a QR code?", a: "Yes. Every form has a QR code for slides and printed signs." },
      { q: "Can I compare events?", a: "Duplicate the form for each event and compare the analytics side by side." },
    ],
    features: ["insights"],
  }),
  fromApp("employee-feedback", {
    category: "HR",
    logic: false,
    meta: "A free employee feedback survey template: happiness, workload, support, growth and what to change, as a regular pulse.",
    lead: "Seven questions for a monthly or quarterly pulse. Short enough to answer honestly, specific enough to act on.",
    who: ["HR teams and team leads who want an honest read on morale without a big annual survey."],
    faqs: [
      { q: "Can it be anonymous?", a: "Yes. Leave out the name and email questions and responses carry no identity." },
      { q: "Can I spot themes quickly?", a: "On Pro, AI insights group what people wrote into topics and sentiment." },
    ],
    features: ["insights"],
  }),
  fromApp("exit-interview", {
    category: "HR",
    logic: false,
    meta: "A free exit interview form template: why someone is leaving, what went well, what would have kept them, and whether they would return.",
    lead: "Eight questions, asked kindly. People are often more honest in a form than in a meeting on their last day.",
    who: ["HR teams and founders who want to learn why people leave, and keep the next person longer."],
    faqs: [
      { q: "Who can see the answers?", a: "Only the people you give access to. Keep it to HR by inviting only them to the form." },
      { q: "Can I track reasons over time?", a: "Analytics count every answer to the main-reason question across all responses." },
    ],
    features: ["insights"],
  }),
  fromApp("employee-onboarding", {
    category: "HR",
    logic: false,
    meta: "A free new hire onboarding form template: personal details, equipment, working pattern and an emergency contact before day one.",
    lead: "Everything you need from a new starter before their first day, in three short pages.",
    who: ["Office managers and HR teams getting laptops, access and welcome packs ready in time."],
    faqs: [
      { q: "Is the data kept safe?", a: "Responses are stored in the United States, sign-in can use two-factor or a passkey, and on Business you can set retention rules to erase them after a period." },
      { q: "Can IT get the equipment answers?", a: "Yes. Route notifications to IT, or send them to Slack on Pro." },
    ],
    features: ["integrations"],
  }),
  fromApp("time-off-request", {
    category: "HR",
    logic: false,
    meta: "A free time off request form template: type of leave, dates and cover, sent straight to the right manager.",
    lead: "A simple leave request: type, dates and who covers. Managers hear straight away.",
    who: ["Small teams that track leave in a spreadsheet and want requests in one place."],
    faqs: [
      { q: "Can requests go to each person's manager?", a: "Routing rules send each request to a manager by the team someone picks." },
      { q: "Can it fill a spreadsheet?", a: "On Pro, Google Sheets stays up to date with every request." },
    ],
    features: ["integrations"],
  }),
  fromApp("volunteer-signup", {
    category: "Events",
    logic: false,
    meta: "A free volunteer sign-up form template: availability, roles and anything organisers should know.",
    lead: "Seven questions that tell you who can help, when, and doing what.",
    who: ["Charities, clubs, schools and event organisers building a volunteer rota."],
    faqs: [
      { q: "Can I cap how many sign up for a role?", a: "On Pro, limited places close an option once it is full." },
      { q: "Is it free for a charity?", a: "Yes. The free plan has unlimited forms, responses and members." },
    ],
    features: ["logic"],
  }),
  fromApp("workshop-registration", {
    category: "Events",
    logic: false,
    meta: "A free workshop registration form template: date, experience level and places, with payment through your own Stripe on Pro.",
    lead: "Book places on a workshop and, on Pro, take the payment in the same step through your own Stripe.",
    who: ["Trainers, studios, teachers and coaches running paid sessions."],
    faqs: [
      { q: "Can it charge per place?", a: "On Pro, a calculation multiplies places by the price and the payment charges that total." },
      { q: "Can dates close when full?", a: "On Pro, limited places close a date once it is booked out." },
    ],
    features: ["payments", "logic"],
  }),
  fromApp("webinar-registration", {
    category: "Marketing",
    logic: false,
    meta: "A free webinar registration form template: name, work email, company and role, plus the question each person wants answered.",
    lead: "Short enough to fill in on a phone, with one question that tells you what to cover.",
    who: ["Marketing teams running webinars, live demos and online events."],
    faqs: [
      { q: "Can registrations go to my email tool?", a: "On Pro, through a signed webhook, which any automation tool's webhook trigger can catch." },
      { q: "Can I send the joining link automatically?", a: "Yes. The confirmation email can include the link and any details." },
    ],
    features: ["integrations"],
  }),
  fromApp("newsletter-signup", {
    category: "Marketing",
    logic: false,
    meta: "A free newsletter sign-up form template: email, first name and topics, ready to embed on your site.",
    lead: "Three questions. Embed it on your site or share the link, and send subscribers to your email tool on Pro.",
    who: ["Writers, shops and brands growing a mailing list."],
    faqs: [
      { q: "Can I embed it?", a: "Yes, on any plan, inline or as a popup, or share the link." },
      { q: "Does it connect to my email tool?", a: "On Pro, through a signed webhook, which any automation tool's webhook trigger can catch." },
    ],
    features: ["integrations", "branding"],
  }),
  fromApp("waitlist", {
    category: "Marketing",
    logic: false,
    meta: "A free product waitlist form template: email, company, urgency and the problem they want solved.",
    lead: "Early-access sign-ups that also tell you who is keenest and why.",
    who: ["Founders and product teams launching something new."],
    faqs: [
      { q: "Can I rank who to let in first?", a: "On Pro, AI insights score each sign-up by how well it fits what you are looking for." },
      { q: "Can I put it on my own domain?", a: "Yes, on Pro: forms.yourproduct.com." },
    ],
    features: ["insights", "branding"],
  }),
  fromApp("testimonial-request", {
    category: "Marketing",
    logic: false,
    meta: "A free testimonial request form template: a quote, a photo and clear permission to use it.",
    lead: "Collect testimonials with the permission built in, so you never have to ask twice.",
    who: ["Freelancers, agencies, coaches and shops who want social proof on their site."],
    faqs: [
      { q: "Can people upload a photo?", a: "Yes. Uploads are on every plan, up to 20 MB each on Free." },
      { q: "Can I thank them automatically?", a: "On Pro, AI replies can write each person a personal thank-you." },
    ],
    features: ["ai-replies"],
  }),
  fromApp("quote-request", {
    category: "Sales",
    logic: false,
    meta: "A free quote request form template: what someone needs, their budget and deadline, with enough detail to price it first time.",
    lead: "Seven questions that get you everything needed to send a price, not book a discovery call.",
    who: ["Builders, designers, developers and any service business that quotes."],
    faqs: [
      { q: "Can the form work out the price?", a: "On Pro, calculations can turn answers into an estimate, and show it on the thank-you screen." },
      { q: "Can AI send a first reply?", a: "On Pro, AI replies can answer each request from your price list straight away." },
    ],
    features: ["logic", "ai-replies"],
  }),
  fromApp("booking-request", {
    category: "Business",
    logic: false,
    meta: "A free appointment booking form template: service, preferred date and time, and anything you should know beforehand.",
    lead: "Requests for an appointment, with the details you need to confirm it by email.",
    who: ["Salons, clinics, coaches and consultants who confirm bookings by hand."],
    faqs: [
      { q: "Can people pay a deposit?", a: "On Pro, take a payment through your own Stripe when they book." },
      { q: "Can the confirmation be personal?", a: "On Pro, AI replies can write each person a confirmation in your voice." },
    ],
    features: ["payments", "ai-replies"],
  }),
  fromApp("bug-report", {
    category: "Business",
    logic: false,
    meta: "A free bug report form template: what broke, steps to reproduce, severity, device and a screenshot.",
    lead: "The questions an engineer needs to fix a bug on the first try.",
    who: ["Software teams collecting bug reports from customers or testers."],
    faqs: [
      { q: "Can reports go to our issue tracker?", a: "On Pro, send each report through a signed webhook, which any automation tool's webhook trigger can catch." },
      { q: "Can urgent bugs alert us?", a: "Routing sends blockers to a person, and Slack on Pro posts each one to a channel." },
    ],
    features: ["integrations"],
  }),
  fromApp("partnership-inquiry", {
    category: "Sales",
    logic: false,
    meta: "A free partnership inquiry form template: who they are, the kind of partnership and what they propose.",
    lead: "Six questions that tell you whether a partnership is worth a call.",
    who: ["Founders and partnership teams fielding reseller, integration and co-marketing requests."],
    faqs: [
      { q: "Can AI sort the good ones?", a: "On Pro, AI logic can decide which proposals fit and route them to you, and AI insights score each one." },
      { q: "Can I reply straight away?", a: "On Pro, AI replies can acknowledge each proposal personally." },
    ],
    features: ["logic", "insights"],
  }),
  fromApp("creative-brief", {
    category: "Agency",
    logic: false,
    meta: "A free creative brief template: objective, audience, message, tone, deliverables, deadline and budget.",
    lead: "A creative brief the client fills in, so the team starts from an agreed goal.",
    who: ["Agencies and in-house creative teams taking briefs from clients or colleagues."],
    faqs: [
      { q: "Can clients attach guidelines?", a: "Yes, files up to 20 MB on Free, 150 MB on Pro and 250 MB on Business." },
      { q: "Can I brand it as my agency?", a: "Yes. Your logo and colours on any plan; your domain and no Formkit badge on Pro." },
    ],
    features: ["branding"],
  }),
  fromApp("client-feedback", {
    category: "Agency",
    logic: false,
    meta: "A free project feedback form template: satisfaction with the result and the process, what stood out and permission to quote.",
    lead: "Send it when a project wraps. Six questions tell you how it went and hand you a testimonial.",
    who: ["Studios, freelancers and agencies closing out client work."],
    faqs: [
      { q: "Can I use their answers as testimonials?", a: "Yes. The last question asks permission, so you know which quotes you can use." },
      { q: "Can I see how clients feel overall?", a: "Analytics show the averages; on Pro, AI insights read the written answers too." },
    ],
    features: ["insights"],
  }),
  fromApp("photography-booking", {
    category: "Personal",
    logic: false,
    meta: "A free photography booking form template: shoot type, date, location, hours and the shots that matter.",
    lead: "Seven questions that tell you enough to confirm availability and send a quote.",
    who: ["Photographers and videographers taking bookings from their website or Instagram."],
    faqs: [
      { q: "Can I take a deposit?", a: "On Pro, through your own Stripe account, and Formkit takes no cut." },
      { q: "Can it match my site?", a: "Yes. Your colours, fonts and logo; your own domain on Pro." },
    ],
    features: ["payments", "branding"],
  }),
  fromApp("quiz", {
    category: "Education",
    logic: false,
    meta: "A free quiz template: multiple choice, checkboxes and written answers. On Pro, add right answers, a timer, a pass mark and results.",
    lead: "A short knowledge check. Turn on quiz mode (Pro) to mark the right answers, set a timer and a pass mark, and release results when you are ready.",
    who: ["Teachers, trainers and HR teams checking what people have learned."],
    faqs: [
      { q: "Can written answers be marked?", a: "Yes. Mark them by hand in the response; everything else is marked automatically." },
      { q: "Can people see their results?", a: "Straight away, or when you release them, with or without the right answers." },
    ],
    features: ["quizzes"],
  }),
  fromApp("course-evaluation", {
    category: "Education",
    logic: false,
    meta: "A free course evaluation form template: overall rating, teaching, pace, what helped and what to change.",
    lead: "Seven anonymous questions at the end of a course, so the next group gets a better one.",
    who: ["Teachers, lecturers and trainers asking students what worked."],
    faqs: [
      { q: "Can it be anonymous?", a: "Yes. There are no name or email questions, and responses carry no identity." },
      { q: "Can I compare courses?", a: "The course dropdown lets you filter responses and analytics by course." },
    ],
    features: ["insights"],
  }),
  fromApp("course-registration", {
    category: "Education",
    logic: false,
    meta: "A free course registration form template: student details, course level, schedule and anything the teacher should know.",
    lead: "Two short pages to register a student, with room for learning needs.",
    who: ["Schools, academies, tutors and clubs taking enrolments."],
    faqs: [
      { q: "Can it take fees?", a: "On Pro, take the course fee through your own Stripe account." },
      { q: "Can levels fill up?", a: "On Pro, limited places close a level once it is full." },
    ],
    features: ["payments", "logic"],
  }),
  fromApp("course-application", {
    category: "Education",
    logic: false,
    meta: "A free program application form template: background, experience, a statement and a CV, for courses, bootcamps and scholarships.",
    lead: "Three pages that applicants can save and come back to, with a document upload at the end.",
    who: ["Bootcamps, fellowships, scholarships and selective courses."],
    faqs: [
      { q: "Can applicants save and come back?", a: "Yes. Half-finished applications are kept and come with a link to carry on." },
      { q: "Can AI help shortlist?", a: "On Pro, AI insights score each application against what you are looking for." },
    ],
    features: ["insights"],
  }),
  fromApp("donation-form", {
    category: "Nonprofit",
    logic: false,
    meta: "A free donation form template for charities: the giver's details, a gift in someone's name, receipt details and a message. Take the gift through your own Stripe on Pro.",
    lead: "Who is giving, whether it's in someone's name, and how they'd like to hear from you. The payment itself is set up in the form's settings: connect your own Stripe account on Pro and choose a fixed gift or pay what you want.",
    who: ["Charities, nonprofits and community groups taking one-off gifts online, from a website, an email or a QR code at an event."],
    faqs: [
      { q: "How does the payment work?", a: "On Pro, connect your own Stripe account in the form's settings. You can set a fixed amount or let people pay what they want above a minimum, and the answers are kept once the gift is paid." },
      { q: "Does the money go to us?", a: "Yes, straight to your Stripe account. Stripe's own fees apply; Formkit takes nothing from the gift." },
    ],
    features: ["payments", "branding"],
  }),
  fromApp("supporter-survey", {
    category: "Nonprofit",
    logic: false,
    meta: "A free supporter survey template for nonprofits: how people support you, how they found you, why your work matters to them and what they want to hear about.",
    lead: "Six questions about why people give their time or money, how they found you and what they'd like to hear about, ending with an optional email for updates.",
    who: ["Charities and community groups planning their newsletter, events or next appeal around what supporters actually care about."],
    faqs: [
      { q: "Can I see the answers summed up?", a: "Yes. Analytics show the totals for each choice on every plan, and on Pro, AI insights read the written answers for themes." },
      { q: "Can supporters answer anonymously?", a: "Yes. The email question is optional, and you can remove it." },
    ],
    features: ["insights", "analytics"],
  }),
  fromApp("feature-request", {
    category: "Feedback",
    logic: false,
    meta: "A free feature request form template: what people want to do, why, how important it is and how they manage today.",
    lead: "Five questions that get past “please add X” to the job behind it and how much it matters, with an optional email so you can follow up.",
    who: ["Product and support teams who want requests in one place, with the reason attached, instead of scattered across emails and chats."],
    faqs: [
      { q: "Can I find the common requests?", a: "On Pro, AI insights read every written answer and report the topics that keep coming up." },
      { q: "Can requests go to our tools?", a: "On Pro, each one can post to Slack, Discord or Teams, add a row to Google Sheets or Notion, or go to any tool through a webhook." },
    ],
    features: ["insights", "integrations"],
  }),
  fromApp("ticket-follow-up", {
    category: "Feedback",
    logic: false,
    meta: "A free support ticket follow-up template: was the problem solved, a rating, what went well and what could be better.",
    lead: "Four quick questions to send after a ticket closes, so you know whether the problem was really solved and how the help felt.",
    who: ["Support teams measuring satisfaction (CSAT) after each conversation, from a link in the closing email."],
    faqs: [
      { q: "Can I see the average rating?", a: "Yes. Analytics show the average and how it changes over 7, 30 or 90 days, on every plan." },
      { q: "Can I tie an answer to a ticket?", a: "On Pro, hidden fields take a ticket number from the link and save it with the response." },
    ],
    features: ["analytics", "insights"],
  }),
  fromApp("user-interview-screener", {
    category: "Feedback",
    logic: false,
    meta: "A free user interview screener template: role, how often they use products like yours, when they're free and consent to recording.",
    lead: "Six questions that find the right people for a research call. Add a rule, on any plan, to end the form politely for anyone who doesn't fit.",
    who: ["Product designers and researchers recruiting for interviews and usability tests."],
    faqs: [
      { q: "Can I screen people out?", a: "Yes. Logic can end the form for answers that don't fit, on every plan; on Pro, several endings send each group somewhere different." },
      { q: "Can I tie answers to a user?", a: "On Pro, hidden fields take a user id from the link and save it with the response without showing it." },
    ],
    features: ["logic", "insights"],
  }),
  fromApp("beta-tester-application", {
    category: "Feedback",
    logic: false,
    meta: "A free beta tester application template: devices, what they'd use it for and how much time they can give each week.",
    lead: "Five questions to pick testers who have the right devices and the time to use what you're building.",
    who: ["Product teams opening a beta or an early-access programme."],
    faqs: [
      { q: "Can I close it when the beta is full?", a: "Yes. A form can close after a number of responses or at a date, on every plan." },
      { q: "Can applicants join a waitlist instead?", a: "Yes. Use this alongside the waitlist template, and send people who aren't picked to it from the thank-you page." },
    ],
    features: ["logic", "analytics"],
  }),
  fromApp("lead-magnet-download", {
    category: "Marketing",
    logic: false,
    meta: "A free lead magnet form template: name, email, role and consent, in exchange for a guide, checklist or e-book.",
    lead: "Four questions, and the download link goes out in the confirmation email. Each entry keeps the campaign it came from.",
    who: ["Marketers and creators growing a list with a guide, template or e-book."],
    faqs: [
      { q: "How do people get the download?", a: "Put the link in the confirmation email, which goes to the address they typed. On Pro, you can also send them to a page of your own after they finish." },
      { q: "Can new contacts go to our CRM?", a: "On Pro, each one can go to HubSpot, Google Sheets, Notion or Airtable as it arrives." },
    ],
    features: ["integrations", "branding"],
  }),
  fromApp("giveaway-entry", {
    category: "Marketing",
    logic: false,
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
    logic: false,
    meta: "A free coaching intake form template: a new client's goals, what they've tried, what success looks like and when they're free.",
    lead: "Seven questions over two short pages, so you know what a client wants before the first session. They can save and finish later.",
    who: ["Coaches, consultants and mentors starting work with a new client."],
    faqs: [
      { q: "Can clients pay for sessions on the form?", a: "On Pro, connect your own Stripe account in the form's settings and take payment as the form is sent." },
      { q: "Can it look like my brand?", a: "Yes. Your logo and colours on every plan; your fonts, custom CSS and domain on Pro." },
    ],
    features: ["payments", "branding"],
  }),
  fromApp("session-check-in", {
    category: "Business",
    logic: false,
    meta: "A free session check-in template for coaches: how it's gone, wins, blockers and what to focus on next.",
    lead: "Five questions a client answers before each session, so you start where it matters instead of catching up.",
    who: ["Coaches, mentors and consultants who meet clients regularly."],
    faqs: [
      { q: "Can I see a client's check-ins over time?", a: "Yes. Search the inbox by their name or email to see every check-in they've sent." },
      { q: "Can I get each one by email?", a: "Yes. Notifications send each response to your inbox as it arrives, on every plan." },
    ],
    features: ["inbox", "notifications"],
  }),
  fromApp("viewing-request", {
    category: "Real estate",
    logic: false,
    meta: "A free property viewing request template: which property, buying or renting, contact details and when they're free.",
    lead: "Six questions for a viewing: the property, whether they want to buy or rent, and the times that suit them.",
    who: ["Estate and letting agents taking viewing requests from listings, a website or a QR code on a board."],
    faqs: [
      { q: "Can requests go to the right agent?", a: "Yes. Notification rules send each request to the right inbox by its answers, on every plan." },
      { q: "Can I put it on a sign or flyer?", a: "Yes. Every form has a QR code to print." },
    ],
    features: ["notifications", "share-and-embed"],
  }),
  fromApp("tenant-application", {
    category: "Real estate",
    logic: false,
    meta: "A free tenant application template: details, move-in date, work and references, ID and proof of income uploads, and a signature.",
    lead: "Three short pages: who's applying, their work and references, then their documents and a signature confirming it's true.",
    who: ["Letting agents and landlords who want complete applications, with the documents attached, before a viewing turns into an offer."],
    faqs: [
      { q: "How big can uploads be?", a: "Up to 20 MB a file on Free, 150 MB on Pro and 250 MB on Business." },
      { q: "Can I protect the form with a password?", a: "Yes. Give the form a password and only people you send it to can open it." },
    ],
    features: ["file-uploads", "security"],
  }),
  fromApp("table-reservation", {
    category: "Hospitality",
    logic: false,
    meta: "A free table reservation form template: day, time, party size, name, phone and any dietary needs or occasion.",
    lead: "Six questions for a table request, with a confirmation email to the guest and a notification to you as it arrives.",
    who: ["Restaurants, cafés and bars taking booking requests from a website or social profile."],
    faqs: [
      { q: "Does it confirm the table automatically?", a: "It sends the guest a confirmation that you've received the request; you confirm the table yourself. Formkit doesn't manage seating." },
      { q: "Can guests book in another language?", a: "On Pro, the form can be offered in several languages, translated by AI." },
    ],
    features: ["notifications", "multi-language"],
  }),
  fromApp("catering-order", {
    category: "Hospitality",
    logic: false,
    meta: "A free catering order form template: event date, number of guests, menu choices, dietary needs and delivery details.",
    lead: "Two short pages: the event and the menu, then where and when to deliver. On Pro, add prices and a total, and take a deposit through Stripe.",
    who: ["Restaurants and caterers taking orders for offices, parties and events."],
    faqs: [
      { q: "Can it add up the order?", a: "On Pro, calculations total the order from quantities and prices, and you can take payment through your own Stripe account." },
      { q: "Can I stop orders for dates we're full?", a: "Set the form to close at a date, or take it down and reopen it when you have room." },
    ],
    features: ["calculations", "payments"],
  }),
  fromApp("class-booking", {
    category: "Wellness",
    logic: false,
    meta: "A free class booking form template for gyms and studios: the class, the time slot, experience level and contact details.",
    lead: "Five questions to book a place in a class. On Pro, give each time slot limited places that close when they're taken.",
    who: ["Gyms, yoga, dance and pilates studios taking bookings for classes and workshops."],
    faqs: [
      { q: "Can a class have limited places?", a: "On Pro, each choice can have a number of places, and it closes for new people when they're gone." },
      { q: "Can people pay when they book?", a: "On Pro, connect your own Stripe account and take payment as the booking is sent." },
    ],
    features: ["payments", "logic"],
  }),
  fromApp("new-member-intake", {
    category: "Wellness",
    logic: false,
    meta: "A free new member intake template for studios: goals, experience, emergency contact and a signed waiver. Not for medical history.",
    lead: "Two short pages: goals and experience, then an emergency contact and a signature on your waiver. It doesn't ask for medical history, and Formkit isn't built for health records.",
    who: ["Gyms and wellness studios welcoming new members."],
    faqs: [
      { q: "Can I ask about medical conditions?", a: "Formkit isn't built for medical or health records and doesn't offer HIPAA compliance, so keep those questions out of the form." },
      { q: "How do members sign?", a: "A signature question lets them sign with a finger or a mouse, and the signature is kept with their response." },
    ],
    features: ["file-uploads", "security"],
  }),
];
