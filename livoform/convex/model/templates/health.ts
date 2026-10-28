import type { BuiltinTemplate } from "../builtinTemplates";
import { f, page } from "../templateKit";

/**
 * Health and wellness: clinics, therapists, dentists, physios, vets, salons,
 * trainers and spas. Front-desk forms only. Livoform is not built for health
 * records, so none of these asks for a diagnosis, medication, history or
 * symptoms in detail; the practitioner goes through that in person.
 */

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const HEALTH_TEMPLATES: BuiltinTemplate[] = [
  {
    slug: "clinic-new-patient-registration",
    name: "Clinic New Patient Registration",
    topic: "Health",
    icon: "stethoscope",
    accent: "var(--blue-100)",
    blurb: "A new patient's details, how to reach them and the general reason for the visit, with a signature on your policies.",
    audience: "Clinics and medical practices",
    welcome: {
      title: "Register with the clinic",
      message: "Three short pages, about four minutes. There are no medical questions here: your clinician goes through those with you in person.",
      button: "Start",
    },
    thanks: {
      title: "Thank you, you're registered",
      message: "We'll be in touch within two working days to confirm and book your first appointment.",
    },
    blocks: [
      f("name", "Patient's full name", { required: true }),
      f("date", "Patient's date of birth", { required: true }),
      f("email", "Your email", { required: true }),
      f("phone", "Your phone number", { required: true }),
      f("address", "Home address"),
      f("yes-no", "Are you filling this in for someone else?", {
        key: "on_behalf",
        help: "For example a child, or someone you care for.",
      }),
      f("short-text", "Your name and how you're related to the patient", { key: "relationship" }),
      page("The visit"),
      f("single-choice", "What is the first visit mainly for?", {
        key: "reason",
        options: ["A general appointment", "A check-up or screening", "A follow-up from another clinic", "Vaccinations or travel advice", "Something else"],
        help: "The general reason is enough. Your clinician asks about the rest in person.",
      }),
      f("single-choice", "How would you like us to contact you?", {
        options: ["Phone call", "Text message", "Email"],
      }),
      f("yes-no", "Do you need an interpreter or any help with access?", { key: "access" }),
      f("short-text", "What would help?", {
        key: "access_help",
        help: "For example a language, step-free access or a longer appointment.",
      }),
      page("Policies"),
      f("yes-no", "Can we send you appointment reminders?"),
      f("signature", "Sign to agree to the clinic's privacy and cancellation policies", { required: true }),
    ],
    logic: [
      {
        name: "Ask who is filling it in only when it's for someone else",
        when: [{ q: "on_behalf", op: "is", value: "Yes" }],
        action: "show",
        target: "relationship",
      },
      {
        name: "Ask what would help only when help is needed",
        when: [{ q: "access", op: "is", value: "Yes" }],
        action: "show",
        target: "access_help",
      },
      {
        name: "Need the details when help is needed",
        when: [{ q: "access", op: "is", value: "Yes" }],
        action: "require",
        target: "access_help",
      },
    ],
    aiReply: {
      prompt:
        "You are writing from the reception team at [your clinic name] to a newly registered patient. Thank them by name, confirm how they asked to be contacted, and say we will be in touch within two working days to book the first appointment. If they asked for an interpreter or help with access, say we have noted it and will arrange it. Never comment on their health, never give medical advice, and do not guess at what the visit is about. Keep it under 120 words, warm and plain.",
      delivery: "email",
      subject: "Your registration with [your clinic name]",
      review: "always",
    },
  },
  {
    slug: "therapy-enquiry",
    name: "Therapy Enquiry",
    topic: "Health",
    icon: "message-circle",
    accent: "var(--green-100)",
    blurb: "A first enquiry for therapy or counselling: who it's for, how to meet and when, without asking anyone to explain why.",
    audience: "Therapists, counsellors and practices",
    welcome: {
      title: "Get in touch",
      message: "A few practical questions, about two minutes. You don't need to tell us why you're getting in touch: that's for a private conversation. If you need help urgently, please contact your local emergency services.",
      button: "Start",
    },
    thanks: {
      title: "Thank you for getting in touch",
      message: "We'll reply within two working days to arrange a short first call. If you need help urgently, please contact your local emergency services.",
    },
    blocks: [
      f("name", "Your name", { required: true, help: "A first name is fine." }),
      f("email", "Your email", { required: true }),
      f("phone", "Your phone number", { key: "phone" }),
      f("yes-no", "Is it all right to leave a voicemail on this number?", { key: "voicemail" }),
      f("single-choice", "Who is the therapy for?", {
        key: "who_for",
        options: ["Me", "Me and my partner", "My family", "My child or teenager"],
      }),
      f("number", "How old is your child?", { key: "child_age", validation: { min: 3, max: 18 } }),
      page("Meeting"),
      f("single-choice", "How would you like to meet?", {
        options: ["In person", "Online", "By phone", "No preference"],
      }),
      f("multi-choice", "Which times usually suit you?", {
        options: ["Weekday mornings", "Weekday afternoons", "Weekday evenings", "Weekends"],
      }),
      f("single-choice", "Would you prefer a particular kind of therapist?", {
        options: ["No preference", "A female therapist", "A male therapist"],
      }),
      f("single-choice", "How will sessions be paid for?", {
        options: ["I'll pay myself", "Through my employer or insurer", "Not sure yet"],
      }),
      f("long-text", "Anything practical we should know?", {
        help: "For example access needs or a language preference. Please don't share health details here; we'll talk those through privately.",
      }),
      f("yes-no", "Can we email you to arrange a first call?", { required: true }),
    ],
    logic: [
      {
        name: "Ask about voicemail only when there's a number",
        when: [{ q: "phone", op: "is-not-empty" }],
        action: "show",
        target: "voicemail",
      },
      {
        name: "Ask the child's age only for a child or teenager",
        when: [{ q: "who_for", op: "is", value: "My child or teenager" }],
        action: "show",
        target: "child_age",
      },
    ],
    aiReply: {
      prompt:
        "You are writing on behalf of [your practice name] to someone who has asked about therapy or counselling. Thank them for getting in touch and confirm the practical things they told us: who the therapy is for, how they'd like to meet and the times that suit. Offer a free 15-minute first call and say we will suggest a time within two working days. Never comment on why they might be getting in touch, never give advice, and do not ask about their health. End with: if you need help urgently, please contact [your local crisis line] or emergency services. Under 120 words, calm and kind.",
      delivery: "email",
      subject: "Your enquiry with [your practice name]",
      review: "always",
    },
  },
  {
    slug: "dental-new-patient",
    name: "Dental New Patient Form",
    topic: "Health",
    icon: "smile",
    accent: "var(--blue-100)",
    blurb: "A new dental patient's details, what they'd like to book, how they'll pay and when suits, with your policies signed.",
    audience: "Dental practices",
    welcome: {
      title: "Welcome to the practice",
      message: "Three short pages, about three minutes. Your dentist goes through your dental and medical history with you at the first visit.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll call within a working day to book you in.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("date", "Your date of birth", { required: true }),
      f("email", "Your email", { required: true }),
      f("phone", "Your phone number", { required: true }),
      f("yes-no", "Have you been to our practice before?", { key: "returning" }),
      f("short-text", "Roughly when were you last here?", { key: "last_visit", placeholder: "For example, two years ago" }),
      page("Your visit"),
      f("single-choice", "What would you like to book?", {
        key: "reason",
        options: ["A check-up", "A hygienist clean", "A problem with a tooth", "Cosmetic treatment", "Something else"],
      }),
      f("yes-no", "Are you in pain at the moment?", {
        key: "in_pain",
        help: "So we can find you an earlier slot. The dentist asks about it at the appointment.",
      }),
      f("yes-no", "Do you feel nervous about visiting the dentist?", {
        help: "Tell us and we'll book a longer, gentler first visit.",
      }),
      f("single-choice", "How would you like to pay for treatment?", {
        options: ["Privately", "Through a dental plan", "Through insurance", "Not sure yet"],
      }),
      page("Booking"),
      f("multi-choice", "Which days suit you?", { options: WEEKDAYS }),
      f("single-choice", "What time of day is best?", {
        options: ["Morning", "Lunchtime", "Afternoon", "After work"],
      }),
      f("signature", "Sign to agree to the practice's cancellation and privacy policies", { required: true }),
    ],
    logic: [
      {
        name: "Ask about the last visit only for returning patients",
        when: [{ q: "returning", op: "is", value: "Yes" }],
        action: "show",
        target: "last_visit",
      },
      {
        name: "Ask about pain only when there's a problem",
        when: [{ q: "reason", op: "is", value: "A problem with a tooth" }],
        action: "show",
        target: "in_pain",
      },
      {
        name: "People in pain are asked to phone",
        when: [{ q: "in_pain", op: "is", value: "Yes" }],
        action: "ending",
        ending: "pain",
      },
    ],
    endings: [
      {
        id: "pain",
        name: "In pain",
        title: "Please give us a call",
        message: "We keep emergency slots every day. Phone us on [your practice number] and we'll fit you in as soon as we can. We have your details, so the rest can wait.",
      },
    ],
  },
  {
    slug: "physio-chiro-booking",
    name: "Physiotherapy and Chiropractic Booking",
    topic: "Health",
    icon: "heart-pulse",
    accent: "var(--green-100)",
    blurb: "A booking request for physio, chiropractic or sports massage: the service, the area, how they're paying and when.",
    audience: "Physiotherapy and chiropractic clinics",
    welcome: {
      title: "Book an appointment",
      message: "Two short pages, about three minutes. Your practitioner asks about your health at the first appointment, not here.",
      button: "Start",
    },
    thanks: {
      title: "Request received",
      message: "We'll confirm your appointment by email within a working day.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Your email", { required: true }),
      f("phone", "Your phone number", { required: true }),
      f("single-choice", "Which service would you like?", {
        key: "service",
        options: ["Physiotherapy", "Chiropractic", "Sports massage", "Not sure, please advise"],
        required: true,
      }),
      f("single-choice", "Is this a first visit or a follow-up?", {
        key: "visit",
        options: ["First visit", "Follow-up"],
        required: true,
      }),
      f("single-choice", "Which area would you like looked at?", {
        key: "area",
        options: ["Back", "Neck and shoulders", "Hip or knee", "Ankle or foot", "Arm, wrist or hand", "Somewhere else"],
        help: "The area is enough. Your practitioner asks about the rest in person.",
      }),
      f("single-choice", "How are you paying?", {
        key: "paying",
        options: ["Paying myself", "Health insurance", "Referred by my employer"],
      }),
      f("short-text", "Who is your insurer?", {
        key: "insurer",
        help: "We'll take the policy details when you arrive.",
      }),
      page("When"),
      f("multi-choice", "Which days suit you?", { options: WEEKDAYS }),
      f("single-choice", "What time of day?", { options: ["Early morning", "Daytime", "Evening"] }),
      f("yes-no", "Would you see whoever has the first free slot?"),
      f("signature", "Sign to agree to the clinic's cancellation policy", { required: true }),
    ],
    logic: [
      {
        name: "Follow-ups skip the area question",
        when: [{ q: "visit", op: "is", value: "Follow-up" }],
        action: "hide",
        target: "area",
      },
      {
        name: "Ask for the insurer only for insured patients",
        when: [{ q: "paying", op: "is", value: "Health insurance" }],
        action: "show",
        target: "insurer",
      },
    ],
    aiReply: {
      prompt:
        "You are writing from the front desk at [your clinic name] to someone who has asked for an appointment. Thank them, confirm the service, whether it's a first visit or a follow-up, and the days and times they picked. If they're paying through insurance, remind them to bring their policy details. If they weren't sure which service they need, say a practitioner will call to help them choose. Never give advice about their condition or suggest exercises. Under 120 words, friendly and plain.",
      delivery: "email",
      subject: "Your appointment request",
      review: "always",
    },
  },
  {
    slug: "vet-new-client",
    name: "Vet New Client and Pet Registration",
    topic: "Health",
    icon: "paw-print",
    accent: "var(--yellow-100)",
    blurb: "A new client's details and their pet's: name, kind, breed, age, microchip and their previous vet, with records to upload.",
    audience: "Veterinary practices",
    welcome: {
      title: "Register with us",
      message: "Three short pages about you and your pet, about four minutes.",
      button: "Start",
    },
    thanks: {
      title: "Welcome to the practice",
      message: "Your pet is registered. We'll be in touch to book a first check if you'd like one.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Your email", { required: true }),
      f("phone", "Your phone number", { required: true }),
      page("Your pet"),
      f("short-text", "Your pet's name", { required: true }),
      f("single-choice", "What kind of animal are they?", {
        key: "species",
        options: ["Dog", "Cat", "Rabbit", "Small pet", "Bird", "Reptile", "Something else"],
        required: true,
      }),
      f("short-text", "Breed", { placeholder: "Or a best guess" }),
      f("date", "Date of birth", { help: "A rough date is fine." }),
      f("yes-no", "Are they neutered?", { key: "neutered" }),
      f("yes-no", "Are they microchipped?"),
      page("Their records"),
      f("yes-no", "Have they been registered with another vet?", { key: "previous" }),
      f("short-text", "Which practice?", { key: "previous_vet", help: "We'll ask them for your pet's records." }),
      f("file", "Vaccination record", { key: "vaccinations", help: "A photo of the card is fine." }),
      f("yes-no", "Would you like to hear about our pet health plan?"),
      f("signature", "Sign to agree to the practice's terms and to us asking your previous vet for records", { required: true }),
    ],
    logic: [
      {
        name: "Skip neutering for birds and reptiles",
        when: [{ q: "species", op: "any-of", value: "Bird|Reptile" }],
        action: "hide",
        target: "neutered",
      },
      {
        name: "Ask for the previous practice only when there is one",
        when: [{ q: "previous", op: "is", value: "Yes" }],
        action: "show",
        target: "previous_vet",
      },
      {
        name: "Ask for the vaccination record only when there is one",
        when: [{ q: "previous", op: "is", value: "Yes" }],
        action: "show",
        target: "vaccinations",
      },
    ],
    aiReply: {
      prompt:
        "You are writing from [your practice name] to a new client who has registered their pet. Use the pet's name and kind of animal. Thank them, confirm the registration, and if they named a previous vet, say we will ask that practice for the records. If they'd like to hear about the pet health plan, give a one-line summary from the notes below and say we'll send the details. Offer a first health check and say how to book it. Under 120 words, warm and a little cheerful.",
      delivery: "both",
      subject: "Welcome to [your practice name]",
      knowledge: "[A line or two on your pet health plan and how to book a first check.]",
      review: "unsure",
    },
  },
  {
    slug: "vet-appointment-request",
    name: "Vet Appointment Request",
    topic: "Health",
    icon: "calendar-check",
    accent: "var(--yellow-200)",
    blurb: "An appointment request for a pet: what it's for, a short description if they're unwell, and the day and time that suit.",
    audience: "Veterinary practices",
    welcome: {
      title: "Book an appointment",
      message: "Two short pages, about two minutes. If it's an emergency, please phone us now instead.",
      button: "Start",
    },
    thanks: {
      title: "Request received",
      message: "We'll call or email to confirm a time, usually the same working day.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("phone", "Your phone number", { required: true }),
      f("email", "Your email", { required: true }),
      f("short-text", "Your pet's name", { required: true }),
      f("single-choice", "What kind of animal are they?", { options: ["Dog", "Cat", "Rabbit", "Something else"] }),
      f("yes-no", "Are they already registered with us?"),
      f("single-choice", "What is the appointment for?", {
        key: "reason",
        options: ["Vaccination or booster", "Yearly health check", "Nail clip or another small job", "Unwell or injured", "Neutering consultation", "Something else"],
        required: true,
      }),
      f("yes-no", "Do you think it's an emergency?", {
        key: "emergency",
        help: "If it is, please phone us now on [your practice number] rather than waiting for a reply.",
      }),
      f("long-text", "Tell us briefly what's going on", {
        key: "details",
        help: "What you've noticed and since when, in a line or two.",
      }),
      page("When"),
      f("date", "Which day would you prefer?"),
      f("single-choice", "What time of day?", { options: ["Morning", "Afternoon", "Evening"] }),
      f("yes-no", "If that day is full, can we offer the first free slot?"),
    ],
    logic: [
      {
        name: "Ask about an emergency only for an unwell pet",
        when: [{ q: "reason", op: "is", value: "Unwell or injured" }],
        action: "show",
        target: "emergency",
      },
      {
        name: "Ask what's going on only for an unwell pet",
        when: [{ q: "reason", op: "is", value: "Unwell or injured" }],
        action: "show",
        target: "details",
      },
      {
        name: "Emergencies are asked to phone",
        when: [
          { q: "emergency", op: "is", value: "Yes" },
          { ai: "Does this sound like it needs a vet today?", q: "details", fallback: false },
        ],
        join: "or",
        action: "ending",
        ending: "emergency",
      },
    ],
    endings: [
      {
        id: "emergency",
        name: "Emergency",
        title: "Please phone us now",
        message: "This sounds like it can't wait. Call us on [your practice number], or out of hours on [your out-of-hours number]. We have your details already.",
      },
    ],
    aiReply: {
      prompt:
        "You are writing from the reception team at [your practice name] to a pet owner who has asked for an appointment. Use the pet's name. Confirm what the appointment is for and the day and time they'd like, and say we'll be in touch to confirm a slot. If the pet is unwell, do not guess at a cause or suggest treatment; say a vet or nurse will look at their note, and that if things get worse they should phone [your practice number] straight away. Under 120 words, kind and calm.",
      delivery: "email",
      subject: "Your appointment request for your pet",
      review: "always",
    },
    aiClassify: true,
  },
  {
    slug: "salon-barber-appointment",
    name: "Salon and Barber Appointment",
    topic: "Wellness",
    icon: "scissors",
    accent: "var(--red-100)",
    blurb: "A hair or barber booking: the services, who they'd like to see, a photo of the look, the day and a deposit.",
    audience: "Hair salons and barbers",
    welcome: {
      title: "Book an appointment",
      message: "Two short pages, about two minutes.",
      button: "Start",
    },
    thanks: {
      title: "You're pencilled in",
      message: "We'll confirm your time by text or email within the day.",
    },
    blocks: [
      f("multi-choice", "Which services would you like?", {
        key: "services",
        options: ["Cut and finish", "Men's cut", "Beard trim", "Colour", "Highlights", "Blow-dry"],
        scores: [45, 25, 15, 70, 90, 30],
        validation: { minPicks: 1 },
        required: true,
      }),
      f("single-choice", "Who would you like to see?", {
        key: "stylist",
        options: ["Whoever is free", "A senior stylist", "Someone in particular"],
      }),
      f("short-text", "Who would you like?", { key: "stylist_name" }),
      f("yes-no", "Is this your first visit?"),
      f("yes-no", "Have you had a patch test with us in the last six months?", {
        key: "patch_test",
        help: "Colour needs a quick skin test 48 hours before. If not, we'll book one for you.",
      }),
      f("file", "A photo of the look you're after", { help: "Optional, but it helps." }),
      page("When and who"),
      f("date", "Which day?", { required: true }),
      f("single-choice", "What time suits you?", {
        options: ["Morning", "Lunchtime", "Afternoon", "Evening"],
      }),
      f("name", "Your name", { required: true }),
      f("phone", "Your phone number", { required: true }),
      f("email", "Your email", { required: true }),
      f("long-text", "Anything else we should know?", { placeholder: "Hair length, how long since your last cut, a time you can't do" }),
    ],
    logic: [
      {
        name: "Ask which stylist only when they want someone in particular",
        when: [{ q: "stylist", op: "is", value: "Someone in particular" }],
        action: "show",
        target: "stylist_name",
      },
      {
        name: "Ask about a patch test only for colour",
        when: [{ q: "services", op: "any-of", value: "Colour|Highlights" }],
        action: "show",
        target: "patch_test",
      },
    ],
    calc: [
      { name: "estimate", formula: "services" },
      { name: "deposit", formula: "round(estimate * 0.2)" },
    ],
    payment: { currency: "usd", fromCalc: "deposit", label: "Booking deposit" },
  },
  {
    slug: "personal-training-consultation",
    name: "Personal Training Consultation",
    topic: "Wellness",
    icon: "dumbbell",
    accent: "var(--green-200)",
    blurb: "A first consultation for personal training: goals, how active they are now, a package if they want one, and when they can train.",
    audience: "Personal trainers and gyms",
    welcome: {
      title: "Let's get you started",
      message: "Two short pages, about three minutes. Your trainer goes through a health check with you in person before the first session.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "Your trainer will be in touch within two working days to book the consultation.",
    },
    blocks: [
      f("name", "Your name", { required: true }),
      f("email", "Your email", { required: true }),
      f("phone", "Your phone number"),
      f("multi-choice", "What are you working towards?", {
        options: ["Lose weight", "Get stronger", "Build fitness", "Train for an event", "Move with less stiffness", "Feel more at home in the gym"],
        required: true,
      }),
      f("single-choice", "How active are you at the moment?", {
        options: ["Not very", "A few times a month", "Once or twice a week", "Three times a week or more"],
      }),
      f("short-text", "What's the event, and when?", { key: "event", placeholder: "For example, a half marathon in April" }),
      page("Training"),
      f("single-choice", "Which package would you like?", {
        key: "package",
        options: ["The free consultation for now", "5 sessions", "10 sessions", "20 sessions"],
        scores: [0, 250, 450, 850],
        required: true,
      }),
      f("yes-no", "Would you like a nutrition plan with it?", { key: "nutrition", scores: [60, 0] }),
      f("single-choice", "Where would you like to train?", {
        options: ["At our gym", "Outdoors", "At home", "Online"],
      }),
      f("multi-choice", "When could you train?", {
        options: ["Early mornings", "Daytime", "Evenings", "Weekends"],
      }),
      f("date", "When would you like to start?"),
    ],
    logic: [
      {
        name: "Ask about the event only for event training",
        when: [{ q: "What are you working towards?", op: "any-of", value: "Train for an event" }],
        action: "show",
        target: "event",
      },
      {
        name: "No nutrition plan offer with the free consultation",
        when: [{ q: "package", op: "is", value: "The free consultation for now" }],
        action: "hide",
        target: "nutrition",
      },
    ],
    calc: [
      { name: "total", formula: "package + nutrition" },
      { name: "deposit", formula: "round(total * 0.25)" },
    ],
    payment: { currency: "usd", fromCalc: "deposit", label: "Package deposit" },
    aiReply: {
      prompt:
        "You are a personal trainer at [your gym or business name] writing to someone who has asked for a consultation. Thank them by name, reflect their goals back in a sentence, and say where and when they'd like to train. If they chose a package, confirm it and its total, and say the deposit holds their place. Say you'll go through a short health check together before the first session. Do not give exercise, diet or medical advice in this message. Under 130 words, encouraging and plain, no hype.",
      delivery: "email",
      subject: "Your personal training consultation",
      review: "always",
    },
  },
  {
    slug: "massage-spa-booking",
    name: "Massage and Spa Booking",
    topic: "Wellness",
    icon: "flower-2",
    accent: "var(--green-100)",
    blurb: "A spa or massage booking: treatments, how many guests, preferences, the day and a deposit worked out from the total.",
    audience: "Spas, massage therapists and day spas",
    welcome: {
      title: "Book a treatment",
      message: "Two short pages, about three minutes.",
      button: "Start",
    },
    thanks: {
      title: "Your booking is in",
      message: "We'll confirm your time by email. Please arrive ten minutes early so you can settle in.",
    },
    blocks: [
      f("multi-choice", "Which treatments would you like?", {
        key: "treatments",
        options: ["Swedish massage (60 min)", "Deep tissue massage (60 min)", "Hot stone massage (75 min)", "Facial (60 min)", "Body scrub (45 min)", "Day spa access"],
        scores: [80, 90, 105, 85, 60, 45],
        validation: { minPicks: 1 },
        required: true,
      }),
      f("number", "How many people are coming?", {
        key: "guests",
        validation: { min: 1, max: 6 },
        required: true,
      }),
      f("single-choice", "Would you prefer a particular therapist?", {
        options: ["No preference", "A female therapist", "A male therapist"],
      }),
      f("single-choice", "What pressure do you usually like?", {
        options: ["Light", "Medium", "Firm", "Not sure"],
        help: "Your therapist checks anything they need to know in private before the treatment.",
      }),
      f("yes-no", "Is it a gift or a special occasion?", { key: "occasion" }),
      f("short-text", "What's the occasion?", { key: "occasion_name" }),
      page("When and who"),
      f("date", "Which day?", { required: true }),
      f("time", "What time would you like to start?"),
      f("name", "Your name", { required: true }),
      f("email", "Your email", { required: true }),
      f("phone", "Your phone number", { required: true }),
      f("signature", "Sign to agree to our booking and cancellation terms", { required: true }),
    ],
    logic: [
      {
        name: "Ask about the occasion only when there is one",
        when: [{ q: "occasion", op: "is", value: "Yes" }],
        action: "show",
        target: "occasion_name",
      },
    ],
    calc: [
      { name: "total", formula: "treatments * guests" },
      { name: "deposit", formula: "round(total * 0.3)" },
    ],
    payment: { currency: "usd", fromCalc: "deposit", label: "Booking deposit" },
    aiReply: {
      prompt:
        "You are writing from [your spa name] to someone who has booked treatments. Thank them by name and confirm the treatments, the number of guests, the day and the time they asked for. If it's an occasion, mention it warmly in a line. Remind them to arrive ten minutes early, and give the cancellation terms from the notes below. Do not comment on their health or suggest treatments for any condition. Under 120 words, calm and welcoming.",
      delivery: "email",
      subject: "Your booking at [your spa name]",
      knowledge: "[Your cancellation terms, what to bring and parking.]",
      review: "always",
    },
  },
  {
    slug: "yoga-retreat-booking",
    name: "Yoga Retreat Booking",
    topic: "Wellness",
    icon: "leaf",
    accent: "var(--green-200)",
    blurb: "A place on a yoga retreat: which one, how many, the room, food preferences and a transfer, with a deposit per place.",
    audience: "Yoga teachers and retreat organisers",
    welcome: {
      title: "Book your retreat",
      message: "Two short pages, about four minutes.",
      button: "Start",
    },
    thanks: {
      title: "Your place is held",
      message: "We'll email a confirmation and a packing list. The balance is due six weeks before the retreat.",
    },
    blocks: [
      f("single-choice", "Which retreat?", {
        key: "retreat",
        options: ["Spring weekend (3 nights)", "Summer week (7 nights)", "Autumn weekend (3 nights)"],
        scores: [450, 1050, 450],
        required: true,
      }),
      f("number", "How many places would you like?", {
        key: "places",
        validation: { min: 1, max: 4 },
        required: true,
      }),
      f("single-choice", "Which room?", {
        key: "room",
        options: ["Shared twin room", "Private room", "Private room for two"],
        scores: [0, 200, 100],
        help: "The price per person on top of the retreat.",
      }),
      f("single-choice", "How much yoga have you done?", {
        options: ["New to yoga", "Some experience", "I practise regularly"],
      }),
      f("multi-choice", "Any food preferences?", {
        options: ["Vegetarian is fine", "Vegan", "Gluten-free", "Dairy-free", "Nut-free"],
      }),
      f("yes-no", "Would you like the airport transfer?", { key: "transfer", scores: [40, 0] }),
      page("Your details"),
      f("name", "Your name", { required: true }),
      f("email", "Your email", { required: true }),
      f("phone", "Your phone number", { required: true }),
      f("long-text", "Names of the others in your group", { key: "others" }),
      f("name", "Emergency contact's name"),
      f("phone", "Emergency contact's phone"),
      f("signature", "Sign to agree to the retreat's booking terms", { required: true }),
    ],
    logic: [
      {
        name: "Ask for the others' names only for a group",
        when: [{ q: "places", op: "at-least", value: "2" }],
        action: "show",
        target: "others",
      },
      {
        name: "A room for two needs two places",
        when: [{ q: "places", op: "at-most", value: "1" }],
        action: "hide-options",
        target: "room",
        options: ["Private room for two"],
      },
    ],
    calc: [
      { name: "per_person", formula: "retreat + room + transfer" },
      { name: "total", formula: "per_person * places" },
    ],
    payment: {
      currency: "usd",
      amount: 15000,
      label: "Deposit per place",
      quantity: { from: "question", q: "places", max: 4 },
    },
    aiReply: {
      prompt:
        "You are the organiser of [your retreat name] writing to someone who has booked. Thank them by name, confirm the retreat, the number of places, the room and the total from the calculation, and say the deposit is received and the balance is due six weeks before. If they're new to yoga, reassure them in a line that every session has options for beginners. Answer only from the notes below about travel and what to bring. Under 140 words, warm and unhurried.",
      delivery: "email",
      subject: "Your place on [your retreat name]",
      knowledge: "[Dates, the venue, how to get there, what to bring, the balance and cancellation terms.]",
      review: "unsure",
    },
  },
];
