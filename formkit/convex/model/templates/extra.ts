import type { BuiltinTemplate } from "../builtinTemplates";
import { f, page } from "../templateKit";

/**
 * Templates for the library's thinner groups: nonprofits, hospitality, real
 * estate, sales, training and the personal ones.
 */
export const EXTRA_TEMPLATES: BuiltinTemplate[] = [
  {
    slug: "grant-application",
    name: "Grant Application",
    topic: "Nonprofit",
    icon: "hand-heart",
    accent: "var(--green-100)",
    blurb: "Applications for a small grants fund, with an eligibility check up front and a score for the panel.",
    audience: "Foundations, funders and community trusts",
    welcome: {
      title: "Apply for a grant",
      message: "Four short pages, about ten minutes. The first page checks the fund is right for you before you write anything.",
      button: "Start",
    },
    thanks: {
      title: "Application received",
      message: "Our panel meets every quarter. We'll write to you with a decision within eight weeks.",
    },
    blocks: [
      f("single-choice", "What kind of organisation are you?", {
        key: "org_type",
        required: true,
        options: ["A registered charity", "A community group", "A social enterprise", "An individual", "A business"],
      }),
      f("single-choice", "Does the work take place in the area we fund?", {
        key: "area",
        required: true,
        options: ["Yes, all of it", "Some of it", "No"],
      }),
      f("number", "What was the organisation's income last year?", {
        key: "income",
        required: true,
        help: "In dollars, from your last accounts. The fund is for groups with an income under $250,000.",
      }),
      page("Your organisation"),
      f("company", "Organisation name", { required: true }),
      f("name", "Your name", { required: true }),
      f("email", "Your email", { required: true }),
      f("single-choice", "How long has the organisation been running?", {
        key: "track_record",
        options: ["Under a year", "One to three years", "Three to ten years", "Over ten years"],
        scores: [1, 2, 3, 4],
      }),
      page("The project"),
      f("short-text", "What is the project, in one line?", { required: true }),
      f("multi-choice", "Which of our priorities does it meet?", {
        key: "priorities",
        options: ["Young people", "Older people", "Health and wellbeing", "The environment", "Arts and culture", "None of these"],
        scores: [2, 2, 2, 2, 2, 0],
      }),
      f("long-text", "What will change because of it?", {
        required: true,
        help: "Who benefits, roughly how many people, and how you'll know it worked.",
      }),
      f("number", "How much are you asking for?", {
        key: "amount",
        required: true,
        help: "In dollars. Grants are from $1,000 to $15,000.",
        validation: { min: 1000, max: 15000 },
      }),
      f("single-choice", "Is the project funded from anywhere else?", {
        key: "other_funding",
        options: ["No, this would be the only funding", "Partly, from other sources", "Yes, most of it is funded"],
        scores: [0, 1, 2],
      }),
      f("file", "Your project budget", {
        help: "A spreadsheet or PDF with the main costs. Up to 10 MB.",
        accept: [".pdf", ".xlsx", ".xls", ".csv"],
      }),
      page("Declaration"),
      f("signature", "Sign to confirm the information is true", { required: true }),
    ],
    endings: [
      {
        id: "not-eligible",
        name: "Not eligible",
        title: "Thank you for thinking of us",
        message:
          "From your answers, this fund can't support the application this time. We fund charities, community groups and social enterprises working in our area, with an income under $250,000. We'd rather tell you now than after you've written it all. You're welcome to apply again if things change.",
      },
    ],
    logic: [
      {
        name: "Applicants the fund can't support finish early",
        when: [
          { q: "org_type", op: "any-of", value: "An individual|A business" },
          { q: "area", op: "is", value: "No" },
          { q: "income", op: "greater", value: "250000" },
        ],
        join: "or",
        action: "jump",
        ending: "not-eligible",
      },
    ],
    calc: [{ name: "fit_score", formula: "track_record + min(priorities, 6) + other_funding" }],
  },
  {
    slug: "membership-signup",
    name: "Membership Sign-up and Renewal",
    topic: "Nonprofit",
    icon: "users",
    accent: "var(--red-100)",
    blurb: "New members and renewals in one form, with the right price for each tier and an optional extra gift.",
    audience: "Charities, clubs and societies",
    welcome: {
      title: "Join or renew",
      message: "Two short pages, about two minutes.",
      button: "Start",
    },
    thanks: {
      title: "Thank you for being a member",
      message: "A confirmation is on its way to your email, and your card follows by post.",
    },
    blocks: [
      f("single-choice", "Are you joining or renewing?", {
        key: "status",
        required: true,
        options: ["Joining for the first time", "Renewing my membership"],
      }),
      f("name", "Your name", { required: true }),
      f("email", "Your email", { required: true }),
      f("short-text", "Your membership number", {
        key: "member_number",
        help: "It's on your card and your last renewal email.",
      }),
      f("address", "Your postal address", { help: "For your card and the yearly newsletter." }),
      page("Your membership"),
      f("single-choice", "Which membership would you like?", {
        key: "tier",
        required: true,
        options: [
          "Individual ($40 a year)",
          "Joint, for two at one address ($60 a year)",
          "Concession ($20 a year)",
          "Life membership ($400, once)",
        ],
        scores: [40, 60, 20, 400],
        help: "Concession is for students, people over 65 and anyone on a low income. We don't ask for proof.",
      }),
      f("short-text", "The second member's name", { key: "second_member" }),
      f("single-choice", "Would you like to add a gift to your membership?", {
        key: "gift",
        options: ["No, thank you", "$10", "$25", "$50"],
        scores: [0, 10, 25, 50],
      }),
      f("multi-choice", "How would you like to be involved?", {
        options: ["Volunteering", "Coming to events", "Reading the newsletter", "Being a member is enough"],
      }),
      f("yes-no", "Can we email you about events and news?"),
    ],
    logic: [
      {
        name: "Ask for the number only when renewing",
        when: [{ q: "status", op: "is", value: "Renewing my membership" }],
        action: "show",
        target: "member_number",
      },
      {
        name: "Ask for the second name on a joint membership",
        when: [{ q: "tier", op: "is", value: "Joint, for two at one address ($60 a year)" }],
        action: "show",
        target: "second_member",
      },
    ],
    calc: [{ name: "total", formula: "tier + gift" }],
    payment: { currency: "usd", fromCalc: "total", label: "Membership" },
  },
  {
    slug: "guest-pre-arrival",
    name: "Guest Pre-arrival Form",
    topic: "Hospitality",
    icon: "bed",
    accent: "var(--yellow-100)",
    blurb: "Arrival time, the reason for the trip and anything to have ready, a few days before guests arrive.",
    audience: "Hotels, guest houses and holiday lets",
    welcome: {
      title: "Before you arrive",
      message: "Three short pages, about two minutes. It helps us have everything ready.",
      button: "Start",
    },
    thanks: {
      title: "Thank you, see you soon",
      message: "We've got your details. If anything changes, reply to the confirmation email.",
    },
    blocks: [
      f("name", "Name on the booking", { required: true }),
      f("email", "Your email", { required: true }),
      f("phone", "A mobile number for the day you arrive", {
        help: "Only used if we need to reach you about your arrival.",
      }),
      page("Your arrival"),
      f("date", "When do you arrive?", { key: "arrival_date", required: true }),
      f("single-choice", "Roughly what time will you get here?", {
        key: "arrival_time",
        options: ["Before 3pm", "3pm to 6pm", "6pm to 9pm", "After 9pm", "Not sure yet"],
      }),
      f("yes-no", "Would you like to check in early, if the room is ready?", { key: "early_check_in" }),
      f("yes-no", "Shall we text you the key safe code on the day?", {
        key: "key_safe",
        help: "Reception closes at 9pm. The code comes by text, never by email.",
      }),
      page("Your stay"),
      f("single-choice", "What brings you here?", {
        key: "reason",
        options: ["A holiday", "Work", "A special occasion", "Visiting family or friends", "Something else"],
      }),
      f("short-text", "What's the occasion?", {
        key: "occasion",
        help: "A birthday, an anniversary. We like to know.",
      }),
      f("multi-choice", "Anything we can have ready?", {
        key: "extras",
        options: ["A cot", "Extra pillows", "A parking space", "Breakfast each morning", "A taxi from the station"],
      }),
      f("short-text", "Any dietary needs for breakfast?", { key: "breakfast_needs" }),
      f("long-text", "Anything else that would make the stay easier?"),
    ],
    logic: [
      {
        name: "Offer early check-in to early arrivals",
        when: [{ q: "arrival_time", op: "is", value: "Before 3pm" }],
        action: "show",
        target: "early_check_in",
      },
      {
        name: "Offer the key safe to late arrivals",
        when: [{ q: "arrival_time", op: "is", value: "After 9pm" }],
        action: "show",
        target: "key_safe",
      },
      {
        name: "Ask about the occasion when there is one",
        when: [{ q: "reason", op: "is", value: "A special occasion" }],
        action: "show",
        target: "occasion",
      },
      {
        name: "Ask about breakfast needs when breakfast is wanted",
        when: [{ q: "extras", op: "is", value: "Breakfast each morning" }],
        action: "show",
        target: "breakfast_needs",
      },
    ],
    aiReply: {
      prompt: [
        "You are writing from [your guest house name] to a guest who has filled in the pre-arrival form.",
        "Thank them by first name and confirm the arrival date and rough arrival time they gave.",
        "Go through what they asked us to have ready and say we'll have it waiting; for parking or a taxi, say we'll confirm the details the day before.",
        "If they arrive after 9pm, say the key safe code comes by text on the day. Never put a code in this message.",
        "If it's a special occasion, mention it warmly in one line without promising anything extra.",
        "Keep it under 120 words, warm and plain, signed from the team.",
      ].join("\n"),
      delivery: "email",
      subject: "See you soon",
      knowledge: "Check-in from 3pm, check-out by 11am. [Add parking, breakfast times and directions here.]",
    },
  },
  {
    slug: "private-dining-enquiry",
    name: "Private Dining Enquiry",
    topic: "Hospitality",
    icon: "utensils",
    accent: "var(--red-200)",
    blurb: "Date, guests, menu and drinks for a private room, with an estimate worked out and a deposit to hold the date.",
    audience: "Restaurants and venues with a private room",
    welcome: {
      title: "Plan a private meal",
      message: "Three short pages, about three minutes.",
      button: "Start",
    },
    thanks: {
      title: "Thank you, the date is pencilled in",
      message: "We'll call within a working day to go through the details and confirm the date. If you paid a deposit and we can't host you then, we'll refund it in full.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Your email", { required: true }),
      f("phone", "A phone number", { help: "In case it's quicker to talk it through." }),
      page("The event"),
      f("date", "Which date are you thinking of?", { required: true }),
      f("single-choice", "Lunch or dinner?", { options: ["Lunch", "Dinner"] }),
      f("number", "How many guests?", {
        key: "guests",
        required: true,
        help: "Our private room seats 8 to 60.",
        validation: { min: 8, max: 60 },
      }),
      f("yes-no", "Would you like the whole restaurant to yourselves?", {
        key: "whole_venue",
        help: "For larger parties we can close to the public. We'll talk through the cost.",
      }),
      f("single-choice", "Which menu would you like?", {
        key: "menu",
        required: true,
        options: ["Set menu ($55 a head)", "Tasting menu ($85 a head)", "Sharing feast ($45 a head)", "Not sure yet"],
        scores: [55, 85, 45, 55],
      }),
      f("single-choice", "What's the occasion?", {
        options: ["A birthday", "A work dinner", "A wedding or engagement", "A celebration of life", "Something else"],
      }),
      page("The details"),
      f("single-choice", "How would you like to do drinks?", {
        key: "drinks",
        options: ["We'll order on the night", "Wine pairing ($35 a head)"],
        scores: [0, 35],
      }),
      f("multi-choice", "Any dietary needs in the group?", {
        key: "dietary",
        options: ["Vegetarian", "Vegan", "Gluten free", "Nut allergy", "Other allergies", "None that we know of"],
      }),
      f("long-text", "Tell us about the allergies", {
        key: "allergies",
        help: "How many guests, and how serious. The kitchen reads every one.",
      }),
      f("long-text", "Anything else we should know?"),
    ],
    logic: [
      {
        name: "Offer the whole restaurant to large parties",
        when: [{ q: "guests", op: "at-least", value: "40" }],
        action: "show",
        target: "whole_venue",
      },
      {
        name: "Ask about allergies when there are any",
        when: [{ q: "dietary", op: "any-of", value: "Nut allergy|Other allergies" }],
        action: "show",
        target: "allergies",
      },
    ],
    calc: [
      { name: "per_head", formula: "menu + drinks" },
      { name: "estimate", formula: "guests * per_head" },
      { name: "deposit", formula: "round(estimate * 0.2)" },
    ],
    payment: { currency: "usd", fromCalc: "deposit", label: "Deposit to hold the date (20% of the estimate)" },
  },
  {
    slug: "maintenance-request",
    name: "Tenant Maintenance Request",
    topic: "Real estate",
    icon: "wrench",
    accent: "var(--yellow-200)",
    blurb: "Repairs reported with a photo, an urgency and access details, with emergencies pointed to the phone.",
    audience: "Landlords, letting agents and property managers",
    welcome: {
      title: "Report a repair",
      message: "Three short pages, about two minutes. A photo helps us send the right person.",
      button: "Start",
    },
    thanks: {
      title: "Thank you, we've got it",
      message: "We'll be in touch within two working days to arrange a visit.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Your email", { required: true }),
      f("phone", "A phone number", { required: true }),
      f("address", "The property's address", { required: true }),
      page("The problem"),
      f("single-choice", "What needs fixing?", {
        key: "area",
        required: true,
        options: [
          "Plumbing or a leak",
          "Heating or hot water",
          "Electrics",
          "Doors, windows or locks",
          "Appliances",
          "Damp or mould",
          "Something else",
        ],
      }),
      f("single-choice", "How urgent is it?", {
        key: "urgency",
        required: true,
        options: [
          "An emergency: flooding, gas, no power or the home isn't secure",
          "Urgent: it needs fixing this week",
          "Routine: whenever someone can come",
        ],
      }),
      f("long-text", "Tell us what's happening", {
        key: "details",
        required: true,
        help: "What you've noticed, where it is and when it started.",
      }),
      f("file", "A photo of the problem", {
        key: "photo",
        help: "One or two photos help us send the right person.",
        accept: [".jpg", ".jpeg", ".png", ".heic"],
      }),
      page("Access"),
      f("yes-no", "Can we let ourselves in if you're out?", { key: "access" }),
      f("multi-choice", "When is someone usually home?", {
        key: "home_times",
        options: ["Weekday mornings", "Weekday afternoons", "Evenings", "Weekends"],
      }),
      f("short-text", "Anything the contractor should know before they arrive?", {
        help: "Pets, parking or the best way in.",
      }),
    ],
    endings: [
      {
        id: "emergency",
        name: "Emergency",
        title: "Please call us as well",
        message:
          "We've got your request. For an emergency, please also call the emergency number on your tenancy agreement so we can send someone today. If you smell gas, leave the property and call the gas emergency line first.",
      },
    ],
    logic: [
      {
        name: "Damp and mould need a photo",
        when: [{ q: "area", op: "is", value: "Damp or mould" }],
        action: "require",
        target: "photo",
      },
      {
        name: "Ask when someone is home if we can't let ourselves in",
        when: [{ q: "access", op: "is", value: "No" }],
        action: "show",
        target: "home_times",
      },
      {
        name: "Emergencies are told to call",
        when: [{ q: "urgency", op: "is", value: "An emergency: flooding, gas, no power or the home isn't secure" }],
        action: "ending",
        ending: "emergency",
      },
      {
        name: "The AI spots emergencies the tenant didn't mark",
        when: [
          {
            ai: "Does this describe an emergency, such as flooding, a gas smell, sparking, no heating in cold weather or a door that won't lock?",
            q: "details",
            fallback: false,
          },
        ],
        action: "ending",
        ending: "emergency",
      },
    ],
    aiClassify: true,
  },
  {
    slug: "demo-request",
    name: "Demo Request",
    topic: "Business",
    icon: "calendar-check",
    accent: "var(--blue-200)",
    blurb: "A demo request that scores each lead on role, team size and timing, and sends each to the right next step.",
    audience: "Software companies and sales teams",
    welcome: {
      title: "Book a demo",
      message: "Two short pages, about two minutes.",
      button: "Start",
    },
    thanks: {
      title: "Thanks, we'll be in touch",
      message: "Someone from the team will email you within a working day to arrange a demo.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Your work email", { required: true }),
      f("company", "Company", { required: true }),
      f("single-choice", "What's your role?", {
        key: "role",
        options: ["Founder or owner", "Head of a team", "Manager", "Individual contributor", "Student or researching"],
        scores: [3, 3, 2, 1, 0],
      }),
      page("Your team"),
      f("single-choice", "How many people work at the company?", {
        key: "company_size",
        options: ["Only me", "2 to 10", "11 to 50", "51 to 200", "Over 200"],
        scores: [0, 1, 2, 3, 3],
      }),
      f("single-choice", "When are you hoping to start?", {
        key: "timing",
        options: ["This month", "In the next three months", "Later this year", "Looking around for now"],
        scores: [3, 2, 1, 0],
      }),
      f("single-choice", "What do you use for this today?", {
        key: "current",
        options: ["Spreadsheets", "Another tool", "Something we built ourselves", "Nothing yet"],
      }),
      f("short-text", "Which tool?", { key: "current_tool" }),
      f("long-text", "What would you like to see in the demo?", {
        key: "goals",
        help: "The problem you're trying to solve, in a line or two.",
      }),
      f("dropdown", "How did you hear about us?", {
        options: ["A recommendation", "Search", "Social media", "An event", "Somewhere else"],
      }),
    ],
    calc: [{ name: "lead_score", formula: "role + company_size + timing" }],
    endings: [
      {
        id: "priority",
        name: "Ready to talk",
        title: "Let's find a time",
        message: "Thanks. Someone from the team will email you today with times for a call this week.",
      },
      {
        id: "early",
        name: "Still exploring",
        title: "Thanks for your interest",
        message: "We'll send you a recorded demo and a little reading to start with. When you'd like a live call, reply to that email.",
      },
    ],
    logic: [
      {
        name: "Ask which tool when they use another",
        when: [{ q: "current", op: "is", value: "Another tool" }],
        action: "show",
        target: "current_tool",
      },
      {
        name: "High scores go to a call this week",
        when: [{ calc: "lead_score", op: "at-least", value: "7" }],
        action: "ending",
        ending: "priority",
      },
      {
        name: "Low scores get the recorded demo",
        when: [{ calc: "lead_score", op: "at-most", value: "2" }],
        action: "ending",
        ending: "early",
      },
    ],
    aiReply: {
      prompt: [
        "You are writing from [your company name] to someone who has asked for a demo.",
        "Thank them by first name and mention their company.",
        "Read what they'd like to see and say, in two or three sentences, what the demo will show that speaks to it. Don't promise anything you aren't sure the product does.",
        "If they hope to start this month or in the next three months, say someone will send times for a call this week. If they're looking around for now, offer a recorded demo and say they can book a call whenever they like.",
        "Keep it under 130 words, plain and friendly, signed from the team.",
      ].join("\n"),
      delivery: "email",
      subject: "Your demo with [your company name]",
    },
  },
  {
    slug: "safety-training-check",
    name: "Workplace Safety Training Check",
    topic: "Education",
    icon: "shield-check",
    accent: "var(--green-200)",
    blurb: "A timed, marked check after safety training, with a pass mark, the right answers shown and a signature.",
    audience: "Employers, trainers and HR teams",
    welcome: {
      title: "Safety training check",
      message: "Seven questions on what the session covered, then a signature. You have 20 minutes.",
      button: "Begin",
    },
    thanks: {
      title: "Thank you for taking the check",
      message: "Your result is below. Your manager gets a copy for the training record.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Your work email", { required: true }),
      f("dropdown", "Your team", {
        options: ["Front of house", "Kitchen", "Warehouse", "Office", "Maintenance", "Somewhere else"],
      }),
      f("yes-no", "Have you been to the safety training session?", { key: "trained", required: true }),
      page("The check"),
      f("single-choice", "You discover a fire. What should you do first?", {
        required: true,
        options: ["Try to put it out", "Raise the alarm", "Finish what you're doing", "Find your manager"],
        answerKey: ["Raise the alarm"],
      }),
      f("single-choice", "Which extinguisher should never be used on an electrical fire?", {
        required: true,
        options: ["Water", "CO2", "Dry powder"],
        answerKey: ["Water"],
      }),
      f("yes-no", "Is it all right to prop a fire door open on a warm day?", {
        required: true,
        answerKey: ["No"],
      }),
      f("single-choice", "When you lift a heavy box, what should do most of the work?", {
        required: true,
        options: ["Your back", "Your arms", "Your legs", "Your shoulders"],
        answerKey: ["Your legs"],
      }),
      f("single-choice", "The cable on a kettle is frayed. What do you do?", {
        required: true,
        options: [
          "Keep using it carefully",
          "Wrap it in tape",
          "Stop using it, label it and report it",
          "Leave it for someone else",
        ],
        answerKey: ["Stop using it, label it and report it"],
      }),
      f("multi-choice", "Which of these should be reported, even if nobody was hurt?", {
        required: true,
        options: ["A near miss", "A minor cut", "A broken step", "A colleague arriving late"],
        answerKey: ["A near miss", "A minor cut", "A broken step"],
      }),
      f("single-choice", "Who is responsible for health and safety at work?", {
        required: true,
        options: ["Only managers", "Only the safety officer", "Everyone", "Only new starters"],
        answerKey: ["Everyone"],
      }),
      page("Sign-off"),
      f("scale", "How confident do you feel about what to do in an emergency?", {
        key: "confidence",
        scaleMin: 1,
        scaleMax: 5,
        scaleLabels: { start: "Not at all", end: "Very" },
      }),
      f("long-text", "What would help you feel more confident?", { key: "confidence_help" }),
      f("signature", "Sign to confirm you've completed the training", { required: true }),
    ],
    endings: [
      {
        id: "not-trained",
        name: "Not trained yet",
        title: "Come back after the session",
        message: "The check covers what the training session teaches, so it's best taken afterwards. Your manager has the dates for the next one.",
      },
    ],
    logic: [
      {
        name: "People who haven't had the training finish here",
        when: [{ q: "trained", op: "is", value: "No" }],
        action: "jump",
        ending: "not-trained",
      },
      {
        name: "Ask what would help when confidence is low",
        when: [{ q: "confidence", op: "at-most", value: "2" }],
        action: "show",
        target: "confidence_help",
      },
    ],
    quiz: { timeLimit: 20, passMark: 80, results: "instant", showAnswers: true, shuffleOptions: true },
  },
  {
    slug: "wedding-guest-form",
    name: "Wedding Guest Form",
    topic: "Personal",
    icon: "heart",
    accent: "var(--red-100)",
    blurb: "Who's coming, which parts of the day, meal choices and a song for the dance floor, with a note for the couple.",
    audience: "Couples planning a wedding",
    welcome: {
      title: "We'd love you to be there",
      message: "A few questions about the day, about two minutes.",
      button: "Reply",
    },
    thanks: {
      title: "Thank you",
      message: "We've got your reply. The details for the day will follow nearer the time.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Your email", { help: "So we can send the details for the day." }),
      f("single-choice", "Will you be joining us?", {
        key: "attending",
        required: true,
        options: ["Yes, I'll be there", "Sadly, I can't make it"],
      }),
      page("The day"),
      f("yes-no", "Are you bringing a guest?", { key: "plus_one", help: "Only if your invitation includes one." }),
      f("short-text", "Your guest's name", { key: "guest_name" }),
      f("multi-choice", "Which parts of the day will you come to?", {
        key: "parts",
        options: ["The ceremony", "The meal", "The evening party"],
      }),
      f("single-choice", "What would you like for the meal?", {
        key: "meal",
        options: ["The beef", "The fish", "The vegetarian option", "A children's meal"],
      }),
      f("short-text", "Any allergies or dietary needs?", { help: "For you and your guest." }),
      f("yes-no", "Would you like a seat on the coach back to town?"),
      f("short-text", "A song that will get you dancing"),
      page("A note for us"),
      f("long-text", "A message for the couple", { help: "Optional, but we'll read every one." }),
    ],
    logic: [
      {
        name: "Guests who can't come go straight to the note",
        when: [{ q: "attending", op: "is", value: "Sadly, I can't make it" }],
        action: "jump",
        target: "A note for us",
      },
      {
        name: "Ask for the guest's name",
        when: [{ q: "plus_one", op: "is", value: "Yes" }],
        action: "show",
        target: "guest_name",
      },
      {
        name: "Ask about the meal only if they're coming to it",
        when: [{ q: "parts", op: "is", value: "The meal" }],
        action: "show",
        target: "meal",
      },
    ],
  },
];
