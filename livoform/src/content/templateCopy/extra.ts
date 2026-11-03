import { fromApp } from "../moreTemplates";
import type { FormTemplate } from "../templates";

export const EXTRA_COPY: FormTemplate[] = [
  fromApp("grant-application", {
    category: "Nonprofit",
    meta: "A free grant application template: an eligibility check first, then the organisation, the project, the amount, a budget upload and a signed declaration.",
    lead: "The first page asks the type of organisation, where the work happens and last year's income. Individuals, businesses, groups outside your area or over the income limit finish there with a kind ending, before they write a word. Everyone else gets a fit score for your panel, from their track record, your priorities and other funding.",
    who: [
      "Foundations, community trusts and small funders running an open grants round.",
      "Change the income limit, the area and the priorities to your own, and the eligibility rule and the score follow the options you keep.",
    ],
    faqs: [
      { q: "Does the eligibility check work on Free?", a: "The questions do. Sending applicants to their own ending, and the fit score, are on {plan:logic.calc}. Without them the form still collects every application in full." },
      { q: "Can reviewers see the score?", a: "Yes. The fit score sits on each response, so the panel can sort and compare applications before they read them." },
      { q: "Can applicants save and come back?", a: "Yes. Applicants can save a long application and finish it later from a link to their answers." },
    ],
    features: ["logic", "calculations", "file-uploads"],
  }),
  fromApp("membership-signup", {
    category: "Nonprofit",
    meta: "A free membership form template for joining or renewing: details, a tier, an optional gift and the payment worked out from both.",
    lead: "One form for new members and renewals: renewing members are asked for their number, joint members for the second name. The total adds the tier and any gift, and the payment is taken for that amount.",
    who: ["Charities, clubs, societies and friends' groups with yearly or life membership. Rename the tiers and prices to match yours, and the total follows."],
    faqs: [
      { q: "How does the payment work?", a: "On {plan:payments}, connect your own Stripe account in the form's settings. The payment goes straight to you, Stripe's own fees apply and Livoform takes no cut." },
      { q: "Can I change the prices?", a: "Yes. Each tier's price is its score, which the total reads, so edit the option and its score together." },
    ],
    features: ["payments", "calculations", "logic"],
  }),
  fromApp("guest-pre-arrival", {
    category: "Hospitality",
    meta: "A free pre-arrival form template for hotels and guest houses: arrival time, early check-in, late arrivals, the reason for the stay and extras to have ready.",
    lead: "Guests tell you when they'll arrive and what to have ready. Early arrivals are offered early check-in, late ones the key safe, and the occasion and breakfast questions only appear when they apply. A warm reply confirming it all is written and ready; it switches on with {plan:ai.reply}.",
    who: ["Hotels, guest houses, B&Bs and holiday lets, sent a few days before arrival with the booking confirmation."],
    faqs: [
      { q: "Does it send the key safe code?", a: "No. The form only asks whether the guest wants it; you send the code yourself on the day. The AI reply is told never to include one." },
      { q: "What does the AI reply know about us?", a: "What you give it. Add check-in times, parking and directions to its notes, and it uses them in each reply. It's on {plan:ai.reply}." },
    ],
    features: ["logic", "ai-replies", "notifications"],
  }),
  fromApp("private-dining-enquiry", {
    category: "Hospitality",
    meta: "A free private dining enquiry template: date, guests, menu, drinks and dietary needs, with an estimate worked out and a deposit to hold the date.",
    lead: "The guest count times the menu and drinks price per head gives an estimate, and 20% of it is taken as a deposit. Parties of 40 or more are offered the whole restaurant, and allergies get their own question when someone has one.",
    who: ["Restaurants, pubs and venues with a private room, taking enquiries for birthdays, work dinners and celebrations."],
    faqs: [
      { q: "Where does the deposit go?", a: "To your own Stripe account, connected on {plan:payments}. Stripe's own fees apply and Livoform takes nothing from it." },
      { q: "Can I change the menus and prices?", a: "Yes. Each menu's price per head is its score; change the option and the score together and the estimate and deposit follow." },
    ],
    features: ["calculations", "payments", "logic"],
  }),
  fromApp("maintenance-request", {
    category: "Real estate",
    meta: "A free tenant maintenance request template: the problem, how urgent it is, a photo and access details, with emergencies told to call.",
    lead: "Tenants say what needs fixing, how urgent it is and when you can get in. A photo is required for damp and mould, and anyone marking an emergency is told to call as well. On {plan:logic.ai}, the AI reads the description and sends emergencies the tenant didn't mark to the same ending.",
    who: ["Landlords, letting agents and property managers who want repair reports with the photo and the access details in one place."],
    faqs: [
      { q: "What does the AI look for?", a: "Whether the description sounds like an emergency: flooding, a gas smell, sparking, no heating in the cold or a door that won't lock. Until it answers, nothing changes. AI logic is on {plan:logic.ai}." },
      { q: "Can I see which requests are urgent?", a: "On {plan:ai.insights}, AI insights read each request for urgency, sentiment and topic, so the urgent ones stand out in your inbox." },
    ],
    features: ["logic", "file-uploads", "insights"],
  }),
  fromApp("demo-request", {
    category: "Sales",
    meta: "A free demo request form template: role, company size, timing and goals, scored into a lead score that sends each person to the right ending.",
    lead: "Role, team size and timing add up to a lead score. Scores of 7 or more are told to expect times for a call this week, scores of 2 or less are offered a recorded demo, and the rest get the usual follow-up. A reply that speaks to what they want to see is written and ready; it switches on with {plan:ai.reply}.",
    who: ["Software companies and sales teams who want to know which demo requests to call first."],
    faqs: [
      { q: "Can I change how leads are scored?", a: "Yes. Each option's points are its score, and the lead score adds them up. Change the points or the thresholds in the endings' rules." },
      { q: "Do the endings work on Free?", a: "The form works on Free and every request arrives. The lead score and the different endings are on {plan:logic.calc}." },
    ],
    features: ["calculations", "logic", "ai-replies"],
  }),
  fromApp("safety-training-check", {
    category: "Education",
    meta: "A free safety training check template: seven marked questions, a 20 minute timer, a pass mark of 80% and a signature to confirm the training.",
    lead: "A timed check after a safety session: fire, lifting, electrics and reporting. It's marked as people go, with a pass mark of 80% and the right answers shown at the end. Anyone who hasn't had the training yet is sent to an ending that says to come back afterwards.",
    who: ["Employers, trainers and HR teams who need a record that staff took in their safety training, with a signature for the file."],
    faqs: [
      { q: "Can I write my own questions?", a: "Yes. Replace them with your own site's procedures and set the right answer on each. Quiz marking, the timer and the pass mark are on {plan:quiz}." },
      { q: "Can people see their result?", a: "Yes, straight away, with the right answers shown. You can hold results back to release later instead." },
    ],
    features: ["quizzes", "logic"],
  }),
  fromApp("wedding-guest-form", {
    category: "Personal",
    meta: "A free wedding RSVP template: who's coming, a guest, which parts of the day, meal choices, dietary needs and a song request.",
    lead: "Guests who can't come skip straight to a note for the couple. Everyone else is asked about a guest, which parts of the day they'll join and, if they're coming to the meal, what they'd like to eat.",
    who: ["Couples planning a wedding, sending one link with the invitation or on the wedding website."],
    faqs: [
      { q: "Can we change the menu?", a: "Yes. Rename the meal options to your own menu; the question still only shows to guests coming to the meal." },
      { q: "Can we put it on our wedding website?", a: "Yes. Share the link or embed the form on any page, and choose its colours and fonts to match." },
    ],
    features: ["logic", "share-and-embed", "branding"],
  }),
];
