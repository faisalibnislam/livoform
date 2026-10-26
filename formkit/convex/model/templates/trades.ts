import type { BuiltinTemplate } from "../builtinTemplates";
import { f, page } from "../templateKit";

/**
 * Trades and home services: quotes, call-outs and bookings for builders,
 * cleaners, plumbers, gardeners, removers, electricians, decorators,
 * handymen, roofers and heating engineers.
 */

const PHOTOS = [".jpg", ".jpeg", ".png", ".heic"];
const PHOTOS_AND_VIDEO = [".jpg", ".jpeg", ".png", ".heic", ".mp4", ".mov"];

/** How far away the job is, for the rule that ends early outside the area. */
const DISTANCE = ["Under 10 miles", "10 to 25 miles", "More than 25 miles"];

const outOfArea = (what: string) => ({
  id: "out_of_area",
  name: "Outside our area",
  title: "Thank you, but that's a little far for us",
  message: `We work within about 25 miles of [your town], so we can't take on ${what} this time. Someone local will serve you better, and we hope it goes well.`,
});

/** The pair of rules that finish the form for anyone too far away. */
const tooFar = [
  {
    name: "Too far away: finish with the out-of-area message",
    when: [{ q: "distance", op: "is", value: "More than 25 miles" }],
    action: "jump" as const,
    ending: "out_of_area",
  },
  {
    name: "Too far away: finish early with the usual thank-you",
    when: [{ q: "distance", op: "is", value: "More than 25 miles" }],
    action: "jump" as const,
    ending: "default",
  },
];

