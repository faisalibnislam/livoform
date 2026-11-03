import { fromApp } from "../moreTemplates";
import type { FormTemplate } from "../templates";

const PASSWORD_FAQ = {
  q: "Can I keep the form private?",
  a: "Yes. Any form can have a password, so only the people you send it to can open it. Answers travel over HTTPS, and you can delete responses whenever you need to.",
};

export const LEGAL_COPY: FormTemplate[] = [
  fromApp("law-firm-client-intake", {
    category: "Legal and finance",
    meta: "A free law firm client intake template: the client, the matter, any deadline and the other party's name for your conflict check.",
    lead: "Who the client is, what the matter is about and who is on the other side, so you can run a conflict check before the first call. The business's name only appears for a business, and the date only when there is a deadline. On {plan:ai.reply}, an AI reply is written and ready for you to check before it goes.",
    who: [
      "Law firms and solicitors taking on new clients. The other party's name has a page of its own, so the conflict check never waits on a phone call.",
      "The form gathers facts for your team; it gives no advice and makes no promises about the matter.",
    ],
    faqs: [
      PASSWORD_FAQ,
      { q: "Does the AI reply give legal advice?", a: "No. It is written to acknowledge the enquiry and explain the conflict check, and it is set to wait for a person to approve every reply. It is written and ready; it switches on with {plan:ai.reply}." },
      { q: "Should clients send ID here?", a: "The upload asks them not to yet. Collect identity documents through your usual checks once you have agreed to act." },
    ],
    features: ["logic", "ai-replies", "insights"],
  }),
  fromApp("insurance-claim", {
    category: "Legal and finance",
    meta: "A free insurance claim form template: the policy, what happened, an estimated loss, photos and a signed declaration, by kind of claim.",
    lead: "The claimant picks car, home or something else, and the form jumps to that section only: car claims ask about the other driver, home claims ask what was damaged and why, and a crime reference only appears after a theft. Everyone ends on what happened, photos and a signature.",
    who: [
      "Insurers, brokers and claims handlers who want the first notice of a claim in one tidy record. On {plan:ai.insights}, AI insights read each claim for urgency and tone, so the hard ones are seen first.",
    ],
    faqs: [
      PASSWORD_FAQ,
      { q: "Does the reply tell people whether they're covered?", a: "No. The AI reply, on {plan:ai.reply}, only confirms the claim and the next steps, and every reply waits for a handler to approve it." },
      { q: "How big can photos be?", a: "Up to 20 MB on Free, 150 MB on {plan:core} and 250 MB on Business." },
    ],
    features: ["logic", "insights", "file-uploads"],
  }),
  fromApp("tax-return-checklist", {
    category: "Legal and finance",
    meta: "A free tax return checklist template for accountants: income sources, deductions, changes this year and document uploads, in one form.",
    lead: "Clients tick where their income came from and what applies to them, then upload their documents. The partner's name only shows on a joint return, business figures only for the self-employed. On {plan:ai.reply}, an AI reply lists the documents you will probably still need, for you to check first.",
    who: [
      "Accountants and tax preparers chasing the same documents every season. Send it to every client in one go and see who has replied in the inbox.",
      "It never asks for a tax ID or account numbers; you collect those your own way.",
    ],
    faqs: [
      PASSWORD_FAQ,
      { q: "Will the AI work out anyone's tax?", a: "No. It is told not to estimate tax or refunds and not to give advice. It only lists what seems missing, and every reply waits for you to approve it." },
      { q: "Can clients finish later?", a: "Yes. They can save and finish later with a link to their answers, so the last document can follow." },
    ],
    features: ["logic", "ai-replies", "file-uploads"],
  }),
  fromApp("mortgage-enquiry", {
    category: "Legal and finance",
    meta: "A free mortgage enquiry template for brokers: what the buyer wants, price, deposit, income and timing, with a rough loan-to-value.",
    lead: "Price, deposit and income, with calculations that work out the rough loan-to-value and income multiple for the broker, kept with each enquiry. Second applicant questions only appear when two are applying, and the deal end date only for a remortgage.",
    who: [
      "Mortgage brokers and advisers who want the basic numbers before the first call. The figures are what the person typed, worked out roughly; the form recommends nothing.",
    ],
    faqs: [
      PASSWORD_FAQ,
      { q: "How accurate is the loan-to-value?", a: "It is the price less the deposit, divided by the price, from the figures the person typed. Treat it as a rough guide for the first conversation. Calculations are on {plan:logic.calc}." },
      { q: "Does the AI reply recommend products?", a: "No. On {plan:ai.reply}, it thanks them, says a broker will call and lists papers worth having ready, and every reply waits for a person to approve it." },
    ],
    features: ["calculations", "logic", "ai-replies"],
  }),
  fromApp("bookkeeping-client-onboarding", {
    category: "Legal and finance",
    meta: "A free bookkeeping client onboarding template: the business, its year end, current software, payroll and the help it needs.",
    lead: "The business, how its books are kept now and what it needs from you. The staff count only appears for businesses with payroll, and on {plan:logic.advanced} the payroll option disappears for those without staff. The question about a previous accountant only shows when someone is switching.",
    who: [
      "Bookkeepers and accountants taking on new clients. It asks for last year's accounts as an upload and tells clients plainly never to send passwords or bank logins.",
    ],
    faqs: [
      PASSWORD_FAQ,
      { q: "Can I send the answers to my practice software?", a: "On {plan:connect.webhooks}, a signed webhook can pass each new client on as it arrives." },
      { q: "What does the AI reply say?", a: "It welcomes the client, confirms what they asked for and explains the next steps, with no advice. It is written and ready; it switches on with {plan:ai.reply}, and every reply waits for you to approve it." },
    ],
    features: ["logic", "ai-replies", "integrations"],
  }),
  fromApp("estate-planning-questionnaire", {
    category: "Legal and finance",
    meta: "A free will and estate planning questionnaire template: family, what someone owns and their wishes, before the first meeting.",
    lead: "Family, a tick list of what someone owns (no values or account details) and any wishes they already have. People without children skip the rest of the family questions, the guardian question only appears for children under 18, and on {plan:payments} a fixed fee for the first meeting goes through your own Stripe account.",
    who: [
      "Wills and estate planning lawyers who want the first meeting spent on decisions, not on filling in forms. The questionnaire collects facts; the advice stays with you.",
    ],
    faqs: [
      PASSWORD_FAQ,
      { q: "How does the meeting fee work?", a: "On {plan:payments}, connect your own Stripe account and the form takes the fixed fee as it is sent. The money goes to you, with no cut taken by Livoform. Change the amount, or remove it, in the form's settings." },
      { q: "Can couples fill it in together?", a: "Each person fills in their own. A question asks whether a partner would like a will too, so you can book them in together." },
    ],
    features: ["logic", "payments", "ai-replies"],
  }),
  fromApp("business-loan-enquiry", {
    category: "Legal and finance",
    meta: "A free business finance enquiry template: how much, what for, over how long, trading history and accounts as an upload.",
    lead: "How much a business would like to borrow, what for and over how long. Turnover and accounts are only asked of businesses already trading, and a business plan only of those that haven't started. A calculation sets the amount against turnover, as a rough guide for your team.",
    who: [
      "Lenders, finance brokers and business advisers. On {plan:ai.insights}, AI insights read each enquiry for urgency and topic, and an AI reply is written and ready for you to approve before it goes.",
    ],
    faqs: [
      PASSWORD_FAQ,
      { q: "Does the form decide who qualifies?", a: "No. It gathers the facts and works out one rough figure for your team. The decision, and any advice, is yours." },
      { q: "Can enquiries go to the right adviser?", a: "Yes. Notification routing sends each response to a person by the sector or purpose picked." },
    ],
    features: ["logic", "calculations", "insights"],
  }),
  fromApp("insurance-quote-request", {
    category: "Legal and finance",
    meta: "A free insurance quote request template: home, car or business cover, with only the questions for the one picked, then a start date.",
    lead: "Someone picks home, car or business, and the form jumps to that page only, then on to the start date. Nobody asking about car cover sees questions about their contents. On {plan:ai.insights}, AI insights sort requests by topic and urgency.",
    who: [
      "Insurance brokers and agents quoting more than one kind of cover from one link. Add your own questions to each page for the insurers you use.",
    ],
    faqs: [
      PASSWORD_FAQ,
      { q: "Can I add other kinds of cover?", a: "Yes. Add an option, a page for it and one jump rule, on any plan." },
      { q: "Does the AI reply quote a price?", a: "No. On {plan:ai.reply}, it confirms the request and when to expect a quote, and every reply waits for a person to approve it." },
    ],
    features: ["logic", "insights", "ai-replies"],
  }),
  fromApp("legal-consultation-request", {
    category: "Legal and finance",
    meta: "A free legal consultation request template: the area of law, a short summary, the other party's name and the times that suit.",
    lead: "The area of law, a few lines on the matter, the other party's name for a conflict check and when they'd like to talk. The date only appears when there is a deadline, and the language question only when someone needs an interpreter.",
    who: [
      "Law firms, legal clinics and advice centres offering a free first conversation. On {plan:ai.insights}, AI insights flag the urgent ones and an AI reply is written and ready, waiting for your approval each time.",
    ],
    faqs: [
      PASSWORD_FAQ,
      { q: "Does the AI reply give advice?", a: "No. It confirms the request and how you will arrange the call, and every reply waits for a person to approve it." },
      { q: "Can I stop taking requests when the diary is full?", a: "Yes. Closing rules stop answers at a date or after a number of responses." },
    ],
    features: ["logic", "insights", "ai-replies"],
  }),
];
