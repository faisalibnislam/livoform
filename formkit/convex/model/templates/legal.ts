import type { BuiltinTemplate } from "../builtinTemplates";
import { f, page } from "../templateKit";

/**
 * Legal, finance and insurance. These forms gather the facts a professional
 * needs before a first conversation; they never ask for social security or
 * national insurance numbers, account or card numbers, tax IDs or logins.
 * Documents come as uploads, and only where the work needs them.
 */
export const LEGAL_TEMPLATES: BuiltinTemplate[] = [
  {
    slug: "law-firm-client-intake",
    name: "Law Firm Client Intake",
    topic: "Legal and finance",
    icon: "scale",
    accent: "var(--blue-100)",
    blurb: "A new client's matter, any deadline and the other party's name for your conflict check.",
    audience: "Law firms and solicitors",
    welcome: {
      title: "Tell us about your matter",
      message: "Three short pages, about four minutes. Everything you send is kept confidential.",
      button: "Start",
    },
    thanks: {
      title: "Thank you, we have your details",
      message: "We'll run a conflict check and contact you within two working days.",
    },
    blocks: [
      f("name", "Your name", { key: "client_name", required: true }),
      f("email", "Your email", { key: "email", required: true }),
      f("phone", "Best number to reach you", { key: "phone" }),
      f("single-choice", "Are you contacting us for yourself or for a business?", {
        key: "acting_for",
        options: ["For myself", "For a business"],
      }),
      f("company", "The business's name", { key: "business_name" }),
      page("The matter"),
      f("dropdown", "What is it about?", {
        key: "matter_type",
        required: true,
        options: ["Family", "Property", "Employment", "A dispute or claim", "Wills and estates", "Business or contracts", "Something else"],
      }),
      f("long-text", "Tell us what has happened", {
        key: "summary",
        required: true,
        help: "The main facts and dates, in a few lines. We'll go through the detail with you.",
      }),
      f("yes-no", "Is there a deadline or court date coming up?", { key: "deadline_soon" }),
      f("date", "When is it?", { key: "deadline_date" }),
      page("Conflict check"),
      f("short-text", "Who is the other party?", {
        key: "other_party",
        required: true,
        help: "Their full name, or the business's name. We check it against our records before we can act for you.",
      }),
      f("short-text", "Their lawyer or firm, if they have one", { key: "other_lawyer" }),
      f("file", "Any documents you'd like us to see", {
        key: "documents",
        help: "Letters, contracts or court papers, as PDFs or photos, up to 10 MB. Please don't send ID or bank statements yet.",
      }),
    ],
    logic: [
      {
        name: "Ask for the business's name only for a business",
        when: [{ q: "acting_for", op: "is", value: "For a business" }],
        action: "show",
        target: "business_name",
      },
      {
        name: "Ask for the date only when there is a deadline",
        when: [{ q: "deadline_soon", op: "is", value: "Yes" }],
        action: "show",
        target: "deadline_date",
      },
    ],
    aiReply: {
      prompt:
        "Write from [your firm name] to someone who has asked us to take on their matter.\n" +
        "Thank them by first name and name the kind of matter in plain words.\n" +
        "Explain that we check the other party's name against our records before we can act, and that we'll be in touch within two working days once that is done.\n" +
        "If they gave a deadline or court date, say we have noted it and will look at it first.\n" +
        "Do not comment on the merits of their case or give any legal advice. Under 120 words, calm and plain.",
      delivery: "email",
      subject: "We have your enquiry",
      review: "always",
    },
    aiClassify: true,
  },
  {
    slug: "insurance-claim",
    name: "Insurance Claim Form",
    topic: "Legal and finance",
    icon: "clipboard-list",
    accent: "var(--green-100)",
    blurb: "What happened, when, what it cost and the photos to show it, with a section for each kind of claim.",
    audience: "Insurers, brokers and claims handlers",
    welcome: {
      title: "Make a claim",
      message: "About five minutes. Have your policy number and any photos to hand.",
      button: "Start",
    },
    thanks: {
      title: "Your claim is in",
      message: "A claims handler will contact you within two working days with a reference and the next steps.",
    },
    blocks: [
      f("name", "Your name", { key: "claimant_name", required: true }),
      f("email", "Your email", { key: "email", required: true }),
      f("phone", "Your phone number", { key: "phone" }),
      f("short-text", "Your policy number", { key: "policy_number", help: "It's on your policy documents or renewal letter." }),
      f("dropdown", "What are you claiming for?", {
        key: "claim_type",
        required: true,
        options: ["Car", "Home or contents", "Travel", "Business", "Something else"],
      }),
      f("date", "When did it happen?", { key: "incident_date", required: true }),
      page("Car"),
      f("yes-no", "Was another vehicle involved?", { key: "other_vehicle", required: true }),
      f("short-text", "The other driver's name and registration", { key: "other_driver" }),
      f("yes-no", "Was anyone hurt?", { key: "injuries" }),
      page("Home or contents"),
      f("multi-choice", "What was damaged?", {
        key: "home_damage",
        options: ["The building", "Contents", "Garden or outbuildings", "Something else"],
      }),
      f("single-choice", "What caused it?", {
        key: "home_cause",
        options: ["Water or a leak", "Fire or smoke", "Storm", "Theft or a break-in", "Accidental damage", "Something else"],
      }),
      f("short-text", "Crime reference number", { key: "crime_ref", help: "If you reported it to the police." }),
      page("What happened"),
      f("long-text", "Tell us what happened", {
        key: "description",
        required: true,
        help: "Where you were, what happened and what was damaged or lost.",
      }),
      f("number", "Roughly how much is the loss, in dollars?", { key: "estimated_loss", help: "A rough figure is fine." }),
      f("file", "Photos, receipts or repair estimates", { key: "evidence", help: "Up to 10 MB each." }),
      f("signature", "Sign to confirm this is true to the best of your knowledge", { required: true }),
    ],
    logic: [
      {
        name: "Home claims skip the car questions",
        when: [{ q: "claim_type", op: "is", value: "Home or contents" }],
        action: "jump",
        target: "Home or contents",
      },
      {
        name: "Other claims go straight to what happened",
        when: [{ q: "claim_type", op: "none-of", value: "Car|Home or contents" }],
        action: "jump",
        target: "What happened",
      },
      {
        name: "Car claims skip the home questions",
        when: [
          { q: "claim_type", op: "is", value: "Car" },
          { q: "other_vehicle", op: "is-not-empty" },
        ],
        action: "jump",
        target: "What happened",
      },
      {
        name: "Ask about the other driver only when there was one",
        when: [{ q: "other_vehicle", op: "is", value: "Yes" }],
        action: "show",
        target: "other_driver",
      },
      {
        name: "Ask for a crime reference only after a theft",
        when: [{ q: "home_cause", op: "is", value: "Theft or a break-in" }],
        action: "show",
        target: "crime_ref",
      },
    ],
    aiReply: {
      prompt:
        "Write from the claims team at [your company name] to someone who has made a claim.\n" +
        "Thank them, confirm the kind of claim and the date it happened, and say a claims handler will contact them within two working days.\n" +
        "If they didn't upload photos or receipts, ask them to keep anything that shows the loss.\n" +
        "Never say whether the claim is covered or how much will be paid; that is for the handler.\n" +
        "Under 120 words, kind and steady, with no jargon.",
      delivery: "email",
      subject: "We have your claim",
      review: "always",
    },
    aiClassify: true,
  },
  {
    slug: "tax-return-checklist",
    name: "Tax Return Checklist",
    topic: "Legal and finance",
    icon: "receipt",
    accent: "var(--yellow-100)",
    blurb: "A client's income, deductions and changes this year, with their documents uploaded in one go.",
    audience: "Accountants and tax preparers",
    welcome: {
      title: "Getting your return ready",
      message: "Three short pages, about five minutes. Have your income documents nearby.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll look through everything and let you know if anything is missing.",
    },
    blocks: [
      f("name", "Your name", { key: "client_name", required: true }),
      f("email", "Your email", { key: "email", required: true }),
      f("dropdown", "Which return is this for?", {
        key: "tax_year",
        options: ["This year's return", "Last year's return", "An earlier year"],
      }),
      f("single-choice", "How will you be filing?", {
        key: "filing",
        options: ["On my own", "Jointly with a spouse or partner"],
      }),
      f("name", "Your spouse or partner's name", { key: "partner_name" }),
      page("Your income"),
      f("multi-choice", "Where did your income come from this year?", {
        key: "income_sources",
        options: ["A job", "Self-employment or a business", "Rental property", "Investments or interest", "A pension or retirement account", "Something else"],
      }),
      f("long-text", "Your business income and costs", {
        key: "business_summary",
        help: "Rough totals are fine, or upload your books below.",
      }),
      f("yes-no", "Did you sell any property, shares or crypto?", { key: "sold_assets" }),
      f("file", "Your income documents", {
        key: "income_docs",
        help: "Wage, interest and rental statements, as PDFs or clear photos. Please cover any account numbers.",
      }),
      page("Deductions and changes"),
      f("multi-choice", "Do any of these apply to you?", {
        key: "deductions",
        options: ["Charitable donations", "Childcare costs", "Student loan interest", "Working from home", "Retirement contributions", "None of these"],
      }),
      f("yes-no", "Has anything big changed since last year?", {
        key: "changes",
        help: "A move, a marriage, a new child or a new business.",
      }),
      f("long-text", "What changed?", { key: "change_detail" }),
      f("file", "Last year's return", { key: "last_return", help: "Only if we didn't prepare it." }),
    ],
    logic: [
      {
        name: "Ask for the partner's name only on a joint return",
        when: [{ q: "filing", op: "is", value: "Jointly with a spouse or partner" }],
        action: "show",
        target: "partner_name",
      },
      {
        name: "Ask about business figures only for the self-employed",
        when: [{ q: "income_sources", op: "is", value: "Self-employment or a business" }],
        action: "show",
        target: "business_summary",
      },
      {
        name: "Ask what changed only when something did",
        when: [{ q: "changes", op: "is", value: "Yes" }],
        action: "show",
        target: "change_detail",
      },
    ],
    aiReply: {
      prompt:
        "Write from [your practice name] to a client who has filled in their tax return checklist.\n" +
        "Thank them, then look at the income sources and deductions they ticked against the documents they uploaded.\n" +
        "List, in a short bulleted list, the documents we will probably still need from them. If nothing seems missing, say we'll confirm once we have looked.\n" +
        "Do not estimate any tax, refund or saving, and give no tax advice. Under 150 words, friendly and practical.",
      delivery: "email",
      subject: "Your tax return checklist",
      review: "always",
    },
  },
  {
    slug: "mortgage-enquiry",
    name: "Mortgage Enquiry",
    topic: "Legal and finance",
    icon: "house",
    accent: "var(--blue-200)",
    blurb: "What a buyer wants to do, the price, deposit and income, and where they are in the process.",
    audience: "Mortgage brokers and advisers",
    welcome: {
      title: "Tell us what you're looking for",
      message: "Three short pages, about four minutes. Rough figures are fine.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message:
        "Your broker will go through the figures with you and work out what you could borrow. We'll call within a working day.",
    },
    blocks: [
      f("name", "Your name", { key: "applicant_name", required: true }),
      f("email", "Your email", { key: "email", required: true }),
      f("phone", "Your phone number", { key: "phone" }),
      f("single-choice", "What are you looking to do?", {
        key: "purpose",
        required: true,
        options: ["Buy my first home", "Move home", "Remortgage", "Buy to let"],
      }),
      f("single-choice", "Is it only you, or are two of you applying?", {
        key: "applicants",
        options: ["Only me", "Two of us"],
      }),
      f("name", "The other applicant's name", { key: "second_name" }),
      page("The numbers"),
      f("number", "The property's price or value, in dollars", { key: "price", required: true }),
      f("number", "Your deposit, or the equity you have, in dollars", { key: "deposit", required: true }),
      f("single-choice", "How do you earn your income?", {
        key: "employment",
        options: ["Employed", "Self-employed", "Retired", "Something else"],
      }),
      f("number", "Your yearly income before tax, in dollars", { key: "income" }),
      f("number", "The other applicant's yearly income before tax, in dollars", { key: "second_income" }),
      page("Timing"),
      f("single-choice", "Where are you in the process?", {
        key: "stage",
        options: ["Started looking", "Found a property", "Offer accepted", "My current deal ends soon"],
      }),
      f("date", "When does your current deal end?", { key: "deal_end" }),
      f("long-text", "Anything else your broker should know?", { key: "notes" }),
    ],
    calc: [
      { name: "loan_amount", formula: "max(price - deposit, 0)" },
      { name: "ltv", formula: "round(loan_amount / price * 100)" },
      { name: "income_multiple", formula: "round(loan_amount / (income + second_income), 1)" },
    ],
    logic: [
      {
        name: "Ask for the second name only when there are two",
        when: [{ q: "applicants", op: "is", value: "Two of us" }],
        action: "show",
        target: "second_name",
      },
      {
        name: "Ask for the second income only when there are two",
        when: [{ q: "applicants", op: "is", value: "Two of us" }],
        action: "show",
        target: "second_income",
      },
      {
        name: "Ask when the deal ends only for a remortgage",
        when: [{ q: "purpose", op: "is", value: "Remortgage" }],
        action: "show",
        target: "deal_end",
      },
    ],
    aiReply: {
      prompt:
        "Write from [your brokerage name] to someone who has sent a mortgage enquiry.\n" +
        "Thank them by first name, restate what they're looking to do and where they are in the process.\n" +
        "Say a broker will call within a working day to talk it through, and list two or three documents worth having ready, such as recent payslips or accounts if they are self-employed.\n" +
        "Do not recommend a lender, a product or a rate, and don't say whether they will be approved. Under 130 words, warm and plain.",
      delivery: "email",
      subject: "Your mortgage enquiry",
      review: "always",
    },
    aiClassify: true,
  },
  {
    slug: "bookkeeping-client-onboarding",
    name: "Bookkeeping Client Onboarding",
    topic: "Legal and finance",
    icon: "calculator",
    accent: "var(--green-200)",
    blurb: "A new client's business, the books they keep now and what they need from you, before the first month.",
    audience: "Bookkeepers and accountants",
    welcome: {
      title: "Welcome aboard",
      message: "Three short pages, about four minutes. No bank logins needed.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll send your engagement letter and a short list of next steps within two working days.",
    },
    blocks: [
      f("name", "Your name", { key: "client_name", required: true }),
      f("email", "Your email", { key: "email", required: true }),
      f("company", "Your business's name", { key: "business_name", required: true }),
      f("single-choice", "How is the business set up?", {
        key: "structure",
        options: ["Sole trader or self-employed", "Partnership", "Limited company or corporation", "Charity or nonprofit", "Not sure"],
      }),
      f("date", "When does your financial year end?", { key: "year_end" }),
      page("How you work now"),
      f("single-choice", "Where do you keep your books now?", {
        key: "current_system",
        options: ["Xero", "QuickBooks", "A spreadsheet", "A box of receipts", "Nowhere yet", "Something else"],
      }),
      f("yes-no", "Do you have staff on payroll?", { key: "has_staff" }),
      f("number", "How many people are on payroll?", { key: "staff_count" }),
      f("multi-choice", "What would you like help with?", {
        key: "services",
        options: ["Bookkeeping", "Payroll", "Sales tax or VAT returns", "Year-end accounts", "Tax returns", "Monthly reports"],
      }),
      f("dropdown", "Roughly how many transactions a month?", {
        key: "volume",
        options: ["Under 50", "50 to 200", "200 to 500", "Over 500"],
      }),
      page("Getting started"),
      f("yes-no", "Are you moving from another accountant?", { key: "switching" }),
      f("short-text", "Who is your current accountant?", {
        key: "previous_accountant",
        help: "We'll only ask them for a handover once you say so.",
      }),
      f("file", "Last year's accounts", {
        key: "last_accounts",
        help: "If you have them. Please don't send passwords or bank logins; we'll set up read-only access with you.",
      }),
      f("long-text", "Anything else we should know?", { key: "notes" }),
    ],
    logic: [
      {
        name: "Ask how many staff only when there are some",
        when: [{ q: "has_staff", op: "is", value: "Yes" }],
        action: "show",
        target: "staff_count",
      },
      {
        name: "No payroll option without staff",
        when: [{ q: "has_staff", op: "is", value: "No" }],
        action: "hide-options",
        target: "services",
        options: ["Payroll"],
      },
      {
        name: "Ask about the current accountant only when switching",
        when: [{ q: "switching", op: "is", value: "Yes" }],
        action: "show",
        target: "previous_accountant",
      },
    ],
    aiReply: {
      prompt:
        "Write from [your practice name] to a new client who has filled in our onboarding form.\n" +
        "Welcome them by first name and confirm the services they picked and the software they use now.\n" +
        "Say we'll send an engagement letter within two working days, then set up read-only access to their bank feeds with them on a call. Remind them never to email passwords.\n" +
        "If they are switching accountants, say we'll ask for a handover only once they give the go-ahead.\n" +
        "No tax or accounting advice. Under 130 words, friendly and organised.",
      delivery: "email",
      subject: "Welcome to [your practice name]",
      review: "always",
    },
  },
  {
    slug: "estate-planning-questionnaire",
    name: "Will and Estate Planning Questionnaire",
    topic: "Legal and finance",
    icon: "file-text",
    accent: "var(--neutral-100)",
    blurb: "Family, what someone owns and any wishes they already have, before a first will meeting.",
    audience: "Wills and estate planning lawyers",
    welcome: {
      title: "Before we meet",
      message: "Three short pages, about five minutes. Rough answers are fine; we'll go through it all together.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll be in touch to book your meeting. Bring anything you'd like to talk through.",
    },
    blocks: [
      f("name", "Your name", { key: "client_name", required: true }),
      f("email", "Your email", { key: "email", required: true }),
      f("phone", "Your phone number", { key: "phone" }),
      f("single-choice", "What's your relationship status?", {
        key: "relationship",
        options: ["Single", "Married or in a civil partnership", "Living with a partner", "Separated or divorced", "Widowed"],
      }),
      f("yes-no", "Would your spouse or partner like a will too?", { key: "partner_will" }),
      page("Family"),
      f("yes-no", "Do you have children?", { key: "has_children" }),
      f("number", "How many?", { key: "children_count" }),
      f("yes-no", "Are any of them under 18?", { key: "minor_children" }),
      f("short-text", "Who would you like as their guardian?", {
        key: "guardian",
        help: "You can leave this for the meeting.",
      }),
      page("Your estate"),
      f("multi-choice", "Which of these do you have?", {
        key: "assets",
        help: "Tick them; no values or account details needed.",
        options: ["A home", "Other property", "Savings and investments", "A pension or retirement account", "Life insurance", "A business or a share of one", "Digital assets"],
      }),
      f("yes-no", "Do you already have a will?", { key: "existing_will" }),
      f("file", "Your current will", {
        key: "current_will",
        help: "A scan or photo, if you have one. You can bring the original to the meeting instead.",
      }),
      f("long-text", "Anything you already know you'd like?", {
        key: "wishes",
        help: "Who should look after things, gifts to people or charities. Rough notes are fine.",
      }),
      f("single-choice", "How would you like to meet?", {
        key: "meeting",
        options: ["At the office", "By video call", "At home"],
      }),
    ],
    logic: [
      {
        name: "Ask about a second will only with a partner",
        when: [{ q: "relationship", op: "any-of", value: "Married or in a civil partnership|Living with a partner" }],
        action: "show",
        target: "partner_will",
      },
      {
        name: "No children, no family questions",
        when: [{ q: "has_children", op: "is", value: "No" }],
        action: "jump",
        target: "Your estate",
      },
      {
        name: "Ask how many only when there are children",
        when: [{ q: "has_children", op: "is", value: "Yes" }],
        action: "show",
        target: "children_count",
      },
      {
        name: "Ask about ages only when there are children",
        when: [{ q: "has_children", op: "is", value: "Yes" }],
        action: "show",
        target: "minor_children",
      },
      {
        name: "Ask about a guardian only for children under 18",
        when: [{ q: "minor_children", op: "is", value: "Yes" }],
        action: "show",
        target: "guardian",
      },
      {
        name: "Ask for the current will only when there is one",
        when: [{ q: "existing_will", op: "is", value: "Yes" }],
        action: "show",
        target: "current_will",
      },
    ],
    payment: { currency: "usd", amount: 15000, label: "Fixed-fee first will meeting" },
    aiReply: {
      prompt:
        "Write from [your firm name] to someone who has filled in our will questionnaire before their first meeting.\n" +
        "Thank them by first name and say, in a sentence, what we will cover: their family, what they own and their wishes.\n" +
        "If they have a partner who would like a will too, say we can see them together. If they have children under 18, mention that we'll talk about guardians.\n" +
        "Say we'll be in touch to book a time. Give no legal or tax advice and make no comment on their wishes.\n" +
        "Under 130 words, gentle and plain.",
      delivery: "email",
      subject: "Your will questionnaire",
      review: "always",
    },
  },
  {
    slug: "business-loan-enquiry",
    name: "Business Finance Enquiry",
    topic: "Legal and finance",
    icon: "landmark",
    accent: "var(--yellow-200)",
    blurb: "How much a business wants to borrow, what for, over how long, and how it's trading now.",
    audience: "Lenders, finance brokers and advisers",
    welcome: {
      title: "Tell us what you need",
      message: "Two short pages, about four minutes. Rough figures are fine.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "One of the team will look at your enquiry and call you within two working days.",
    },
    blocks: [
      f("name", "Your name", { key: "contact_name", required: true }),
      f("email", "Your email", { key: "email", required: true }),
      f("phone", "Your phone number", { key: "phone" }),
      f("company", "Your business's name", { key: "business_name", required: true }),
      f("single-choice", "How long has the business been trading?", {
        key: "trading_time",
        required: true,
        options: ["Not started yet", "Under a year", "1 to 3 years", "Over 3 years"],
      }),
      f("dropdown", "What sector are you in?", {
        key: "sector",
        options: ["Retail", "Hospitality", "Construction and trades", "Professional services", "Manufacturing", "Something else"],
      }),
      page("The finance"),
      f("number", "How much would you like to borrow, in dollars?", { key: "amount", required: true }),
      f("single-choice", "What is it for?", {
        key: "purpose",
        options: ["Equipment or vehicles", "Stock", "Cash flow", "Property", "Growth", "Refinancing existing debt", "Something else"],
      }),
      f("dropdown", "Over how long would you like to repay it?", {
        key: "term",
        options: ["Under a year", "1 to 3 years", "3 to 5 years", "Over 5 years", "Not sure"],
      }),
      f("yes-no", "Could you offer security, such as property or equipment?", { key: "security" }),
      f("number", "Roughly what was last year's turnover, in dollars?", { key: "turnover" }),
      f("file", "Recent accounts or a management summary", {
        key: "accounts",
        help: "Optional, as a PDF up to 10 MB. Please don't send bank statements yet.",
      }),
      f("file", "Your business plan", { key: "business_plan", help: "Optional, as a PDF up to 10 MB." }),
      f("long-text", "Anything else we should know?", { key: "notes" }),
    ],
    calc: [{ name: "borrowing_vs_turnover", formula: "round(amount / turnover * 100)" }],
    logic: [
      {
        name: "Ask about turnover only once trading",
        when: [{ q: "trading_time", op: "is-not", value: "Not started yet" }],
        action: "show",
        target: "turnover",
      },
      {
        name: "Ask for accounts only once trading",
        when: [{ q: "trading_time", op: "is-not", value: "Not started yet" }],
        action: "show",
        target: "accounts",
      },
      {
        name: "Ask for a plan only before trading starts",
        when: [{ q: "trading_time", op: "is", value: "Not started yet" }],
        action: "show",
        target: "business_plan",
      },
    ],
    aiReply: {
      prompt:
        "Write from [your company name] to a business owner who has sent a finance enquiry.\n" +
        "Thank them by first name, restate how much they would like to borrow, what for and over how long.\n" +
        "Say one of the team will call within two working days, and mention the papers worth having ready: recent accounts if trading, or a business plan if not.\n" +
        "Do not say whether they will be approved, and quote no rates, terms or products. Under 130 words, businesslike and warm.",
      delivery: "email",
      subject: "Your finance enquiry",
      review: "always",
    },
    aiClassify: true,
  },
  {
    slug: "insurance-quote-request",
    name: "Insurance Quote Request",
    topic: "Legal and finance",
    icon: "shield-check",
    accent: "var(--blue-300)",
    blurb: "Home, car or business cover, with only the questions for the one someone picks.",
    audience: "Insurance brokers and agents",
    welcome: {
      title: "Get a quote",
      message: "About three minutes. You'll only see the questions for the cover you choose.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll compare cover for you and send a quote within two working days.",
    },
    blocks: [
      f("name", "Your name", { key: "client_name", required: true }),
      f("email", "Your email", { key: "email", required: true }),
      f("phone", "Your phone number", { key: "phone" }),
      f("single-choice", "What would you like a quote for?", {
        key: "cover_type",
        required: true,
        options: ["Home", "Car", "Business"],
      }),
      page("Home"),
      f("address", "The property's address", { key: "property_address" }),
      f("single-choice", "What would you like to cover?", {
        key: "home_cover",
        required: true,
        options: ["The building", "Contents", "The building and contents"],
      }),
      page("Car"),
      f("short-text", "The car's make, model and year", { key: "car_details" }),
      f("number", "Roughly how many miles do you drive a year?", { key: "mileage" }),
      f("yes-no", "Any claims or driving convictions in the last five years?", { key: "motor_history", required: true }),
      page("Business"),
      f("company", "Your business's name", { key: "business_name" }),
      f("short-text", "What does the business do?", { key: "business_activity" }),
      f("multi-choice", "Which cover are you after?", {
        key: "business_cover",
        options: ["Public liability", "Employers' liability", "Professional indemnity", "Property and stock", "Not sure"],
      }),
      page("Timing"),
      f("date", "When should the cover start?", { key: "start_date", required: true }),
    ],
    logic: [
      {
        name: "Car quotes skip the home questions",
        when: [{ q: "cover_type", op: "is", value: "Car" }],
        action: "jump",
        target: "Car",
      },
      {
        name: "Business quotes skip the home and car questions",
        when: [{ q: "cover_type", op: "is", value: "Business" }],
        action: "jump",
        target: "Business",
      },
      {
        name: "Home quotes go on to timing",
        when: [
          { q: "cover_type", op: "is", value: "Home" },
          { q: "home_cover", op: "is-not-empty" },
        ],
        action: "jump",
        target: "Timing",
      },
      {
        name: "Car quotes go on to timing",
        when: [
          { q: "cover_type", op: "is", value: "Car" },
          { q: "motor_history", op: "is-not-empty" },
        ],
        action: "jump",
        target: "Timing",
      },
    ],
    aiReply: {
      prompt:
        "Write from [your brokerage name] to someone who has asked for an insurance quote.\n" +
        "Thank them by first name, confirm the kind of cover and the start date they gave.\n" +
        "Say we'll compare cover and send a quote within two working days, and that we may call with a question or two.\n" +
        "Do not quote a price, recommend an insurer or say what is or isn't covered. Under 110 words, friendly and clear.",
      delivery: "email",
      subject: "Your quote request",
      review: "always",
    },
    aiClassify: true,
  },
  {
    slug: "legal-consultation-request",
    name: "Free Legal Consultation Request",
    topic: "Legal and finance",
    icon: "calendar-check",
    accent: "var(--red-100)",
    blurb: "Book a free first conversation: the area of law, a few lines on the matter and the times that suit.",
    audience: "Law firms, legal clinics and advice centres",
    welcome: {
      title: "Book a free consultation",
      message: "Two short pages, about three minutes. Nothing you write here commits you to anything.",
      button: "Start",
    },
    thanks: {
      title: "Thank you",
      message: "We'll call you within two working days to arrange your consultation.",
    },
    blocks: [
      f("name", "Your name", { key: "client_name", required: true }),
      f("email", "Your email", { key: "email", required: true }),
      f("phone", "Your phone number", { key: "phone", required: true }),
      f("dropdown", "What area of law is it?", {
        key: "area",
        required: true,
        options: ["Family", "Employment", "Housing or property", "Immigration", "Consumer or debt", "Wills and estates", "Something else"],
      }),
      f("long-text", "Briefly, what is it about?", {
        key: "summary",
        required: true,
        help: "A few lines is enough. Leave out anything you'd rather say in person.",
      }),
      f("short-text", "The other party's name, if there is one", {
        key: "other_party",
        help: "So we can check we're free to help you.",
      }),
      f("yes-no", "Is there a deadline or hearing date?", { key: "has_deadline" }),
      f("date", "When is it?", { key: "deadline" }),
      page("The consultation"),
      f("single-choice", "How would you like to talk?", {
        key: "format",
        options: ["By phone", "By video call", "In person"],
      }),
      f("multi-choice", "Which times usually suit you?", {
        key: "times",
        options: ["Weekday mornings", "Weekday afternoons", "Weekday evenings", "Saturday mornings"],
      }),
      f("yes-no", "Would you like an interpreter?", { key: "interpreter" }),
      f("short-text", "Which language?", { key: "language" }),
      f("yes-no", "Is it all right to leave a voicemail?", { key: "voicemail" }),
    ],
    logic: [
      {
        name: "Ask for the date only when there is a deadline",
        when: [{ q: "has_deadline", op: "is", value: "Yes" }],
        action: "show",
        target: "deadline",
      },
      {
        name: "Ask for the language only when an interpreter is needed",
        when: [{ q: "interpreter", op: "is", value: "Yes" }],
        action: "show",
        target: "language",
      },
    ],
    aiReply: {
      prompt:
        "Write from [your firm name] to someone who has asked for a free consultation.\n" +
        "Thank them by first name and name the area of law in plain words. Say the free consultation lasts [length, for example 20 minutes] and that we'll call within two working days to arrange it, at one of the times they picked.\n" +
        "If they gave a deadline or hearing date, say we've noted it. If they asked for an interpreter, say we'll arrange one.\n" +
        "Give no legal advice and make no comment on their situation. Under 120 words, kind and plain.",
      delivery: "email",
      subject: "Your free consultation",
      review: "always",
    },
    aiClassify: true,
  },
];
