import { fromApp } from "../moreTemplates";
import type { FormTemplate } from "../templates";

export const TECH_COPY: FormTemplate[] = [
  fromApp("return-request", {
    category: "Tech and e-commerce",
    meta: "A free return and refund request form template: order number, item, reason, a photo of any damage and the refund, replacement or credit they want.",
    lead: "The order, the item, the reason and what the customer would like. A photo is asked for, and required, only for damage and faults; the packaging question appears only for change-of-mind returns; and on {plan:logic.advanced}, replacements and size exchanges drop out of the choices when they do not fit the reason. A first reply, written from your own returns policy, is written and ready; it switches on with {plan:ai.reply}.",
    who: [
      "Online shops and product brands that handle returns by email today and want every request to arrive with the order number and a photo.",
      "Put the link in your order confirmation and on your returns page.",
    ],
    faqs: [
      { q: "What does the AI reply say?", a: "On {plan:ai.reply}, it reads the reason and the date it arrived against the returns policy you paste in, and tells the customer what happens next. Anything it is unsure of waits for a person to check before it is sent." },
      { q: "Can I see why people return things?", a: "Analytics count every reason across responses, and on {plan:ai.insights}, AI insights pick out the products and problems that come up most." },
      { q: "Can it link to my shop?", a: "Not to an order system directly. On {plan:connect.webhooks}, a signed webhook can pass each request to your shop or help desk as it arrives." },
    ],
    features: ["logic", "ai-replies", "insights"],
  }),
  fromApp("wholesale-order", {
    category: "Tech and e-commerce",
    meta: "A free wholesale order form template: cases per product, volume discounts, delivery and the total, paid through your own Stripe on {plan:payments}.",
    lead: "Trade customers order by the case. On {plan:payments}, calculations add up the cases, take 5% off at 10 cases and 10% at 25, add delivery, and the payment charges that total through your own Stripe. Returning customers skip the questions about their shop, collection hides the address, and orders under three cases end at a note about the minimum.",
    who: [
      "Brands, makers and roasters selling to shops and cafés who take trade orders by email and invoice by hand.",
      "Rename the three products, change the prices in the formula, and send the link to your stockists.",
    ],
    faqs: [
      { q: "Does Livoform take a cut of payments?", a: "No. Payments go to your own Stripe account, with no cut taken by Livoform. Until you connect Stripe, orders arrive without a payment and you can invoice as before." },
      { q: "Can I change the discount tiers?", a: "Yes. The tiers are one line in the calculation, and the price per case is another. Change the numbers and the total follows." },
      { q: "Can trade customers pay by invoice instead?", a: "Yes. Turn the payment step off and the form still works out the total for your invoice." },
    ],
    features: ["calculations", "payments", "logic"],
  }),
  fromApp("cancellation-survey", {
    category: "Tech and e-commerce",
    meta: "A free cancellation survey template: why a customer is leaving, what would have kept them, and an offer of help before they go.",
    lead: "One main reason, then a follow-up that fits it: what would have kept them on price, which feature was missing, where they are going, or what went wrong. Anyone who asks for help must leave an email. On {plan:logic.advanced}, people who would rather pause see how to pause, and those who ask for help{core:, and on {plan:logic.ai} those|, or} whose problem the AI reads as fixable, finish on an offer to put it right.",
    who: [
      "Subscription and SaaS businesses that want to know why customers leave, in their words, and save the ones who can be saved.",
      "Show it from your cancel flow, or send it in the cancellation email.",
    ],
    faqs: [
      { q: "Does this cancel the account?", a: "No. It is a survey; cancelling stays in your own product. The ending can point people to your pause or billing settings." },
      { q: "Can I see why people cancel over time?", a: "Analytics count every reason. On {plan:ai.insights}, AI insights read the free-text answers for sentiment and themes, and AI replies can send each person a short note from you." },
    ],
    features: ["logic", "insights", "ai-replies"],
  }),
  fromApp("product-market-fit-survey", {
    category: "Tech and e-commerce",
    meta: "A free product-market fit survey template: how disappointed people would be without your product, the main benefit, who it suits and what to improve.",
    lead: "The disappointment question that product-market fit is usually measured by, with the reasons behind it. People who have stopped are asked why instead of the benefit, and an email is asked for only from those happy to talk. On {plan:logic.ai}, fans who name a clear benefit are asked whether you may quote them.",
    who: [
      "Startup founders and product teams checking whether the product has found its market, or which group of users it has found it with.",
      "Send it to people who have used the product at least twice in the last couple of weeks.",
    ],
    faqs: [
      { q: "How do I read the result?", a: "Analytics show what share answered \"Very disappointed\". A common rule of thumb is that 40% or more suggests you have found a fit; filter by role and frequency to see who drives it." },
      { q: "Can AI sum up the answers?", a: "On {plan:ai.insights}, AI insights read every benefit and improvement for themes and sentiment, and write a report across responses." },
    ],
    features: ["logic", "insights", "analytics"],
  }),
  fromApp("security-vulnerability-report", {
    category: "Tech and e-commerce",
    meta: "A free security vulnerability report template: the issue, steps to reproduce, impact, proof of concept and the disclosure timeline.",
    lead: "A responsible disclosure form: what the issue is, how to reproduce it, what an attacker could do and whether it has been shared. The impact is required for critical and high issues. On {plan:logic.advanced}, critical reports{core:, and on {plan:logic.ai} ones|, or ones} the AI reads as exposing other people's data, end on an urgent acknowledgement{core:. On {plan:ai.reply},|, and} an acknowledgement from your disclosure policy is written and ready, checked by a person before every send.",
    who: [
      "Software companies that want a proper place for security reports instead of a shared inbox, linked from security.txt or the footer.",
    ],
    faqs: [
      { q: "Who can see the reports?", a: "Only the people you give access to the form. Keep it to the security team, and turn on two-factor sign-in for them." },
      { q: "Can it be password-protected?", a: "Yes, but most disclosure forms are left open so anyone can report. Proof-of-concept files are kept with the response, not shared." },
      { q: "Will the AI reply say anything about the fix?", a: "It is told not to. It thanks the reporter and explains your policy, and on this template every reply waits for a person to approve it." },
    ],
    features: ["logic", "ai-replies", "security"],
  }),
  fromApp("saas-onboarding-survey", {
    category: "Tech and e-commerce",
    meta: "A free SaaS customer onboarding survey template: team size, goals, the tools they use today and how they want to get started.",
    lead: "Asked the day someone signs up: who they are, what they want to use the product for, what they use today and how they would like to start. The migration question appears only for people coming from a spreadsheet or another product. On {plan:logic.calc}, a calculation scores team size and migration so larger accounts end on guided onboarding, call-seekers end on your booking link{core:, and on {plan:ai.reply}|, and} a welcome email with the right help articles is written and ready.",
    who: [
      "SaaS teams that want to know a new customer's goals before the first email, and give bigger accounts a person rather than a drip campaign.",
    ],
    faqs: [
      { q: "Can I send it to my CRM?", a: "On {plan:connect.apps}, straight into HubSpot, or anywhere else through a signed webhook, as each response arrives." },
      { q: "Can I change who gets guided onboarding?", a: "Yes. Team size and data migration each carry points, and the rule sends anyone at 4 points or more to guided onboarding. Change the points or the threshold." },
    ],
    features: ["calculations", "ai-replies", "integrations"],
  }),
  fromApp("product-review", {
    category: "Tech and e-commerce",
    meta: "A free product review form template: a star rating, what they liked or what went wrong, a photo and permission to show it on your site.",
    lead: "A star rating, then what they liked or what went wrong, depending on the score. A display name is asked for only from people happy to be shown, and low ratings get an offer to be contacted, with an email required if they say yes. On {plan:logic.ai}, a review the AI reads as a fault, damage or a missing item also needs an email, and a reply to each review is written and ready, checked by a person when the AI is unsure.",
    who: [
      "Shops and product brands collecting reviews after delivery, who want to hear about problems before they turn into public ones.",
      "Send the link a week after the order arrives.",
    ],
    faqs: [
      { q: "Can I put reviews on my website?", a: "Only those where the customer said yes. Export them, or send them to your site through a signed webhook on {plan:connect.webhooks}." },
      { q: "Can AI tell me what people complain about?", a: "On {plan:ai.insights}, AI insights read every review for sentiment, topics and urgency, and group the problems that come up." },
    ],
    features: ["logic", "insights", "ai-replies"],
  }),
  fromApp("warranty-claim", {
    category: "Tech and e-commerce",
    meta: "A free warranty claim form template: product, serial number, purchase date, proof of purchase, the fault and a repair or replacement.",
    lead: "The product, when and where it was bought, and what has gone wrong. Proof of purchase is hidden for your own online orders and required from other retailers. On {plan:logic.advanced}, accidental damage ends on a note about a paid repair, and{core: on {plan:logic.ai}|} any description the AI reads as smoke, sparks or overheating ends on advice to stop using it. A first reply from your warranty terms is written and ready, and a person checks it before it goes.",
    who: [
      "Electronics, appliance and product brands handling warranty claims by email, who want the serial number and receipt the first time.",
    ],
    faqs: [
      { q: "Is it safe to ask for receipts?", a: "Files are kept with each response and only your team can see them. The form never asks for card or bank details, and it can be password-protected." },
      { q: "Can the AI decide a claim?", a: "No. On {plan:ai.reply} it writes a first reply from your warranty terms, and on this template a person approves every one before it is sent." },
    ],
    features: ["logic", "ai-replies", "file-uploads"],
  }),
  fromApp("api-access-request", {
    category: "Tech and e-commerce",
    meta: "A free API access request form template: who is asking, what they are building, expected volume and how they will protect personal data.",
    lead: "Who wants access, which kind, what they are building and how much they will use it. The volume question is hidden for sandbox requests, and anyone storing personal data must say how they protect it. On {plan:logic.advanced}, requests without the terms agreed end on a link to them, and heavy use{core:, and on {plan:logic.ai} a use case|, or a use case} the AI reads as resale or scraping, ends on a request for a call.",
    who: [
      "Platforms and developer teams that review API access by hand and want the use case and data handling written down first.",
    ],
    faqs: [
      { q: "Does the form issue keys?", a: "No, and the AI reply is told never to include them. Approve the request, then issue keys from your own dashboard." },
      { q: "Can requests go to the platform team in Slack?", a: "On {plan:connect.slack}, yes, and to any other tool through a signed webhook." },
    ],
    features: ["logic", "ai-replies", "integrations"],
  }),
  fromApp("outage-report", {
    category: "Tech and e-commerce",
    meta: "A free outage and app crash report template: what is happening, how many users it affects, the impact, and a number to call.",
    lead: "For when the service is down, crashing or slow: what is happening, how many people it affects and how badly. A phone number becomes required when work has stopped or everyone is affected, and on {plan:logic.ai} also when the AI reads the description as affecting every customer. A full stop for a whole organisation ends as urgent, problems already on your status page end there, and a first response is written and ready.",
    who: [
      "Support and operations teams who want incident reports with the impact and a callback number, separate from everyday bug reports.",
      "Link it from your status page and your app's help menu.",
    ],
    faqs: [
      { q: "How is this different from a bug report?", a: "A bug report is about something broken that can wait for a fix. This is about the service failing now, so it asks how many people are affected and how badly, and asks for a number when it matters." },
      { q: "Can urgent reports reach the on-call engineer?", a: "Notification routing sends each report to a person by what was picked, and on {plan:connect.slack}, to Slack too. AI insights flag urgency across reports." },
    ],
    features: ["logic", "insights", "notifications"],
  }),
];