export const TRADES_TEMPLATES: BuiltinTemplate[] = [
  {
    slug: "renovation-quote",
    name: "Renovation Quote Request",
    topic: "Home services",
    icon: "hard-hat",
    accent: "var(--yellow-200)",
    blurb: "The type of work, the size, photos and plans for a building job, with a rough estimate from the floor area.",
    audience: "Builders and renovation firms",
    welcome: {
      title: "Tell us about your project",
      message: "Three short pages, about five minutes. A few photos tell us more than a long description.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll read this through and reply within two working days, usually to arrange a visit.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Where should we send the quote?", { key: "email", required: true }),
      f("phone", "Best number to reach you"),
      f("dropdown", "How far is the property from us?", {
        key: "distance",
        required: true,
        options: DISTANCE,
        help: "We're based in [your town].",
      }),
      page("The work"),
      f("single-choice", "What kind of work is it?", {
        key: "work_type",
        required: true,
        options: ["Kitchen", "Bathroom", "Extension", "Loft conversion", "Whole-house renovation", "Something else"],
        scores: [150, 250, 220, 180, 120, 0],
      }),
      f("number", "Roughly how big is the space, in square feet?", {
        key: "floor_area",
        help: "A guess is fine: length times width for each room.",
        validation: { min: 0 },
      }),
      f("long-text", "What would you like done?", {
        key: "description",
        required: true,
        help: "What is there now, and what you'd like instead.",
      }),
      f("file", "Photos of the space", { help: "Two or three wide shots from the doorway are ideal.", accept: PHOTOS }),
      f("yes-no", "Do you have plans or drawings?", { key: "has_plans" }),
      f("file", "Upload the plans", { key: "plans", accept: [".pdf", ".jpg", ".jpeg", ".png", ".dwg"] }),
      page("Timing and budget"),
      f("single-choice", "Do you need planning permission?", {
        options: ["Yes, and we have it", "Yes, but not applied for yet", "No", "Not sure"],
      }),
      f("dropdown", "When would you like to start?", {
        options: ["As soon as possible", "In the next three months", "In three to six months", "Still planning"],
      }),
      f("dropdown", "What budget are you working to?", {
        options: ["Under $10,000", "$10,000 to $25,000", "$25,000 to $75,000", "Over $75,000", "Not sure yet"],
      }),
    ],
    logic: [
      ...tooFar,
      {
        name: "Ask for the plans only when there are some",
        when: [{ q: "has_plans", op: "is", value: "Yes" }],
        action: "show",
        target: "plans",
      },
    ],
    endings: [outOfArea("your project")],
    calc: [{ name: "estimate", formula: "floor_area * work_type" }],
    aiReply: {
      prompt:
        "You are writing for [your business name], a building and renovation firm, to someone who has asked for a quote.\nRead the type of work, the size, what they want done and their budget. Using the price guide, give a rough range for the job and say plainly that it is an estimate, not a quote: the real price comes after a site visit.\nIf their budget looks low for the work, say so kindly and suggest what could fit it.\nOffer to visit and ask them to reply with two or three times that suit.\nUnder 150 words, warm and plain. Never promise a start date.",
      delivery: "email",
      subject: "Your renovation enquiry",
      knowledge:
        "Price guide (replace with your own):\nKitchen refit: $120 to $200 per square foot, plus units and appliances.\nBathroom refit: $200 to $300 per square foot.\nSingle-storey extension: $200 to $260 per square foot.\nLoft conversion: $160 to $220 per square foot.\nWhole-house renovation: from $100 per square foot.\nSite visits are free within 25 miles. We are usually booked six to eight weeks ahead.\nWe don't take on jobs under $3,000.",
      review: "always",
    },
  },
  {
    slug: "house-cleaning-quote",
    name: "House Cleaning Quote",
    topic: "Home services",
    icon: "sparkles",
    accent: "var(--blue-100)",
    blurb: "Rooms, extras and access for a regular or one-off clean, with the hours and a price worked out as they answer.",
    audience: "Cleaners and cleaning companies",
    welcome: {
      title: "Get a cleaning quote",
      message: "Three short pages about your home. About three minutes.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll confirm the price and a first date by email within one working day.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email address", { key: "email", required: true }),
      f("single-choice", "What kind of clean do you need?", {
        key: "clean_type",
        required: true,
        options: ["Regular clean", "One-off deep clean", "End of tenancy", "After building work"],
        scores: [1, 1.5, 1.8, 2],
      }),
      f("single-choice", "How often would you like us?", {
        key: "frequency",
        options: ["Every week", "Every two weeks", "Every month"],
      }),
      page("Your home"),
      f("dropdown", "What type of home is it?", {
        key: "home_type",
        options: ["House", "Flat or apartment", "Bungalow"],
      }),
      f("number", "How many bedrooms?", { key: "bedrooms", required: true, validation: { min: 0, max: 12 } }),
      f("number", "How many bathrooms?", { key: "bathrooms", required: true, validation: { min: 0, max: 8 } }),
      f("number", "Which floor is the flat on?", { key: "floor", validation: { min: 0, max: 60 } }),
      f("yes-no", "Is there a lift?", { key: "lift" }),
      f("multi-choice", "Would you like any extras?", {
        key: "extras",
        options: ["Inside the oven", "Inside the fridge", "Interior windows", "Ironing", "Changing beds"],
        scores: [30, 15, 25, 20, 10],
      }),
      page("Getting in"),
      f("single-choice", "How will we get in?", {
        options: ["Someone will be home", "We'll leave a key", "A key safe or door code"],
      }),
      f("yes-no", "Do you have pets?", { help: "So we know who to say hello to, and to keep doors shut." }),
      f("date", "When would you like the first clean?"),
      f("long-text", "Anything we should know?", { help: "Rooms to skip, products you'd rather we didn't use." }),
    ],
    logic: [
      {
        name: "Ask how often only for regular cleans",
        when: [{ q: "clean_type", op: "is", value: "Regular clean" }],
        action: "show",
        target: "frequency",
      },
      {
        name: "Ask about the floor only for flats",
        when: [{ q: "home_type", op: "is", value: "Flat or apartment" }],
        action: "show",
        target: "floor",
      },
      {
        name: "Ask about a lift only for flats",
        when: [{ q: "home_type", op: "is", value: "Flat or apartment" }],
        action: "show",
        target: "lift",
      },
    ],
    calc: [
      { name: "hours", formula: "round((1 + bedrooms + bathrooms * 0.75) * clean_type * 2) / 2" },
      { name: "estimate", formula: "round(hours * 30 + extras)" },
    ],
    aiReply: {
      prompt:
        "You are writing for [your business name], a cleaning company, to someone who has asked for a quote.\nFrom the type of clean, the bedrooms, bathrooms and extras, work out the hours and price using the price list. Show the sum in one line and call it an estimate: we confirm the final price after the first visit.\nFor regular cleans, mention how often they asked for and that the same cleaner comes each time where we can manage it.\nAsk them to reply to confirm the first date. Under 120 words, friendly and plain.",
      delivery: "both",
      subject: "Your cleaning estimate",
      knowledge:
        "Price list (replace with your own):\nHourly rate: $30. Minimum visit: 2 hours.\nTime: 1 hour, plus 1 hour per bedroom and 45 minutes per bathroom.\nDeep clean: time times 1.5. End of tenancy: times 1.8. After building work: times 2.\nExtras: oven $30, fridge $15, interior windows $25, ironing $20 an hour, changing beds $10.\nWe bring our own products and equipment.\nWe cover [your area].",
      review: "unsure",
    },
  },
  {
    slug: "plumbing-call-out",
    name: "Plumbing Call-out",
    topic: "Home services",
    icon: "droplets",
    accent: "var(--blue-200)",
    blurb: "What's wrong, how urgent it is, photos and the address, with the call-out fee taken when they book.",
    audience: "Plumbers",
    welcome: {
      title: "Book a plumber",
      message: "Two short pages. If water is pouring through a ceiling, turn the stopcock off first.",
      button: "Start",
    },
    thanks: {
      title: "You're booked in",
      message: "We'll call to confirm a time. For a burst pipe, turn off the stopcock and call us on [your number].",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email for the confirmation", { key: "email", required: true }),
      f("single-choice", "What's the problem?", {
        key: "problem_type",
        required: true,
        options: ["Leak", "Burst pipe", "Blocked drain or toilet", "No hot water", "New fitting or installation", "Something else"],
      }),
      f("long-text", "Tell us what's happening", {
        key: "description",
        required: true,
        help: "Where it is, when it started, and whether you've turned the water off.",
      }),
      f("single-choice", "How urgent is it?", {
        key: "urgency",
        required: true,
        options: ["Water is leaking now", "Today if possible", "This week", "Whenever suits"],
      }),
      f("yes-no", "Do you know where your stopcock is?", {
        key: "stopcock",
        help: "Usually under the kitchen sink. Turning it clockwise shuts off the water.",
      }),
      f("phone", "Best number to reach you", { key: "phone" }),
      page("Booking"),
      f("file", "Photos or a short video of the problem", { accept: PHOTOS_AND_VIDEO }),
      f("address", "Where is the job?", { required: true }),
      f("dropdown", "When can we come?", { options: ["Morning", "Afternoon", "Evening", "Any time"] }),
    ],
    logic: [
      {
        name: "Ask about the stopcock for leaks and bursts",
        when: [
          { q: "problem_type", op: "any-of", value: "Leak|Burst pipe" },
          { q: "urgency", op: "is", value: "Water is leaking now" },
        ],
        join: "or",
        action: "show",
        target: "stopcock",
      },
      {
        name: "Water leaking now: a phone number is needed",
        when: [{ q: "urgency", op: "is", value: "Water is leaking now" }],
        action: "require",
        target: "phone",
      },
      {
        name: "Sounds like an emergency: a phone number is needed",
        when: [{ ai: "Does this sound like an emergency, such as a burst pipe or water coming through a ceiling?", q: "description", fallback: false }],
        action: "require",
        target: "phone",
      },
    ],
    payment: { currency: "usd", amount: 6500, label: "Call-out fee, taken off your final bill" },
    aiReply: {
      prompt:
        "You are writing for [your business name], a plumber, to someone who has booked a call-out.\nRead the problem, how urgent it is and the description. If water is escaping, tell them first how to turn off the stopcock and to switch off any electrics near the water, then say we'll call them shortly.\nOtherwise, confirm the call-out and give the likely cost from the price list, called an estimate: we can't price the repair until we've seen it.\nNever diagnose for certain. Under 120 words, calm and practical.",
      delivery: "both",
      subject: "Your plumbing call-out",
      knowledge:
        "Prices (replace with your own):\nCall-out: $65, paid when booking, taken off the final bill. Covers the first 30 minutes.\nThen $80 an hour, in half hours.\nEvenings and weekends: $120 an hour.\nBlocked drains: usually $90 to $180.\nEmergency line: [your number].\nWe cover [your area].",
      review: "unsure",
    },
    aiClassify: true,
  },
  {
    slug: "garden-landscaping-quote",
    name: "Garden and Landscaping Quote",
    topic: "Home services",
    icon: "leaf",
    accent: "var(--green-200)",
    blurb: "What needs doing, the size and state of the garden, photos and access, with a price per visit for regular work.",
    audience: "Gardeners and landscapers",
    welcome: {
      title: "Tell us about your garden",
      message: "Three short pages. Photos from the back door are the most useful thing you can send.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll come back to you within two working days with a price or a time to visit.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email address", { key: "email", required: true }),
      f("dropdown", "How far is the garden from us?", {
        key: "distance",
        required: true,
        options: DISTANCE,
        help: "We're based in [your town].",
      }),
      f("multi-choice", "What would you like done?", {
        key: "services",
        required: true,
        options: ["Lawn mowing", "Hedge trimming", "Planting and borders", "Clearing an overgrown garden", "Patio or paving", "Fencing", "A full garden design"],
      }),
      f("single-choice", "Is it regular work or a one-off?", {
        key: "job_length",
        options: ["Regular maintenance", "A one-off job"],
      }),
      page("The garden"),
      f("number", "Roughly how big is the garden, in square feet?", {
        key: "garden_area",
        help: "A guess is fine. A typical back garden is 500 to 1,500.",
        validation: { min: 0 },
      }),
      f("dropdown", "What state is it in now?", {
        key: "condition",
        options: ["Well kept", "A bit overgrown", "Very overgrown"],
        scores: [1, 1.3, 1.7],
      }),
      f("single-choice", "How do we get into the garden?", {
        options: ["A side gate or driveway", "Only through the house", "Steps or a steep path", "Not sure"],
      }),
      f("file", "Photos of the garden", { key: "photos", accept: PHOTOS }),
      page("Timing"),
      f("single-choice", "How often would you like us to come?", {
        key: "visit_frequency",
        options: ["Every week", "Every two weeks", "Every month"],
      }),
      f("date", "When would you like us to start?"),
      f("long-text", "Anything else we should know?", { help: "Plants to keep, a dog in the garden, where to put green waste." }),
    ],
    logic: [
      ...tooFar,
      {
        name: "Ask how often only for regular work",
        when: [{ q: "job_length", op: "is", value: "Regular maintenance" }],
        action: "show",
        target: "visit_frequency",
      },
      {
        name: "Bigger projects need photos",
        when: [{ q: "services", op: "any-of", value: "Patio or paving|A full garden design|Clearing an overgrown garden" }],
        action: "require",
        target: "photos",
      },
    ],
    endings: [outOfArea("your garden")],
    calc: [{ name: "visit_estimate", formula: "max(40, round(garden_area * 0.04 * condition))" }],
    aiReply: {
      prompt:
        "You are writing for [your business name], a gardener and landscaper, to someone who has asked for a quote.\nRead what they want done, the size and state of the garden, and how often. For regular work, give a rough price per visit from the price list. For bigger projects (paving, fencing, design, clearance), give a starting range and offer to visit before quoting properly.\nCall every figure an estimate. Mention anything in their answers that changes the price, such as access only through the house.\nUnder 150 words, friendly and plain.",
      delivery: "email",
      subject: "Your garden enquiry",
      knowledge:
        "Price list (replace with your own):\nMaintenance visits: from $40, about 4 cents per square foot, more if overgrown.\nHedge trimming: $35 an hour.\nClearance: $250 to $600 a day for two people, plus waste removal from $90 a load.\nPatios: from $30 per square foot laid.\nFencing: from $45 per foot.\nGarden design: from $400 for a plan, taken off the build.\nAccess only through the house adds about 15 percent.\nWe cover [your area].",
      review: "unsure",
    },
  },
  {
    slug: "removals-quote",
    name: "Removals Quote",
    topic: "Home services",
    icon: "truck",
    accent: "var(--yellow-100)",
    blurb: "Both addresses, the size of the move, stairs and lifts, and anything outside, with an estimate and a deposit to hold the date.",
    audience: "Removal firms and man-and-van services",
    welcome: {
      title: "Get a removals quote",
      message: "Four short pages about where you're moving from and to. About four minutes.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll confirm the price and hold your date. Expect an email within one working day.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email address", { key: "email", required: true }),
      f("date", "When are you moving?", { required: true }),
      page("Moving from"),
      f("address", "Address you're moving from", { required: true }),
      f("dropdown", "What kind of property is it?", {
        key: "from_type",
        options: ["House", "Flat or apartment", "Storage unit", "Office"],
      }),
      f("yes-no", "Is there a lift?", { key: "from_lift", scores: [0, 150] }),
      f("single-choice", "How many bedrooms are you moving?", {
        key: "bedrooms",
        required: true,
        options: ["A studio or one", "Two", "Three", "Four", "Five or more"],
        scores: [1, 2, 3, 4, 5],
      }),
      f("yes-no", "Is there a garden, shed or garage to move?", { key: "has_garden" }),
      page("Garden and outside"),
      f("multi-choice", "What's outside?", {
        key: "outside",
        options: ["Garden furniture", "Plant pots", "Shed contents", "Garage contents", "Bikes", "A barbecue"],
        scores: [0.5, 0.25, 0.5, 1, 0.25, 0.25],
      }),
      page("Moving to"),
      f("address", "Address you're moving to", { required: true }),
      f("dropdown", "What kind of property are you moving to?", {
        key: "to_type",
        options: ["House", "Flat or apartment", "Storage unit", "Office"],
      }),
      f("yes-no", "Is there a lift at the new place?", { key: "to_lift", scores: [0, 150] }),
      f("multi-choice", "Would you like any extras?", {
        key: "extras",
        options: ["Packing", "Boxes and materials", "Taking furniture apart", "Storage"],
        scores: [200, 60, 80, 0],
      }),
      f("long-text", "Anything awkward or very heavy?", { help: "A piano, a large wardrobe, a narrow staircase, no parking outside." }),
    ],
    logic: [
      {
        name: "Ask about a lift only for flats",
        when: [{ q: "from_type", op: "is", value: "Flat or apartment" }],
        action: "show",
        target: "from_lift",
      },
      {
        name: "No garden or shed: skip the outside questions",
        when: [{ q: "has_garden", op: "is", value: "No" }],
        action: "jump",
        target: "Moving to",
      },
      {
        name: "Ask about a lift at the new place only for flats",
        when: [{ q: "to_type", op: "is", value: "Flat or apartment" }],
        action: "show",
        target: "to_lift",
      },
    ],
    calc: [
      { name: "van_loads", formula: "bedrooms + outside" },
      { name: "estimate", formula: "round(van_loads * 350 + from_lift + to_lift + extras)" },
      { name: "deposit", formula: "max(50, round(estimate * 0.1))" },
    ],
    payment: { currency: "usd", fromCalc: "deposit", label: "Deposit to hold your moving date (10% of the estimate)" },
    aiReply: {
      prompt:
        "You are writing for [your business name], a removals firm, to someone who has asked for a quote.\nFrom the bedrooms, what's outside and the extras, say which van and crew size fits, using the guide, and give a price range called an estimate. Say what could change it: stairs with no lift, awkward items, parking.\nThank them for the deposit if they paid one, and say it holds the date and comes off the final bill.\nOffer a video survey for moves of four bedrooms or more. Under 150 words, friendly and plain.",
      delivery: "email",
      subject: "Your moving estimate",
      knowledge:
        "Guide (replace with your own):\nOne bedroom or less: small van, two people, about $350.\nTwo to three bedrooms: large van, three people, $700 to $1,100.\nFour bedrooms or more: lorry or two vans, four people, from $1,400, after a survey.\nStairs with no lift: $150 per address.\nPacking: from $200. Boxes and materials: $60. Taking furniture apart: $80.\nStorage: $30 a week per van load.\nDeposit: 10% to hold the date, refundable up to seven days before.\nWe cover [your area]; longer moves are priced by the mile.",
      review: "unsure",
    },
  },
  {
    slug: "electrician-job-request",
    name: "Electrician Job Request",
    topic: "Home services",
    icon: "zap",
    accent: "var(--yellow-200)",
    blurb: "The job, the property's age, photos of the fuse box and how soon, with a safety check that asks for a phone number.",
    audience: "Electricians",
    welcome: {
      title: "Book an electrician",
      message: "Two short pages. If something is sparking or smells hot, switch off at the fuse box first.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll reply within one working day with a price or a time to come and look.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email address", { key: "email", required: true }),
      f("single-choice", "What do you need?", {
        key: "job_type",
        required: true,
        options: [
          "A fault or power cut",
          "New sockets or lights",
          "A new fuse box",
          "A safety inspection or certificate",
          "An electric car charger",
          "A rewire",
          "Something else",
        ],
      }),
      f("number", "How many sockets or lights?", { key: "points", validation: { min: 1, max: 100 } }),
      f("long-text", "Describe the job", { key: "description", required: true }),
      f("yes-no", "Is anything sparking, burning or smelling hot?", {
        key: "danger",
        help: "If so, switch off at the fuse box and don't touch it.",
      }),
      f("phone", "Best number to reach you", { key: "phone" }),
      page("The property"),
      f("single-choice", "Roughly when was the property built?", {
        options: ["Before 1950", "1950 to 1990", "After 1990", "Not sure"],
      }),
      f("file", "Photos of the fuse box or the problem", { accept: PHOTOS }),
      f("address", "Where is the job?", { required: true }),
      f("dropdown", "How soon do you need us?", {
        options: ["Today", "This week", "In the next month", "No rush"],
      }),
    ],
    logic: [
      {
        name: "Ask how many only for new sockets or lights",
        when: [{ q: "job_type", op: "is", value: "New sockets or lights" }],
        action: "show",
        target: "points",
      },
      {
        name: "Sparks or burning: a phone number is needed",
        when: [{ q: "danger", op: "is", value: "Yes" }],
        action: "require",
        target: "phone",
      },
      {
        name: "Sounds dangerous: a phone number is needed",
        when: [{ ai: "Does this sound dangerous, such as sparks, burning smells, shocks or scorch marks?", q: "description", fallback: false }],
        action: "require",
        target: "phone",
      },
    ],
    calc: [{ name: "estimate", formula: "points * 85" }],
    aiReply: {
      prompt:
        "You are writing for [your business name], an electrician, to someone who has asked for work.\nIf they say anything is sparking, burning or smelling hot, start by telling them to switch off at the fuse box, keep away from it, and that we'll call them shortly.\nOtherwise, give a rough price from the price list for the job they describe, called an estimate: older properties and fuse boxes can change it. For rewires and fuse boxes, offer a visit before quoting.\nNever give electrical instructions beyond switching off. Under 130 words, calm and plain.",
      delivery: "both",
      subject: "Your electrical job",
      knowledge:
        "Price list (replace with your own):\nCall-out and first hour: $95. Then $75 an hour.\nNew socket or light: about $85 each, more on solid walls.\nNew fuse box: $600 to $900.\nSafety inspection and certificate: from $180.\nElectric car charger, fitted: from $900.\nRewire: from $4,000 for a two-bedroom home, after a visit.\nEmergency line: [your number].",
      review: "unsure",
    },
    aiClassify: true,
  },
  {
    slug: "painting-decorating-quote",
    name: "Painting and Decorating Quote",
    topic: "Home services",
    icon: "paint-roller",
    accent: "var(--red-100)",
    blurb: "Inside, outside or both, the rooms and surfaces, the state of the walls and photos, with an estimate for the inside work.",
    audience: "Painters and decorators",
    welcome: {
      title: "Get a decorating quote",
      message: "A few short pages, only the ones that apply to you. About three minutes.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll reply within two working days with a price or a time to come and measure up.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email address", { key: "email", required: true }),
      f("single-choice", "Is the work inside, outside or both?", {
        key: "where",
        required: true,
        options: ["Inside", "Outside", "Both"],
      }),
      page("Inside"),
      f("number", "How many rooms?", { key: "rooms", validation: { min: 1, max: 30 } }),
      f("multi-choice", "What needs doing inside?", {
        key: "inside_work",
        options: ["Walls", "Ceilings", "Woodwork and doors", "Wallpapering"],
        scores: [1, 0.4, 0.5, 1.2],
      }),
      f("dropdown", "What state are the walls in?", {
        key: "wall_condition",
        options: ["Good, a fresh coat will do", "Some cracks or holes", "A lot of filling needed", "Old wallpaper to strip"],
        scores: [1, 1.15, 1.3, 1.4],
      }),
      page("Outside"),
      f("multi-choice", "What needs doing outside?", {
        options: ["Walls or render", "Windows and frames", "Doors", "Fascias and soffits", "Fences"],
      }),
      f("single-choice", "How many storeys is the house?", { options: ["One", "Two", "Three or more"] }),
      page("Details"),
      f("yes-no", "Do you have colours in mind?", { key: "has_colours" }),
      f("short-text", "Which colours?", { key: "colours", help: "Brand and colour name if you have them." }),
      f("file", "Photos of the rooms or the outside", { accept: PHOTOS }),
      f("date", "When would you like it finished by?"),
      f("long-text", "Anything else we should know?"),
    ],
    logic: [
      {
        name: "Outside only: skip the inside questions",
        when: [{ q: "where", op: "is", value: "Outside" }],
        action: "jump",
        target: "Outside",
      },
      {
        name: "Inside only: skip the outside questions",
        when: [{ q: "where", op: "is", value: "Inside" }],
        action: "jump",
        target: "Details",
      },
      {
        name: "Ask which colours only when they have some in mind",
        when: [{ q: "has_colours", op: "is", value: "Yes" }],
        action: "show",
        target: "colours",
      },
    ],
    calc: [{ name: "inside_estimate", formula: "round(rooms * 300 * inside_work * wall_condition)" }],
    aiReply: {
      prompt:
        "You are writing for [your business name], a painter and decorator, to someone who has asked for a quote.\nFor inside work, use the rooms, what needs doing and the state of the walls to give a rough price from the price list. For outside work, give a starting range and say we'll need to see it, as height and access change the price.\nCall every figure an estimate. Mention that we can advise on colours if they have none in mind.\nUnder 150 words, friendly and plain.",
      delivery: "email",
      subject: "Your decorating estimate",
      knowledge:
        "Price list (replace with your own):\nWalls, per average room: $300. Ceilings: $120 a room. Woodwork and doors: $150 a room. Wallpapering: $360 a room.\nWalls with cracks or holes: add 15%. Heavy filling: add 30%. Stripping wallpaper: add 40%.\nPaint is included at trade prices for standard colours.\nOutside: from $1,800 for a two-storey house front, scaffolding extra if needed.\nWe are usually booked three to four weeks ahead.",
      review: "unsure",
    },
  },
  {
    slug: "handyman-job-request",
    name: "Handyman Job Request",
    topic: "Home services",
    icon: "wrench",
    accent: "var(--neutral-100)",
    blurb: "A list of small jobs, photos, materials and parking, with the hours worked out from what they pick.",
    audience: "Handymen and odd-job services",
    welcome: {
      title: "What needs doing?",
      message: "Two short pages. Put several small jobs in one request and we'll do them in one visit.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll reply within one working day with a rough price and a few dates.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email address", { key: "email", required: true }),
      f("phone", "Phone number"),
      f("dropdown", "How far are you from us?", {
        key: "distance",
        required: true,
        options: DISTANCE,
        help: "We're based in [your town].",
      }),
      page("The jobs"),
      f("multi-choice", "What needs doing?", {
        key: "tasks",
        required: true,
        options: ["Flat-pack assembly", "Shelves, pictures or curtains", "Doors and locks", "Small repairs", "Tiling or sealant", "Garden jobs", "Something else"],
        scores: [1.5, 1, 1.5, 1, 2, 2, 1],
      }),
      f("long-text", "Tell us about each job", {
        required: true,
        help: "One line each is plenty: what, where, and how big.",
      }),
      f("file", "Photos of the jobs", { accept: PHOTOS }),
      f("single-choice", "Who's getting the materials?", {
        options: ["I have them", "Please bring them", "Not sure what's needed"],
      }),
      page("The visit"),
      f("multi-choice", "Which days suit you?", {
        options: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      }),
      f("yes-no", "Is there parking outside?", { key: "parking" }),
      f("short-text", "Where's the nearest place to park?", { key: "park_where" }),
    ],
    logic: [
      ...tooFar,
      {
        name: "Ask where to park when there's no parking outside",
        when: [{ q: "parking", op: "is", value: "No" }],
        action: "show",
        target: "park_where",
      },
    ],
    endings: [outOfArea("these jobs")],
    calc: [
      { name: "hours", formula: "max(1, tasks)" },
      { name: "estimate", formula: "round(hours * 50)" },
    ],
    aiReply: {
      prompt:
        "You are writing for [your business name], a handyman, to someone with a list of small jobs.\nRead the jobs they picked and described. Using the price list, say roughly how long the visit will take and what that comes to, called an estimate: we confirm the price on the day before starting.\nIf they want us to bring materials, say those are charged at cost on top. If any job sounds like it needs a specialist, such as gas or electrics beyond a light fitting, say so kindly.\nOffer two of the days they picked. Under 130 words, friendly and plain.",
      delivery: "both",
      subject: "Your handyman jobs",
      knowledge:
        "Price list (replace with your own):\n$50 an hour, one-hour minimum, then in half hours.\nRough times: flat-pack 1 to 2 hours a piece, shelves or pictures 1 hour for a few, a door or lock 1 to 2 hours, tiling or sealant 2 hours.\nMaterials at cost, with receipts.\nWe don't do gas, or electrics beyond swapping a light fitting.\nWe cover [your area].",
      review: "unsure",
    },
  },
  {
    slug: "roof-gutter-inspection",
    name: "Roof and Gutter Inspection",
    topic: "Home services",
    icon: "house",
    accent: "var(--neutral-100)",
    blurb: "What to look at, any leak, the roof type and photos from the ground, with the inspection fee taken at booking.",
    audience: "Roofers and gutter cleaners",
    welcome: {
      title: "Book a roof inspection",
      message: "Three short pages. Please take any photos from the ground, not a ladder.",
      button: "Start",
    },
    thanks: {
      title: "Inspection booked",
      message: "We'll call to confirm the day. If water is coming in, put a bucket under it and move anything electrical away.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email address", { key: "email", required: true }),
      f("single-choice", "What would you like us to look at?", {
        key: "focus",
        required: true,
        options: ["The roof", "Gutters and downpipes", "Both", "A leak I've noticed"],
      }),
      f("yes-no", "Is water coming in right now?", { key: "leaking_now" }),
      f("short-text", "Where is the leak showing?", { key: "leak_where", help: "A bedroom ceiling, round a chimney, down a wall." }),
      page("The property"),
      f("dropdown", "What kind of roof is it?", {
        options: ["Pitched, with tiles or slates", "Flat", "Metal", "Not sure"],
      }),
      f("single-choice", "How many storeys is the building?", { options: ["One", "Two", "Three or more"] }),
      f("dropdown", "When was the roof last looked at?", {
        options: ["In the last year", "One to five years ago", "More than five years ago", "Never, as far as I know"],
      }),
      f("file", "Photos of the roof or any damage", {
        help: "From the ground or a window is fine. Please don't climb up.",
        accept: PHOTOS,
      }),
      f("long-text", "Anything else we should know?", { key: "notes", help: "Recent storms, missing tiles, damp patches." }),
      page("Booking"),
      f("address", "Address of the property", { required: true }),
      f("phone", "Best number to reach you", { key: "phone" }),
      f("date", "Which day would suit you?"),
    ],
    logic: [
      {
        name: "Ask about water coming in only for leaks",
        when: [{ q: "focus", op: "is", value: "A leak I've noticed" }],
        action: "show",
        target: "leaking_now",
      },
      {
        name: "Ask where the leak is only for leaks",
        when: [{ q: "focus", op: "is", value: "A leak I've noticed" }],
        action: "show",
        target: "leak_where",
      },
      {
        name: "Water coming in: a phone number is needed",
        when: [{ q: "leaking_now", op: "is", value: "Yes" }],
        action: "require",
        target: "phone",
      },
      {
        name: "Sounds like active damage: a phone number is needed",
        when: [{ ai: "Does this describe damage that needs attention soon, such as water coming in or tiles blown off in a storm?", q: "notes", fallback: false }],
        action: "require",
        target: "phone",
      },
    ],
    payment: { currency: "usd", amount: 9500, label: "Inspection fee, taken off any repair we do" },
    aiReply: {
      prompt:
        "You are writing for [your business name], a roofer, to someone who has booked an inspection.\nConfirm what we'll look at and what the inspection includes, from the notes. If water is coming in, give two or three sensible steps to limit the damage indoors, and say we'll call to come as soon as we can.\nIf they mention a roof not looked at in years, say an inspection is a good idea and what we usually find.\nNever tell them to go up a ladder or onto the roof. Do not price repairs before we've seen them. Under 130 words, calm and plain.",
      delivery: "both",
      subject: "Your roof inspection",
      knowledge:
        "Notes (replace with your own):\nInspection: $95, paid when booking, taken off any repair we do. We check tiles or covering, flashing, chimney, gutters and downpipes, and send photos and a written report within two days.\nGutter clearing: from $120 for a two-storey house.\nUrgent leaks: we aim to make it watertight within 48 hours.\nWe cover [your area].",
      review: "unsure",
    },
    aiClassify: true,
  },
  {
    slug: "heating-cooling-service",
    name: "Heating and Air Conditioning Service",
    topic: "Home services",
    icon: "calendar-check",
    accent: "var(--red-200)",
    blurb: "Book a service, repair or new installation for a boiler, heat pump, furnace or air conditioning, with the fee set by the job.",
    audience: "Heating, ventilation and air conditioning engineers",
    welcome: {
      title: "Book a heating or cooling visit",
      message: "Two short pages. If you can smell gas, leave the house and call the gas emergency line first.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll confirm your visit by email within one working day.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Email address", { key: "email", required: true }),
      f("single-choice", "What do you need?", {
        key: "service",
        required: true,
        options: ["A yearly service", "A repair", "A new installation", "Not sure"],
        scores: [120, 95, 0, 95],
      }),
      f("single-choice", "What kind of system is it?", {
        options: ["Gas boiler", "Oil boiler", "Furnace", "Heat pump", "Air conditioning", "Not sure"],
      }),
      f("dropdown", "How old is it?", {
        options: ["Under 5 years", "5 to 10 years", "10 to 15 years", "Over 15 years", "Not sure"],
      }),
      f("number", "How many units need servicing?", { key: "units", validation: { min: 1, max: 10 } }),
      f("long-text", "What's wrong with it?", { key: "fault", help: "What it's doing, any error code on the display, and since when." }),
      f("file", "A photo of the unit and its label", {
        help: "The label with the make and model, usually on the side or under a cover.",
        accept: PHOTOS,
      }),
      page("Booking"),
      f("address", "Where is the system?", { required: true }),
      f("phone", "Best number to reach you", { key: "phone" }),
      f("date", "Which day would suit you?"),
      f("dropdown", "Morning or afternoon?", { options: ["Morning", "Afternoon", "Either"] }),
    ],
    logic: [
      {
        name: "Ask how many units only for services",
        when: [{ q: "service", op: "is", value: "A yearly service" }],
        action: "show",
        target: "units",
      },
      {
        name: "Ask what's wrong only for repairs",
        when: [{ q: "service", op: "any-of", value: "A repair|Not sure" }],
        action: "show",
        target: "fault",
      },
      {
        name: "Sounds urgent: a phone number is needed",
        when: [{ ai: "Does this sound urgent, such as a gas smell, water leaking, or no heating in freezing weather?", q: "fault", fallback: false }],
        action: "require",
        target: "phone",
      },
    ],
    calc: [{ name: "fee", formula: "service * max(1, units)" }],
    payment: { currency: "usd", fromCalc: "fee", label: "Service fee or call-out (surveys for new systems are free)" },
    aiReply: {
      prompt:
        "You are writing for [your business name], a heating and air conditioning engineer, to someone who has booked a visit.\nIf they mention a gas smell, tell them first to leave the house, not to use switches, and to call the gas emergency line, before anything else.\nOtherwise confirm what we're coming for. For repairs, say the call-out covers the first hour and give the likely range from the price list, called an estimate. For new systems, say the survey is free and what we'll look at.\nUnder 130 words, calm and plain. Never suggest they open up the unit.",
      delivery: "both",
      subject: "Your heating or cooling visit",
      knowledge:
        "Price list (replace with your own):\nYearly service: $120 per boiler, furnace, heat pump or air conditioning unit.\nRepair call-out: $95, includes the first hour. Then $70 an hour, plus parts.\nNew installation: free survey, then a written quote.\nGas emergency line: [your local number].\nWe cover [your area].",
      review: "unsure",
    },
    aiClassify: true,
  },
];
