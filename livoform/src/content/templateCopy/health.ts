import { fromApp } from "../moreTemplates";
import type { FormTemplate } from "../templates";

const NOT_RECORDS = {
  q: "Can I use it for medical history or health records?",
  a: "No. Livoform isn't built for medical or health records and doesn't offer HIPAA compliance, so this template stays at the front desk: details, the general reason for a visit and booking. Your practitioner goes through the rest in person.",
};

export const HEALTH_COPY: FormTemplate[] = [
  fromApp("clinic-new-patient-registration", {
    category: "Health and wellness",
    meta: "A free clinic registration template: a new patient's details, the general reason for the visit, access needs and a signature on your policies.",
    lead: "Details, contact preferences, the general reason for a first visit and a signature on your policies, over three short pages. It only asks who is filling it in when it's for someone else, and only asks what would help when someone needs an interpreter or access support. A welcome email is written and ready, held for a person to check; it switches on with {plan:ai.reply}.",
    who: [
      "Clinics and medical practices taking on new patients, who want the front-desk details in before the first call.",
      "It deliberately leaves out medical questions. Those belong in your clinical system, asked by your clinician.",
    ],
    faqs: [
      NOT_RECORDS,
      { q: "Can a parent or carer fill it in?", a: "Yes. One question asks whether it's for someone else, and only then asks for their name and how they're related." },
      { q: "Does the AI reply send itself?", a: "No. On {plan:ai.reply} the welcome email is drafted for each patient, and this template holds every one for a person on your team to read and approve first." },
    ],
    features: ["logic", "ai-replies", "security"],
  }),
  fromApp("therapy-enquiry", {
    category: "Health and wellness",
    meta: "A free therapy enquiry template: who it's for, how and when to meet, and consent to be contacted, without asking anyone to explain why.",
    lead: "A first enquiry for therapists and counsellors that keeps to the practical: who the therapy is for, how to meet, which times suit and how sessions will be paid for. It asks about voicemail only when someone leaves a number, and a child's age only when the therapy is for a child. On {plan:ai.reply}, a calm first reply offering a short call is written and ready, and waits for you to check it before it goes.",
    who: [
      "Therapists, counsellors and small practices who want enquiries in one place without asking people to put anything personal in a form.",
      "The welcome and thank-you screens point anyone who needs urgent help to emergency services.",
    ],
    faqs: [
      { q: "Can I ask why someone wants therapy?", a: "We'd advise against it. Livoform isn't built for health records and doesn't offer HIPAA compliance, so this template leaves mental-health details for a private first conversation." },
      { q: "Will the AI reply say anything about their situation?", a: "Its instructions tell it not to comment on why someone is getting in touch or give advice, and every reply waits for you to approve it. It switches on with {plan:ai.reply}." },
      { q: "Can I keep the form private?", a: "Yes. Share it by link only, or password-protect it, and responses are visible only to the people on your team you choose." },
    ],
    features: ["logic", "ai-replies", "security"],
  }),
  fromApp("dental-new-patient", {
    category: "Health and wellness",
    meta: "A free dental new patient template: details, what they'd like to book, how they'll pay, which days suit and a signature on your policies.",
    lead: "Details, what they'd like to book, payment and the days that suit, across three short pages. It asks returning patients when they were last in, and asks about pain only when someone has a problem with a tooth. On {plan:logic.advanced}, anyone in pain goes to a separate ending that asks them to phone, so they aren't left waiting for a callback.",
    who: [
      "Dental practices taking on new patients, from general practices to cosmetic clinics.",
      "Medical and dental history stay out of the form, for the dentist to go through at the first visit.",
    ],
    faqs: [
      NOT_RECORDS,
      { q: "What happens when someone is in pain?", a: "On {plan:logic.advanced}, an ending tells them to phone your emergency line, and their details are saved either way. On Free, the question is still asked, so you'll see it in their response." },
      { q: "Can patients sign the policies?", a: "Yes. The signature question lets them sign with a finger or a mouse, and it's kept with their response." },
    ],
    features: ["logic", "notifications"],
  }),
  fromApp("physio-chiro-booking", {
    category: "Health and wellness",
    meta: "A free physiotherapy and chiropractic booking template: the service, first visit or follow-up, the area, how they're paying and when suits.",
    lead: "The service, whether it's a first visit, the area to look at, how they're paying and the days that suit. Follow-ups skip the area question, and the insurer is asked for only when someone is paying through insurance. On {plan:ai.reply}, a confirmation email is written and ready, and a person checks each one before it goes.",
    who: [
      "Physiotherapy, chiropractic and sports massage clinics taking bookings from their website.",
      "It asks for the area only, from a short list, and leaves the clinical questions for the first appointment.",
    ],
    faqs: [
      NOT_RECORDS,
      { q: "Can it take insurance details?", a: "It asks for the insurer's name only. Policy details are best taken at the appointment, not in a form." },
    ],
    features: ["logic", "ai-replies"],
  }),
  fromApp("vet-new-client", {
    category: "Health and wellness",
    meta: "A free vet registration template: a new client's details and their pet's name, kind, breed, age, microchip, previous vet and vaccination record.",
    lead: "Three short pages: you, your pet, and their records. Neutering isn't asked for birds and reptiles, and the previous practice and vaccination upload appear only when the pet has been with another vet. On {plan:ai.reply}, a welcome note using the pet's name is written and ready.",
    who: [
      "Veterinary practices registering new clients and their animals, from first puppies to rescue cats.",
      "Add your pet health plan to the AI reply's notes and it mentions it to everyone who asks.",
    ],
    faqs: [
      { q: "Can owners upload vaccination cards?", a: "Yes. A photo of the card is fine, up to 20 MB on Free, 150 MB on {plan:core} and 250 MB on Business." },
      { q: "Can one owner register several pets?", a: "Each response covers one pet. Owners can fill it in again for the next one." },
    ],
    features: ["logic", "file-uploads", "ai-replies"],
  }),
  fromApp("vet-appointment-request", {
    category: "Health and wellness",
    meta: "A free vet appointment request template: the pet, what the appointment is for, a short note if they're unwell, and the day and time that suit.",
    lead: "The pet, the reason for the visit and the day that suits. Only an unwell or injured pet brings up the emergency question and a short note. On {plan:logic.advanced}, an emergency{core:, and on {plan:logic.ai} a note|, or a note} the AI reads as needing a vet today, goes to an ending that asks the owner to phone now{core:. On {plan:ai.insights},|, and} AI insights flag the urgent ones in your inbox.",
    who: [
      "Veterinary practices taking routine appointment requests online, while making sure urgent cases still pick up the phone.",
    ],
    faqs: [
      { q: "Does the AI decide what counts as an emergency?", a: "It adds a second check on {plan:logic.ai}. If the owner says yes to the emergency question, they're sent to phone you whatever the AI thinks; the AI only catches notes that sound urgent when the owner said no." },
      { q: "Does the reply give medical advice about the pet?", a: "No. Its instructions tell it not to guess at a cause or suggest treatment, and every reply waits for your team to approve it." },
    ],
    features: ["logic", "ai-replies", "insights"],
  }),
  fromApp("salon-barber-appointment", {
    category: "Health and wellness",
    meta: "A free salon and barber booking template: services, stylist, a photo of the look, the day and time, and a deposit worked out from the services.",
    lead: "Services, who they'd like to see, a photo of the look and the day that suits. It asks which stylist only when they want someone in particular, and asks about a patch test only for colour and highlights. On {plan:payments}, it adds up the services and takes a 20% deposit through your own Stripe account.",
    who: [
      "Hair salons and barbers who want bookings with the details in, and fewer no-shows.",
      "Change the prices on each service to your own and the deposit follows.",
    ],
    faqs: [
      { q: "Does Livoform take a cut of the deposit?", a: "No. Payments go to your own Stripe account, and Livoform takes nothing. Payments are on {plan:payments}." },
      { q: "Can I change the deposit?", a: "Yes. The deposit is a calculation, so you can make it a different share of the total or a fixed amount." },
    ],
    features: ["logic", "payments", "calculations"],
  }),
  fromApp("personal-training-consultation", {
    category: "Health and wellness",
    meta: "A free personal training consultation template: goals, how active someone is, a session package with a deposit, and when they can train.",
    lead: "Goals, how active they are now, a package and when they can train. It asks about the event only for event training, and leaves the nutrition plan out of the free consultation. On {plan:payments}, it works out the package total, takes a 25% deposit through your own Stripe account{core:, and on {plan:ai.reply} it|, and} drafts a reply you approve before it goes.",
    who: [
      "Personal trainers and gyms booking first consultations and selling session packages.",
      "The health check stays where it belongs: in person, with the trainer, before the first session.",
    ],
    faqs: [
      { q: "Can I ask a health questionnaire?", a: "Livoform isn't built for health records and doesn't offer HIPAA compliance, so this template leaves the health check for the first session in person." },
      { q: "What if someone only wants the free consultation?", a: "The package comes to zero, so there's nothing to pay and the form finishes as normal. Payments, when they're due, go to your own Stripe account on {plan:payments}." },
    ],
    features: ["calculations", "payments", "ai-replies"],
  }),
  fromApp("massage-spa-booking", {
    category: "Health and wellness",
    meta: "A free massage and spa booking template: treatments, guests, therapist and pressure preferences, the day, and a deposit on the total.",
    lead: "Treatments, how many guests, preferences, the day and a signature on your terms. It asks about the occasion only when there is one. On {plan:payments}, it multiplies the treatments by the guests and takes a 30% deposit through your own Stripe account{core:, and on {plan:ai.reply} a confirmation is drafted for you to approve|, with a confirmation drafted for you to approve}.",
    who: [
      "Spas, day spas and massage therapists taking bookings online, including gift bookings for two or more.",
    ],
    faqs: [
      { q: "Can I ask about health conditions before a massage?", a: "Livoform isn't built for health records and doesn't offer HIPAA compliance, so this template leaves that to your therapist, in private, before the treatment." },
      { q: "Does Livoform take a cut of the deposit?", a: "No. Payments go straight to your own Stripe account. Payments and calculations are on {plan:payments}." },
    ],
    features: ["calculations", "payments", "ai-replies"],
  }),
  fromApp("yoga-retreat-booking", {
    category: "Health and wellness",
    meta: "A free yoga retreat booking template: the retreat, places, room, food preferences and transfer, with a deposit taken for each place.",
    lead: "The retreat, places, room, food preferences, a transfer and an emergency contact. It asks for the others' names only for a group. On {plan:payments}, a room for two is hidden when someone books one place, the total per person and for the group is worked out, and a deposit is taken for each place through your own Stripe account.",
    who: [
      "Yoga teachers and retreat organisers filling weekends and weeks away.",
      "Add your venue, travel and packing notes to the AI reply and it answers from them in each confirmation.",
    ],
    faqs: [
      { q: "Does Livoform take a cut of the deposits?", a: "No. Deposits go to your own Stripe account, and Livoform takes nothing. Payments are on {plan:payments}." },
      { q: "Can people pay the balance later?", a: "The form takes the deposit. Send the balance as a Stripe invoice, or share a second form with a fixed payment, nearer the time." },
    ],
    features: ["payments", "calculations", "logic"],
  }),
];
