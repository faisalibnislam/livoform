import { fromApp } from "../moreTemplates";
import type { FormTemplate } from "../templates";

export const TRADES_COPY: FormTemplate[] = [
  fromApp("renovation-quote", {
    category: "Home services",
    meta: "A free renovation quote template: the type of work, floor area, photos, plans, timing and budget, with a rough estimate from the size.",
    lead: "The type of work, the size of the space, photos, plans and budget, before you visit. Anyone more than 25 miles away is thanked and finished early, the plans upload only appears when there are plans, and on {plan:logic.calc} a calculation multiplies the floor area by your rate for that kind of work.",
    who: [
      "Builders, renovation firms and kitchen and bathroom fitters who spend too many evenings on site visits for jobs that were never going to fit.",
      "Set your own rates per square foot and your own travel distance, and the first conversation starts with a number in the right range.",
    ],
    faqs: [
      { q: "Is the estimate a quote?", a: "No, and the reply says so. It is the floor area times your rate for that kind of work, a starting point before you have seen the job. You change the rates in the calculation and the price guide." },
      { q: "Can it reply with a rough price?", a: "On {plan:ai.reply}, an AI reply reads the answers and your price guide and writes a first estimate with an offer to visit. It is written and ready; it switches on with {plan:ai.reply}, and every reply waits for you to check it before it goes." },
      { q: "How large can the photos and plans be?", a: "Files up to 20 MB each on Free, 150 MB on {plan:core} and 250 MB on Business." },
    ],
    features: ["logic", "calculations", "ai-replies"],
  }),
  fromApp("house-cleaning-quote", {
    category: "Home services",
    meta: "A free house cleaning quote template: type of clean, bedrooms, bathrooms, extras and access, with the hours and a price worked out.",
    lead: "The type of clean, the size of the home, extras and how you get in. How often is asked only for regular cleans, the floor and lift only for flats, and on {plan:logic.calc} a calculation works out the hours from the rooms and turns them into an estimated price.",
    who: ["Cleaners and cleaning companies quoting for regular, deep and end-of-tenancy cleans who want the same questions answered every time, before the first visit."],
    faqs: [
      { q: "How is the price worked out?", a: "On {plan:logic.calc}, one calculation turns bedrooms and bathrooms into hours, weighted by the type of clean, and a second adds your hourly rate and the extras. Change the numbers to your own rates." },
      { q: "Can it send the estimate by itself?", a: "On {plan:ai.reply}, an AI reply writes each person their estimate from your price list, called an estimate, on the screen and by email. It is written and ready; it switches on with {plan:ai.reply}, and anything it is unsure of waits for you." },
    ],
    features: ["logic", "calculations", "ai-replies"],
  }),
  fromApp("plumbing-call-out", {
    category: "Home services",
    meta: "A free plumbing call-out form template: the problem, how urgent, photos and the address, with the call-out fee taken at booking.",
    lead: "What's wrong, how urgent it is, photos and the address. The stopcock question appears for leaks and bursts, a phone number becomes required when water is leaking now, and on {plan:logic.ai} an AI check makes it required whenever the description sounds like an emergency. The call-out fee is taken as they book.",
    who: [
      "Plumbers and small plumbing firms who want call-outs booked with the details and the fee in hand, and emergencies plain to see in the inbox.",
    ],
    faqs: [
      { q: "Where does the call-out fee go?", a: "On {plan:payments}, straight to your own Stripe account, with no cut taken by Livoform. Until you connect Stripe the form takes bookings without payment." },
      { q: "How does it spot an emergency?", a: "On {plan:logic.ai}, an AI condition reads the description and asks whether it sounds like an emergency, such as a burst pipe. If it does, the phone number is required. A plain rule does the same on any plan when someone picks “Water is leaking now”." },
      { q: "What does the reply say?", a: "On {plan:ai.reply}, an AI reply tells people with water escaping how to turn the stopcock off, and gives everyone else a likely cost from your prices, called an estimate. It is written and ready; it switches on with {plan:ai.reply}." },
    ],
    features: ["payments", "logic", "ai-replies"],
  }),
  fromApp("garden-landscaping-quote", {
    category: "Home services",
    meta: "A free garden and landscaping quote template: the work, garden size and state, access and photos, with a price per visit for regular work.",
    lead: "What needs doing, the size and state of the garden, access and photos. Anyone more than 25 miles away finishes early, how often is asked only for regular work, photos are required for paving, design and clearance, and on {plan:logic.calc} a calculation gives an estimated price per visit.",
    who: ["Gardeners, landscapers and grounds maintenance businesses quoting for regular visits and one-off projects alike."],
    faqs: [
      { q: "Can people send photos of the garden?", a: "Yes. Photos upload with the response, and for bigger projects the form asks for them before it can be sent." },
      { q: "Will it quote for me?", a: "On {plan:ai.reply}, an AI reply reads the answers and your price list and writes a first estimate, per visit for maintenance and as a range for projects. It is written and ready; it switches on with {plan:ai.reply}, and replies it is unsure of wait for you." },
    ],
    features: ["logic", "calculations", "ai-replies"],
  }),
  fromApp("removals-quote", {
    category: "Home services",
    meta: "A free removals quote template: both addresses, bedrooms, lifts, garden and extras, with an estimate and a deposit to hold the moving date.",
    lead: "Both addresses, the size of the move, stairs and lifts, and extras. Lift questions appear only for flats, people with no garden or shed skip the outside page, and on {plan:payments} the bedrooms and outside items become van loads, an estimate and a 10% deposit taken at the end.",
    who: [
      "Removal firms and man-and-van services that want enough to size the van and crew before they ring back.",
      "The deposit holds the date, so the people who book are the people who are moving.",
    ],
    faqs: [
      { q: "Where does the deposit go?", a: "On {plan:payments}, to your own Stripe account, with no cut taken by Livoform. It is worked out from the estimate, with a minimum you set." },
      { q: "Can I change the van sizes and prices?", a: "Yes. The points on each answer, the price per van load and the deposit are plain formulas you can edit, and the AI reply follows the guide you write." },
    ],
    features: ["logic", "calculations", "payments"],
  }),
  fromApp("electrician-job-request", {
    category: "Home services",
    meta: "A free electrician job request template: the job, the property, photos of the fuse box and how soon, with a safety check for urgent jobs.",
    lead: "The kind of job, a description, the property's age and photos of the fuse box. The number of sockets or lights is asked only for that job, a phone number is required if anything is sparking or burning, and on {plan:logic.ai} an AI check does the same when the description sounds dangerous.",
    who: ["Electricians who want to know the job, the age of the property and the state of the fuse box before they visit, and to hear about anything dangerous first."],
    faqs: [
      { q: "Can it give a rough price?", a: "On {plan:logic.calc}, a calculation prices new sockets and lights at your rate per point{core:, and on {plan:ai.reply}|, and} an AI reply writes a first estimate for any job from your price list, starting with safety advice when it matters. The reply is written and ready; it switches on with {plan:ai.reply}." },
      { q: "Can I see which jobs are urgent?", a: "On {plan:ai.insights}, AI insights read each response for urgency and topic, so a burning smell stands out in the inbox." },
    ],
    features: ["logic", "ai-replies", "insights"],
  }),
  fromApp("painting-decorating-quote", {
    category: "Home services",
    meta: "A free painting and decorating quote template: inside, outside or both, rooms, surfaces, wall condition, colours and photos.",
    lead: "Inside, outside or both, then only the pages that apply: inside-only jobs skip the outside page and outside-only jobs skip the inside one. The colours question appears when they have some in mind, and on {plan:logic.calc} a calculation estimates the inside work from the rooms, surfaces and the state of the walls.",
    who: ["Painters and decorators who want rooms and surfaces counted before they come to measure up."],
    faqs: [
      { q: "How is the estimate worked out?", a: "On {plan:logic.calc}, rooms times your rate per room, weighted by what needs doing and the state of the walls. Outside work is left to a visit, as height and access change the price." },
      { q: "Can it reply with the estimate?", a: "On {plan:ai.reply}, an AI reply writes each person a rough price from your price list, clearly labelled as an estimate. It is written and ready; it switches on with {plan:ai.reply}." },
    ],
    features: ["logic", "calculations", "ai-replies"],
  }),
  fromApp("handyman-job-request", {
    category: "Home services",
    meta: "A free handyman job request template: a list of small jobs, photos, materials, days and parking, with the hours worked out from the jobs.",
    lead: "A list of small jobs, photos, who brings the materials, the days that suit and parking. Anyone more than 25 miles away finishes early, the parking question follows up only when there is none outside, and on {plan:logic.calc} each job picked adds its usual time to an estimate of the visit.",
    who: ["Handymen and odd-job services who would rather do five small jobs in one visit than five visits, and want the list before they set off."],
    faqs: [
      { q: "Where do the job times come from?", a: "Each job in the list carries a usual number of hours, which you can change. On {plan:logic.calc}, a calculation adds them up and multiplies by your hourly rate." },
      { q: "Can it answer straight away?", a: "On {plan:ai.reply}, an AI reply writes a rough price and offers two of the days they picked, from your own price list. It is written and ready; it switches on with {plan:ai.reply}." },
    ],
    features: ["logic", "calculations", "ai-replies"],
  }),
  fromApp("roof-gutter-inspection", {
    category: "Home services",
    meta: "A free roof and gutter inspection booking template: what to look at, any leak, the roof type, photos from the ground and the inspection fee.",
    lead: "What to look at, the roof type, when it was last checked and photos taken from the ground. The leak questions appear only for leaks, a phone number is required when water is coming in, and on {plan:logic.ai} an AI check does the same when the notes describe storm damage. The inspection fee is taken at booking.",
    who: ["Roofers and gutter cleaners who book paid inspections and want the urgent leaks to stand out from the routine checks."],
    faqs: [
      { q: "Where does the inspection fee go?", a: "On {plan:payments}, to your own Stripe account, with no cut taken by Livoform. Change the amount, or remove the payment, in the form's settings." },
      { q: "Will it tell people to climb up?", a: "No. The photo question asks for pictures from the ground, and the AI reply, on {plan:ai.reply}, is told never to suggest a ladder. It is written and ready; it switches on with {plan:ai.reply}." },
    ],
    features: ["payments", "logic", "ai-replies"],
  }),
  fromApp("heating-cooling-service", {
    category: "Home services",
    meta: "A free heating and air conditioning service booking template: service, repair or new system, the unit, a photo of its label and a date.",
    lead: "A yearly service, a repair or a new system, the kind and age of the unit, and a photo of its label. The fault question appears only for repairs, the number of units only for services, and on {plan:logic.ai} an AI check requires a phone number when the fault sounds urgent. The fee follows the job: per unit for a service, a call-out for a repair, nothing for a survey.",
    who: ["Heating, ventilation and air conditioning engineers who book services and repairs for boilers, furnaces, heat pumps and air conditioning."],
    faqs: [
      { q: "How is the fee worked out?", a: "On {plan:logic.calc}, a calculation charges your service price per unit, or the call-out for a repair, and nothing for a new-system survey. It goes to your own Stripe account, with no cut taken by Livoform." },
      { q: "What happens if someone mentions a gas smell?", a: "On {plan:logic.ai}, an AI condition makes the phone number required, and the AI reply starts by telling them to leave the house and call the gas emergency line. The welcome screen says the same on any plan." },
    ],
    features: ["payments", "calculations", "logic"],
  }),
];
