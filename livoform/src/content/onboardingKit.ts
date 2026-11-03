/**
 * The client onboarding kit (/resources/client-onboarding-kit): the agency
 * templates in the order a client project meets them, when to send each and
 * what to do with what comes back. Every slug is a real template; the kit's
 * test checks they stay that way. No plan names: the kit is free to use and
 * the advice holds whatever tool someone uses.
 */

export const KIT_PATH = "/resources/client-onboarding-kit";
export const KIT_NAME = "Client onboarding kit";
/** When the kit's content last changed, for the sitemap. */
export const KIT_UPDATED = "2026-11-03";

export type KitStage = {
  /** The anchor on the page. */
  id: string;
  stage: string;
  /** When in the project to send it. */
  when: string;
  /** The templates for this stage, the main one first. */
  slugs: string[];
  /** What is true once the stage is done, for the one-page checklist. */
  done: string;
  body: string;
  tips: string[];
};

export const KIT_STAGES: KitStage[] = [
  {
    id: "inquiry",
    stage: "Inquiry",
    when: "When someone first gets in touch",
    slugs: ["lead-qualification"],
    done: "You know whether a call is worth booking",
    body: "Swap \"get in touch\" for eight questions: the problem, the kind of work, the timeline, a budget range and who else decides. You learn whether a call is worth booking before you spend an hour on one.",
    tips: [
      "Ask for a budget range, not a number. People answer ranges honestly.",
      "Reply within a working day. At this stage speed wins more work than anything you say.",
      "Say no quickly and kindly to what does not fit, and point them somewhere useful.",
    ],
  },
  {
    id: "discovery",
    stage: "Discovery and scoping",
    when: "After a promising first call, before the proposal",
    slugs: ["project-discovery", "website-questionnaire"],
    done: "A proposal priced from written scope, with its assumptions listed",
    body: "Project discovery gathers goals, how success will be measured, who signs off and the budget, for any kind of project. For a website, send the website questionnaire as well or instead: pages, copy, images, platform and who owns the site after launch are the answers that decide what a build costs.",
    tips: [
      "Send it straight after the call, while the conversation is fresh.",
      "Quote from the written answers, not from memory of the call.",
      "Every undecided answer becomes a written assumption in the proposal.",
    ],
  },
  {
    id: "onboarding",
    stage: "Onboarding",
    when: "The day the proposal is signed",
    slugs: ["client-onboarding"],
    done: "Answers in, gaps chased once, kickoff call booked",
    body: "The main contact, what you are building, what is already fixed, files to read first, the budget, the live date and who signs off. Book the kickoff call once the answers are in, and open it by playing them back.",
    tips: [
      "Send it with the contract and the deposit invoice, so it reads as the first step of the project.",
      "Returning clients skip the brand questions, so it stays short for them.",
      "Chase gaps in one message, not three.",
    ],
  },
  {
    id: "branding",
    stage: "Branding",
    when: "At the start of an identity, refresh or rebrand",
    slugs: ["branding-questionnaire"],
    done: "A one-page brand brief, approved",
    body: "The business, its audience, what is not working, who else does it well, the words the brand should feel like, what they dislike and what to deliver. Turn the answers into a one-page brand brief, and get it approved before the first sketch.",
    tips: [
      "Keep three of the words they chose, and write what each does not mean.",
      "Read their dislikes as carefully as their likes.",
      "A brand-new business skips the questions about the current brand.",
    ],
  },
  {
    id: "brief",
    stage: "The brief",
    when: "For each piece of work inside the project",
    slugs: ["creative-brief"],
    done: "Each brief approved by one named person",
    body: "One objective and how you will know it worked, the audience, one message and the proof behind it, what must be included or avoided, the deliverables, the deadline and the one person who approves. If the team could start without another meeting, the brief is ready.",
    tips: [
      "One brief per campaign or deliverable, not one per client.",
      "Ask for mandatories now: legal lines found in the final round cost the most.",
      "A committee is not an approver. Agree who has the final word.",
    ],
  },
  {
    id: "handover",
    stage: "Handover",
    when: "On the handover call, at the end of the project",
    slugs: ["project-handover"],
    done: "Files and accounts handed over, sign-off signed, final invoice sent",
    body: "Whether everything was delivered and what is missing, the final files they have, the accounts now in their name, who looks after it, the aftercare agreed and a signed sign-off. A client who is not ready to sign is asked what has to happen first.",
    tips: [
      "Walk through it on the call, then let them sign in their own time.",
      "Never collect passwords in a form. Share logins with a password manager.",
      "Send the final invoice with the sign-off.",
    ],
  },
  {
    id: "feedback",
    stage: "Afterwards",
    when: "A week or two after handover",
    slugs: ["client-feedback"],
    done: "Feedback read, and permission to quote recorded",
    body: "How the result and the day-to-day work felt, what stood out, what could have been better and whether you may quote them, with how they want to be credited. It closes the loop, and it is where your next testimonial comes from.",
    tips: [
      "Send it once the work has been live long enough to judge.",
      "Read the low scores first. They are the cheapest lessons you will get.",
    ],
  },
];

/** Every template in the kit, in project order. */
export const KIT_SLUGS = KIT_STAGES.flatMap((s) => s.slugs);

export const KIT_FAQS = [
  {
    q: "Is the kit free?",
    a: "Yes. Every template in it can be used for free, with its questions, pages and show-and-hide rules. A few come with optional extras, such as an AI-written reply or a lead score, that need a paid plan; the forms work fully without them.",
  },
  {
    q: "Do I need every template?",
    a: "No. A freelancer might use only onboarding and handover; a studio doing brand work might add the branding questionnaire and a brief per deliverable. Start with the stage that causes you the most back-and-forth today.",
  },
  {
    q: "Should these replace calls with the client?",
    a: "No. The forms collect facts in writing, so calls can go on judgement: the discovery call, the kickoff and the handover all still happen. They just start from answers instead of a blank page.",
  },
  {
    q: "Can the forms carry my studio's brand?",
    a: "Yes. Add your logo and colours, rewrite any question in your own voice, and publish under your own link. Nothing stays tied to the original template.",
  },
  {
    q: "Can I link to this kit from a course or a blog post?",
    a: "Please do. It is written to be useful on its own, the templates stay free to use, and the page is kept up to date as they change.",
  },
];
