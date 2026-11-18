/**
 * Practical advice for the agency templates: what to do with the answers
 * once they arrive. Shown on each template's page below its questions, and
 * read by the client onboarding kit (/resources/client-onboarding-kit).
 *
 * Every step refers to a question the template really asks; keep them in
 * step with the app's definitions (convex/model). No plan names here: the
 * advice is about running a project, not about Livoform's pricing.
 */

export type AdviceItem = {
  title: string;
  body?: string;
  points?: string[];
};

export type TemplateAdvice = {
  /** The small label above the heading. */
  kicker: string;
  title: string;
  lede: string;
  /** Steps in order are numbered; otherwise they read as a checklist. */
  ordered?: boolean;
  items: AdviceItem[];
};

const ADVICE: Record<string, TemplateAdvice[]> = {
  "client-onboarding": [
    {
      kicker: "Before the kickoff",
      title: "A client onboarding checklist",
      lede: "What should be true before the first working session. The form covers the client's half; the rest is yours to tick off.",
      items: [
        {
          title: "Paperwork",
          points: [
            "Proposal accepted in writing, with the scope it priced",
            "Contract or terms signed, including who owns the work and when",
            "Deposit invoice sent and paid",
            "A change process agreed: how extra work is asked for and priced",
          ],
        },
        {
          title: "People and decisions",
          points: [
            "One day-to-day contact and one person who signs off (the form asks for both)",
            "Who else has to see the work before it is approved",
            "How quickly feedback comes back, in working days",
            "Your own team introduced by name and role",
          ],
        },
        {
          title: "Files and access",
          points: [
            "Brand files, guidelines and past work uploaded (the form's file question)",
            "What is fixed and what is open (the form's brand questions)",
            "Logins for the accounts you will work in, shared through a password manager, never by email or a form",
            "Any research, analytics or customer feedback they already have",
          ],
        },
        {
          title: "Ways of working",
          points: [
            "One place for conversation, not five",
            "A standing check-in, with a day and a time",
            "Where files and feedback live",
            "Dates for the first review and for the live date the form asked for",
          ],
        },
      ],
    },
    {
      kicker: "A worked example",
      title: "From the first email to the kickoff call",
      lede: "A typical two weeks for a small studio taking on a website. The days are an example; the order is what matters.",
      ordered: true,
      items: [
        {
          title: "Day 1: the inquiry",
          body: "A prospect fills in the lead qualification form on the studio's contact page. The timeline and budget answers say it is worth a call, so the studio replies the same day with a booking link.",
        },
        {
          title: "Day 3: a call, then the questionnaire",
          body: "Thirty minutes on goals and fit. Straight afterwards the studio sends the website questionnaire, so the scope arrives in writing rather than from memory of the call.",
        },
        {
          title: "Day 6: the proposal",
          body: "The questionnaire answers become the proposal's scope: pages, who writes the copy, platform and launch date. Anything still undecided is listed as an assumption, with a price for changing it.",
        },
        {
          title: "Day 9: a yes, and the onboarding form",
          body: "The client signs and pays the deposit. The same email carries this onboarding form, with a line saying the kickoff is booked as soon as it is in.",
        },
        {
          title: "Day 11: answers in, gaps chased once",
          body: "The response lands in the inbox. What is missing, usually the sign-off name or the brand files, is asked for in one message rather than three.",
        },
        {
          title: "Day 12: the kickoff call",
          body: "The studio opens by playing the answers back: what we are building, by when, and who approves it. The client corrects a detail or two, and the hour goes on the work instead of on admin.",
        },
      ],
    },
  ],

  "website-questionnaire": [
    {
      kicker: "Using the answers",
      title: "From answers to scope and a quote",
      lede: "The questionnaire does not price the job for you. It shows where the hours and the risks are, so the quote you send is one you can keep.",
      ordered: true,
      items: [
        {
          title: "Count layouts, not pages",
          body: "Group the pages they ticked into distinct layouts. A home page, a services page and six identical service pages are three designs, not eight. Price design per layout, then a smaller amount for each page built from one.",
        },
        {
          title: "Price the copy answer honestly",
          body: "\"We do\" is writing to price per page. \"You do\" needs a date for final copy in the proposal and what happens if it is late. \"Not decided\" is the most common reason a launch slips, so settle it before you quote.",
        },
        {
          title: "Turn the images answer into a line",
          body: "A photoshoot means a day, a photographer and editing. Stock means licences and somebody choosing. Their own library means checking quality and rights. Each is a line in the quote, or an assumption that it is not included.",
        },
        {
          title: "Redesigns carry a migration",
          body: "The platform question only appears for a redesign, and a redesign means moving content, redirecting old addresses so search rankings survive, and finding what the old site does that nobody mentioned. Ask for a page count or an export before you price it.",
        },
        {
          title: "Make \"what must launch first\" phase one",
          body: "If the date is close, quote phase one to the date and the rest after it, rather than squeezing everything in and missing both.",
        },
        {
          title: "Price what happens after launch",
          body: "\"Who maintains the site after launch\" decides whether the proposal includes training, a support period or a care plan. If the answer is you, that is a retainer to price, not a favour.",
        },
        {
          title: "Write down every assumption",
          body: "Each blank or undecided answer becomes a line in the proposal: \"Copy supplied by you two weeks before launch\", \"Up to ten stock images\". With the assumptions written down, you can say yes to changes later without an argument.",
        },
      ],
    },
    {
      kicker: "Before you quote",
      title: "Answers worth a call first",
      lede: "None of these rules the job out, but each needs a conversation before you put a number on it.",
      items: [
        {
          title: "A close launch date and undecided copy",
          body: "The copy will arrive late and the date will not move. Agree who writes it before you commit to the date.",
        },
        {
          title: "Shop is ticked",
          body: "Selling online brings products, payments, shipping and tax. Scope it as its own piece of work.",
        },
        {
          title: "Nobody looks after it afterwards",
          body: "Someone will email you in six months. Decide now whether that is paid aftercare.",
        },
        {
          title: "Admired sites far beyond the budget",
          body: "Read the reasons they give, not the sites. Usually they want one quality, such as clarity, speed or a feeling, that you can deliver at their budget.",
        },
      ],
    },
  ],

  "branding-questionnaire": [
    {
      kicker: "Using the answers",
      title: "Turning the answers into a brand brief",
      lede: "The questionnaire is the client's words. The brand brief is yours: a page or two the client approves before any design starts, so concepts are judged against what was agreed rather than what somebody likes.",
      ordered: true,
      items: [
        {
          title: "One line on the business",
          body: "Rewrite \"what do you do\" in plain words, under twenty. If you cannot, that is the first thing to settle on a call.",
        },
        {
          title: "Make the audience a person",
          body: "Turn \"who is it for\" into a short portrait: who they are, what they need, and what they choose today instead. \"Everyone\" is a sign to ask again.",
        },
        {
          title: "Name the problem the brand solves",
          body: "For a refresh or rebrand, \"what is not working\" becomes the brief's problem statement. A brand-new business skips that question, so write what the brand has to do at launch instead.",
        },
        {
          title: "Keep three words, and their opposites",
          body: "From the words they ticked, keep three and write what each does not mean: \"warm, not cute\". Their dislikes fill the second half. These pairs are what every concept gets tested against.",
        },
        {
          title: "Find the gap among competitors",
          body: "\"Who else does this well\" gives you the field. Note how each looks and sounds, and find the space none of them owns: that is where the brand should sit.",
        },
        {
          title: "Check scope against budget",
          body: "Set the deliverables they ticked beside the budget range. If they do not fit, say so in the brief and suggest what to phase, before the design starts rather than after.",
        },
        {
          title: "Get it approved",
          body: "Send the brief back with the existing assets listed and what will be kept. Once it is agreed, every round of feedback starts from it: does this feel warm, not cute?",
        },
      ],
    },
  ],

  "creative-brief": [
    {
      kicker: "Before work starts",
      title: "How to tell a brief is ready",
      lede: "A brief is ready when the team could make the work without another meeting. Read the answers against these before you say yes.",
      items: [
        {
          title: "One objective",
          body: "\"Raise awareness, drive sales and grow the list\" is three briefs. Ask which one matters if only one works.",
        },
        {
          title: "A measure somebody will check",
          body: "\"How will we know it worked\" should name a number or a signal, and when it is read. Without one, the review comes down to taste.",
        },
        {
          title: "One message, with proof",
          body: "If the one thing to remember has an \"and\" in it, it is two things. The proof answer is what makes it believable; without it the copy has nothing to stand on.",
        },
        {
          title: "An audience you can picture",
          body: "Who they are, what they think now and what they should do next. An age range alone tells a writer nothing.",
        },
        {
          title: "Mandatories up front",
          body: "Legal lines, logos and banned words discovered in the final round cost the most. That is why the form asks for them on page two.",
        },
        {
          title: "One approver",
          body: "A named person who can say yes. If the answer is a committee, agree who has the final word before the first concept.",
        },
      ],
    },
  ],

  "project-handover": [
    {
      kicker: "Running the handover",
      title: "A project handover checklist",
      lede: "Send the form at the end of the handover call, not instead of it. Walk through it together, then the client signs in their own time and you both keep the record.",
      items: [
        {
          title: "Files",
          points: [
            "Final files in the formats they will use, named so a stranger could find them",
            "Editable source files, if the contract says they own them",
            "Font and image licences in the client's name, with the receipts",
            "One shared folder whose access does not depend on your account",
          ],
        },
        {
          title: "Accounts",
          points: [
            "Domain, hosting and every service registered to the client and billed to them",
            "Your own access removed, or cut down to what aftercare needs",
            "Logins shared with a password manager, never by email or a form",
            "The client logs in to each one while you are still on the call",
          ],
        },
        {
          title: "Knowledge",
          points: [
            "The walkthrough recorded, so new staff can watch it later",
            "A short guide to everyday changes: adding a page, swapping an image",
            "Who to contact for what, and what falls outside aftercare",
          ],
        },
        {
          title: "Closing the project",
          points: [
            "The final invoice sent with the sign-off",
            "Support period or care plan written down, with an end date",
            "The project feedback form sent a week or two later, while it is fresh",
            "A reminder in your calendar to check in after three months",
          ],
        },
      ],
    },
  ],
};

export function templateAdvice(slug: string): TemplateAdvice[] {
  return ADVICE[slug] ?? [];
}
