/**
 * The privacy policy and terms of service, as authored in the design.
 *
 * Both are plain-English and accurate to how the product actually behaves, but
 * the retention windows, the governing-law clause and the liability paragraph
 * have not been through a lawyer. Have them reviewed before launch.
 *
 * Livoform is operated by Space Cherries LLC (src/lib/operator.ts), the "we"
 * of every document here. The legal pages link the company name to its site.
 */

import { OPERATOR, OPERATOR_ADDRESS } from "../lib/operator";

export type LegalSection = {
  id: string;
  title: string;
  paras?: string[];
  bullets?: string[];
  /** Blocks of code, shown after the text - the API docs use these. */
  code?: string[];
};

/** The terms named the operator, Space Cherries LLC, and Virginia law. */
export const LEGAL_UPDATED = "27 November 2026";
/** The privacy policy moved on with the security work: spam check, email limits, retention, where data lives. */
export const PRIVACY_UPDATED = "27 November 2026";
/** The data processing agreement moved on with the security measures and where data lives. */
export const DPA_UPDATED = "27 November 2026";

export const PRIVACY: LegalSection[] = [
  {
    id: "what-this-covers",
    title: "What this covers",
    paras: [
      "Livoform is a form builder. You write questions, share a link, and the answers come back to you. This policy explains what we do with two different sets of data: the information about you as a Livoform user, and the answers your respondents send through your forms.",
      "The two are treated differently, and the difference matters. Your account is ours to look after. The answers in your forms are yours. We hold them on your behalf and do not use them for anything of our own.",
      `Livoform is operated by ${OPERATOR.name}, ${OPERATOR_ADDRESS} ("we", "us"). ${OPERATOR.name} is responsible for your account data.`,
    ],
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    paras: ["Four things, and nothing else:"],
    bullets: [
      "Your account. A name, an email address, how you sign in (a hashed password, a passkey's public key, or your Google account if you sign in with Google), and a company name if you choose to add one. A company is optional and most people never add one.",
      "Your forms and their answers. Questions, themes, settings, every response, and any file somebody uploads (up to 20 MB per file on Free, more on paid plans). Web pages and scripts (HTML, SVG, XML and JavaScript files) cannot be uploaded to a form.",
      "Technical records. Sign-in times, the pages you opened in the app, the browser and rough location (city level) a request came from, and errors. We keep these to work out what broke and to spot someone attacking the service.",
      "What you set up and send us. If you turn on push notifications, the address your browser gives us to reach that device. If you connect a service such as Google Sheets or Notion, the token it issues, stored encrypted. If you write to support, even without an account, your name, email address and message.",
    ],
  },
  {
    id: "what-we-do-with-it",
    title: "What we do with it",
    paras: [
      "We use your account data to sign you in, send the notifications you asked for, and answer you when you contact support. We use the technical records to keep the service up and to investigate abuse.",
      "We do not sell anything to anyone. We do not run advertising, we do not build profiles of your respondents, and we do not train anything on your responses.",
    ],
  },
  {
    id: "answers-belong-to-you",
    title: "The answers belong to you",
    paras: [
      "When somebody fills in your form, you decide what was asked and what happens next; we store it and show it back to you. In data-protection language you are the controller and we are the processor.",
      "That means two practical things. If a respondent asks us to delete their answer, we will point them to you, because it is your record to delete. And if you ask for something sensitive, it is on you to have a reason and to say so on the form.",
    ],
  },
  {
    id: "who-else-sees-it",
    title: "Who else touches it",
    paras: [
      "A small number of companies handle data for us because they run the machines: Convex and Vercel host Livoform, Resend delivers its email, Polar handles billing for paid plans, Google's Gemini models power the AI features, Cloudflare runs the spam check on forms that have it on (see Cookies), and Sentry receives reports of errors anywhere on Livoform, published forms included (what went wrong, without answers or account details). They are bound to use it only to provide that service. If you allow it on our public pages, Google Analytics also receives visit data from those pages (see Cookies).",
      "AI features send Google only what they need. When you ask Livoform AI something, it sends your prompt, the form you are working on, and what is on the page you have open, so it can answer about it. That page can show respondents' names, email addresses, phone numbers and answers, and when it does, they are sent too. When you ask it to read a form's responses, it sends counts and written answers without names, email addresses or phone numbers. If you turn on Livoform AI on a live form, the questions people ask it are sent with the form's own text, and nothing they have answered. Staff using Livoform AI in Livoform's own admin console send the page they have open, and each question is recorded. If you turn on AI replies, AI logic or AI insights for a form, each response to it is sent as it arrives, so the reply, decision or summary can be written. If you ask for a voice question's recordings to be written out, each recording is sent once, to be transcribed. If you turn on search by meaning for a form, each response's answers, without names, email addresses or phone numbers, are sent once to be indexed. Google may not use any of it to train its models.",
      "Apps you connect, such as an AI assistant you allow to use your Livoform, can read and change what you let them on the consent screen, and nothing else. What they do with it is between you and them. You can disconnect any of them in Settings → Developers.",
      "Services you connect to a form, such as Slack, Google Sheets, Notion, Airtable, HubSpot or your own Stripe account, receive the responses you send them, and what they do with them is between you and them. The keys and sign-in tokens Livoform keeps for them are stored encrypted.",
      "If you turn on push notifications, each one reaches your device through your browser's push service (run by Apple, Google, Microsoft or Mozilla). It is encrypted on the way, so that service cannot read it.",
      "Before Livoform sends anything to a webhook, an app's sign-in document or a push service, it looks up the address's name with Cloudflare's DNS service, to make sure it points to the public internet. Cloudflare sees the name being looked up, nothing else.",
      "When something goes wrong, the error is reported to Sentry, from the website and from Livoform's back end. Reports carry the error and where it happened, with links stripped of tokens and email addresses masked; never answers or account details.",
      "Livoform staff can reach your account for support: to answer a ticket, look into a report, or investigate abuse. When they do, it is logged, and a support view is read-only: staff can see what you see and change nothing.",
    ],
  },
  {
    id: "how-long",
    title: "How long we keep it",
    bullets: [
      "Responses stay until you delete them. A deleted response waits in Recently deleted for 30 days, where it can be restored, then is erased. Deleting a form moves it to Deleted, where it sits for 60 days before it goes for good.",
      "Close your account and everything (forms, responses, uploads) is removed within 30 days.",
      "A file uploaded to a form, profile or theme that never ends up attached to anything (a form left before it was sent, a picture picked and then cancelled) can be removed after 7 days.",
      "Opening a password-protected form lasts 12 hours in that browser, and ends as soon as the owner changes the password.",
      "Technical records are kept for 12 months, then deleted.",
    ],
  },
  {
    id: "your-choices",
    title: "What you can do about it",
    paras: ["At any time, without asking us:"],
    bullets: [
      "Export every response as CSV, Excel, JSON or PDF.",
      "Delete a response, a form, or your whole account, from Settings.",
      "Turn off any email we send you, including the weekly report.",
      "Correct anything about you that is wrong, in Settings → Account.",
    ],
  },
  {
    id: "emails-to-respondents",
    title: "Emails to the people who answer",
    paras: [
      "A form can send the person who answered a confirmation, an AI-written reply or their quiz results. These go only to the address typed into the form's own email question, never to an address taken from anywhere else. An address left for “save and finish later” is used only for that link and one reminder.",
      "To stop forms being used to send mail to strangers, there are daily limits: no address receives more than 5 of these emails a day from all of Livoform, and an account's forms together send at most {mails:free} a day on Free, {core:{mails:core} on {plan:core}, }{mails:pro} on {plan:pro} and {mails:business} on Business. Past a limit the email is skipped and noted in the form's email log; the response itself is always kept.",
    ],
  },
  {
    id: "how-we-protect-it",
    title: "How we protect it",
    bullets: [
      "Everything travels over HTTPS, and browsers are told to use nothing else.",
      "Passwords are never stored in readable form. Form passwords are stored with a deliberately slow hash, and wrong guesses are limited.",
      "Two-factor sign-in with an authenticator app, or a passkey, is available on every account. Wrong codes lock the code step for a while that grows with each lock, and you are told when it happens.",
      "Keys and tokens Livoform holds for you (your Stripe key, connected services, your authenticator secret) are encrypted with a key kept apart from the database.",
      "Every Livoform staff account must use two-factor, and staff access to an account is logged.",
      "Public forms, sign-in and the API are rate-limited, and a firewall limits how fast any one address can send requests.",
    ],
  },
  {
    id: "cookies",
    title: "Cookies",
    paras: [
      "Inside the app, Livoform sets a few cookies of its own: two keep you signed in, one remembers your time zone so dates show in your local time, and signing in with Google sets a short-lived one for that step.",
      "Your published forms set no cookies. To stop duplicate and automated submissions, a form keeps a random device code in the respondent's browser storage. It identifies a browser, not a person, and it is never shared or used for advertising. On {plan:analytics.full}, a form also records where each response came from (the link, a QR code or the referring site) and what kind of device sent it, for the form's own analytics.",
      "When a form's spam protection is on, Cloudflare Turnstile checks that a person, not a script, is sending it. Cloudflare sees the respondent's browser and connection for that check only, and does not use it for advertising. When Turnstile cannot run (it is blocked, or the browser is old), the respondent's browser solves a puzzle from Livoform instead, which takes a second or two and sends nothing about them anywhere.",
      "On our public pages (the homepage, templates, help and the rest of livoform.com outside the app), we use Google Analytics to count visits and see which pages people find useful, but only if you say yes. Until you do, it is not loaded at all: no script, no cookie, nothing sent to Google. If you accept, it sets a few cookies whose names begin with _ga, which last up to two years. Google's advertising features are switched off.",
      "Your answer is remembered in your browser, not in a cookie. To change it, use Cookie settings at the foot of any public page; withdrawing removes the Google Analytics cookies.",
    ],
  },
  {
    id: "where-data-lives",
    title: "Where the data lives",
    paras: [
      "On servers in the United States. If you are somewhere else, your data crosses a border to reach us, under the standard contractual clauses our providers sign.",
    ],
  },
  {
    id: "children",
    title: "Children",
    paras: [
      "Livoform is not for people under 16. If you run a form aimed at children, that is your responsibility and you need the right consent to do it.",
    ],
  },
  {
    id: "changes-and-contact",
    title: "Changes, and how to reach us",
    paras: [
      "If we change anything that affects you, we will tell you in the app and by email before it takes effect. Not quietly, and not after the fact.",
      "Questions, requests and complaints go to privacy@livoform.com. We answer within five working days.",
      `By post: ${OPERATOR.name}, ${OPERATOR_ADDRESS}.`,
    ],
  },
];

export const PRIVACY_FOOT =
  "If you want a copy of everything we hold about you, ask at privacy@livoform.com and we will send it as a single file.";

export const TERMS: LegalSection[] = [
  {
    id: "the-agreement",
    title: "The short version",
    paras: [
      "Use Livoform to build and share forms. Do not use it to hurt people. The Free plan costs nothing; {core:{plan:core}, }{plan:pro} and Business are paid by subscription through Polar, and you can cancel any time. We will do our best to keep it running, and we do not promise perfection.",
      "The rest of this page is the same thing said carefully. Using Livoform means you accept it.",
      `These terms are an agreement between you and ${OPERATOR.name}, which operates Livoform ("we", "us"), of ${OPERATOR_ADDRESS}.`,
    ],
  },
  {
    id: "your-account",
    title: "Your account",
    paras: [
      "An account belongs to one person. Keep your password to yourself, and turn on two-factor sign-in; anything done from your account is treated as done by you. If you invite collaborators to a form, you are responsible for what they do with it.",
      "You need to be 16 or older to have an account.",
    ],
  },
  {
    id: "what-you-may-not-do",
    title: "What you may not do",
    paras: ["A short list, and we enforce it:"],
    bullets: [
      "Ask for card numbers, bank details or passwords in a question. A form that takes payment does it through its payment step, where Stripe handles the card, not Livoform.",
      "Send unsolicited email, or use a form as the landing page for a spam campaign.",
      "Impersonate somebody else, or run a form designed to trick people into handing over credentials.",
      "Upload malware, or use a form to distribute it. Web pages and scripts cannot be uploaded to a form at all.",
      "Collect data about people where you have no lawful reason to, or where you have hidden what you are doing with it.",
      "Hammer the service with scripts, or work around a rate limit, a spam check or the daily limits on email to respondents.",
      "Use a form to send email to people who did not fill it in. Emails to respondents go only to the address in the form's own email question, and are limited each day (see the privacy policy).",
    ],
  },
  {
    id: "your-content",
    title: "Your forms stay yours",
    paras: [
      "You own your questions, your design and every response. You give us permission to store and display them, which is the only way a form tool can work. That permission ends when you delete the content or close your account.",
      "We will not use your forms in our marketing without asking you first.",
    ],
  },
  {
    id: "respondents",
    title: "The people who answer",
    paras: [
      "You decide what to ask, so you carry the duties that go with it: telling respondents who you are, why you are asking, and what happens to their answers; and having a lawful reason to hold what they send.",
      "Livoform gives you the tools: a description, a closing message, a confirmation email, an export and a delete button. Using them well is your part.",
    ],
  },
  {
    id: "availability",
    title: "What we promise about uptime",
    paras: [
      "We aim to keep Livoform up and to warn you before planned maintenance. We do not offer a service-level agreement on any plan. Forms stay live during most maintenance; when the dashboard is read-only we say so in advance.",
    ],
  },
  {
    id: "moderation",
    title: "Reported and locked forms",
    paras: [
      "Anyone can report a form. A Livoform admin reads the report and either dismisses it or locks the form, which stops it collecting while we look into it. We tell you when that happens and why.",
      "We can suspend an account that is breaking the rules in this page, and delete one that is doing it deliberately or repeatedly. Suspension stops your forms collecting; it does not delete what you have already collected.",
    ],
  },
  {
    id: "plans",
    title: "Plans and payment",
    paras: [
      "Livoform has {core:four|three} plans. Free costs nothing and has no time limit. {core:{plan:core}, }{plan:pro} and Business are subscriptions, monthly or yearly, at the prices on the pricing page.",
      "Paid plans are sold by Polar (polar.sh), who act as the merchant of record: they take the payment, charge any sales tax or VAT, and send the receipt, and their checkout terms apply to the purchase. A subscription renews automatically at the end of each period until you cancel it.",
      "You can cancel, or move between plans, any time from Settings → Plan. A cancelled plan stays on until the end of the period you have paid for and is not charged again. We do not refund part-used periods, except where the law requires us to.",
      "If a payment fails, Polar tries again; the plan stays on until the end of the period while it does. Moving to a lower plan never deletes anything: features that are not in the new plan stop, and everything you built or collected stays yours and exportable.",
      "We will give you at least 30 days' notice by email before changing the price of a plan you are on.",
    ],
  },
  {
    id: "liability",
    title: "Where our responsibility ends",
    paras: [
      "Livoform is provided as it is. We do not warrant that it will be uninterrupted or free of faults, and we are not liable for lost profits, lost data or business you did not win because a form was down. Where the law lets us cap liability, it is capped at what you paid us in the twelve months before the claim, which on the Free plan is nothing. Nothing in this page limits liability we cannot lawfully limit, including for death, personal injury or fraud.",
    ],
  },
  {
    id: "ending-it",
    title: "Ending it",
    paras: [
      "You can close your account whenever you like, from Settings. We can end this agreement if you break the rules above, or if we shut the service down. In that case we will give you at least 60 days to export everything.",
    ],
  },
  {
    id: "governing-law",
    title: "Which law applies",
    paras: [
      "These terms are governed by the laws of the Commonwealth of Virginia, USA, without regard to its conflict-of-law rules. Any dispute about them or about Livoform goes to the state or federal courts in Virginia, and both of us agree to those courts hearing it.",
      "If you use Livoform as a consumer, this does not take away the protection of the mandatory laws of the country where you live, or your right to bring a claim in your local courts.",
    ],
  },
  {
    id: "changes",
    title: "Changes to these terms",
    paras: [
      "We will post any change here and tell you in the app before it takes effect. Carrying on using Livoform after that means you accept the new version.",
      `Questions go to hello@livoform.com, or by post to ${OPERATOR.name}, ${OPERATOR_ADDRESS}.`,
    ],
  },
];

export const TERMS_FOOT =
  "This is written to be read, not to be impressive. If a term here conflicts with a right you have under your local law, your local law wins.";

/**
 * The data processing agreement. Business accounts accept it with the plan;
 * anyone may read it. Like the rest of this file it is plain English and has
 * not been through a lawyer - have it reviewed before relying on it.
 */
export const DPA: LegalSection[] = [
  {
    id: "parties",
    title: "Who this is between",
    paras: [
      `This agreement is between you, the Livoform customer who builds forms and collects responses (the controller), and ${OPERATOR.name}, which operates Livoform, of ${OPERATOR_ADDRESS} (the processor; "Livoform", "we"). It forms part of the terms of service and applies whenever Livoform processes personal data in the responses your forms collect.`,
      "It is included with the Business plan. Customers on any plan may rely on it; if your organisation needs a countersigned copy, ask from Settings → Controls or at livoform.com/contact.",
    ],
  },
  {
    id: "scope",
    title: "What we process, and why",
    bullets: [
      "Subject matter: the answers, files and contact details people give in your forms, and the account details of you and your team.",
      "Purpose: to host your forms, collect and store responses, send the emails you switch on, and give you the exports and connections you set up.",
      "Duration: for as long as you use Livoform, then as set out under deletion below.",
      "People concerned: the people who answer your forms, and your team members.",
    ],
  },
  {
    id: "instructions",
    title: "We act only on your instructions",
    paras: [
      "We process the data only to provide Livoform as you configure it. Your forms, settings, connections and exports are your instructions. We do not sell it, use it to advertise, or use your responses to train AI models. If we ever believe an instruction breaks data-protection law, we will tell you.",
    ],
  },
  {
    id: "confidentiality",
    title: "Confidentiality and staff access",
    paras: [
      "Everyone at Livoform who can reach customer data is bound to confidentiality. Staff reach an account only to answer a ticket, look into a report or investigate abuse; that access is read-only in the product and is logged.",
    ],
  },
  {
    id: "security",
    title: "Security measures",
    bullets: [
      "Data is encrypted in transit (TLS, with HSTS) and at rest by our hosting providers.",
      "Secrets Livoform holds for you (Stripe keys, tokens for connected services, two-factor secrets) are additionally encrypted with AES-256-GCM, under a key kept apart from the database.",
      "Account passwords are never stored in readable form; form passwords use a slow, salted hash (PBKDF2) and limited guesses; API keys are kept only as hashes.",
      "Two-factor sign-in (authenticator app or passkey) is available to every account, with lockouts that grow after repeated wrong codes. Every Livoform staff account must use it.",
      "Access to production systems is limited to the people who run Livoform, and staff access to a customer account is read-only in the product and logged.",
      "Public forms, sign-in and the API are rate-limited, a web application firewall limits request rates per address, and form submissions pass a spam check.",
      "Outgoing requests to addresses you give (webhooks and similar) go only to the public internet, checked by a DNS lookup before each one, and what the other server replies is not stored.",
      "Emails to respondents go only to the form's own email question, under daily limits per address and per account.",
      "Uploads that are web pages or scripts are refused; errors are reported with tokens and email addresses removed; dependencies are checked for known vulnerabilities and the code for committed secrets on every change.",
      "Business accounts get an audit log of who did what, automatic deletion after a period you choose, and Google sign-in required for everyone at their email domain.",
    ],
  },
  {
    id: "subprocessors",
    title: "Subprocessors",
    paras: ["We use these companies to run Livoform. Each is bound to protect the data at least as well as this agreement requires:"],
    bullets: [
      "Convex: database, file storage and back-end hosting.",
      "Vercel: hosting for the website and the forms.",
      "Resend: delivery of the emails Livoform sends.",
      "Cloudflare: the Turnstile spam check on forms with spam protection on, which sees the respondent's browser and connection, never their answers; and DNS lookups of the addresses Livoform sends webhooks and similar requests to, which see only the name looked up.",
      "Sentry: reports of errors anywhere on Livoform (the website, published forms and the back end), with links stripped of tokens, email addresses masked, and without answers or account details.",
      "Polar: billing for Livoform plans (your account details only, never your responses).",
      "Google (Gemini): the AI features. It receives your prompts, the form and the page you have open when you use Livoform AI, including any respondents' names, emails, phone numbers and answers that page shows; responses without names, emails or phone numbers when you ask it to read them; the questions people ask on a live form with Livoform AI turned on, with the form's own text; each response to a form with AI replies, AI logic or AI insights turned on; voice recordings on questions set to be written out; and, for forms with search by meaning on, each response's answers without contact details. It may not use the data to train its models.",
    ],
  },
  {
    id: "changes-to-subprocessors",
    title: "Changes to subprocessors",
    paras: [
      "We will list any new subprocessor on this page and tell Business accounts in the app at least 30 days before it starts. If you object on reasonable data-protection grounds, you may end your plan and we will refund the unused part of it.",
    ],
  },
  {
    id: "your-own-services",
    title: "Services you connect yourself",
    paras: [
      "Webhooks, Slack, Discord, Microsoft Teams, Google Sheets, Notion, Airtable, HubSpot, Stripe payments, the API and the AI assistants you connect send data where you tell them to. Those services are yours to choose, and your agreement with them, not this one, covers what they do with it.",
      "Push notifications reach a device through its browser’s push service (run by Apple, Google, Microsoft or Mozilla), encrypted on the way so that service cannot read them.",
    ],
  },
  {
    id: "helping-you",
    title: "Helping you with requests and incidents",
    bullets: [
      "Requests from the people who answered your forms to see, correct or delete their answers can be handled by you in the app. If one comes to us, we pass it to you.",
      "If we learn of a breach affecting your data, we will tell you without undue delay, and within 72 hours, with what we know and what we are doing.",
      "We will give you the information you reasonably need for a data-protection impact assessment or to answer a regulator.",
    ],
  },
  {
    id: "transfers",
    title: "International transfers",
    paras: [
      "Data is stored in the United States. Where data leaves the EEA, the UK or Switzerland, transfers rely on the standard contractual clauses our providers have signed.",
    ],
  },
  {
    id: "deletion",
    title: "Deletion at the end",
    paras: [
      "You can export and delete your data at any time. When you close your account, everything (forms, responses, uploads) is removed within 30 days.",
    ],
  },
  {
    id: "audits",
    title: "Audits",
    paras: [
      "We will answer reasonable written questions about how we protect your data, once a year or after an incident. On-site audits are by agreement, at your cost.",
    ],
  },
];

export const DPA_FOOT =
  "Where this agreement and the terms of service disagree about personal data, this agreement wins. Questions go to hello@livoform.com.";

/** /security: how Livoform protects accounts, forms and responses, for anyone deciding whether to trust it. */
export const SECURITY_UPDATED = "3 November 2026";

export const SECURITY: LegalSection[] = [
  {
    id: "overview",
    title: "The short version",
    paras: [
      "Your forms and the answers in them are yours, and keeping them safe is part of the product, not an add-on. This page says what Livoform does to protect them, in plain words. What it says is how Livoform works today; when that changes, this page changes with it.",
      `Livoform is operated by ${OPERATOR.name}, ${OPERATOR_ADDRESS}.`,
    ],
  },
  {
    id: "accounts",
    title: "Your account",
    bullets: [
      "Sign in with a password, Google, or a passkey (Face ID, a fingerprint or your device's PIN).",
      "Two-factor sign-in with an authenticator app is available on every plan, with recovery codes that each work once. A passkey counts as two-factor on its own.",
      "Wrong two-factor codes lock the code step for 5 minutes, then longer each time, up to a day. It counts across all your browsers, and you are told the first time it happens.",
      "Passwords are never stored in readable form, and the secret behind your authenticator app is encrypted.",
      "You get an email and an in-app notice when your account is signed in from a browser it hasn't used before, and you can sign out every other session from Settings.",
      "On Business, require everyone with an address at your email domain to sign in with Google.",
    ],
  },
  {
    id: "forms",
    title: "Your forms",
    bullets: [
      "Every form is served over HTTPS, and browsers are told to use nothing else.",
      "A spam check on every form (on by default) stops automated submissions: Cloudflare Turnstile, usually unseen, or a puzzle the browser solves by itself in a second or two when Turnstile can't run. Nobody is asked to tick a box.",
      "Submissions, uploads and password guesses are limited per form and per device, and a firewall limits how fast any one address can send requests.",
      "A form can have a password. It is stored with a deliberately slow hash, wrong guesses are limited, and changing it closes the form to everyone who opened it before.",
      "People answering can't upload web pages or scripts, whatever the question accepts.",
      "Your own CSS stays inside your form and can load only your own files and Google Fonts.",
    ],
  },
  {
    id: "email",
    title: "Email to the people who answer",
    paras: [
      "A form's confirmations, AI replies and quiz results go only to the address typed into the form's own email question, so a form can't be used to send mail to strangers. No address receives more than 5 such emails a day from all of Livoform, and an account's forms together send at most {mails:free} a day on Free, {core:{mails:core} on {plan:core}, }{mails:pro} on {plan:pro} and {mails:business} on Business. Every email sent, and every one skipped, is in the form's email log.",
    ],
  },
  {
    id: "data",
    title: "Your data",
    bullets: [
      "Everything is encrypted in transit and at rest. Keys and tokens Livoform holds for you (your Stripe key, sign-ins to Google Sheets, Notion, Airtable and HubSpot) are encrypted again with a key kept apart from the database.",
      "API keys are stored only as hashes and can do only what you ticked when you made them. Apps you connect see only what you allowed on the consent screen.",
      "Webhooks are signed so you can check they came from Livoform, and they go only to public addresses, checked before every delivery.",
      "Data is stored in the United States, with Convex and Vercel. The full list of companies that help run Livoform is in the data processing agreement.",
      "Livoform doesn't sell data, show advertising, or train AI on your responses. Livoform AI sends Google's Gemini models only what a request needs, as the privacy policy describes.",
      "Delete a response, a form or your account whenever you like. Deleted responses can be restored for 30 days, then are erased. On Business, set responses to delete themselves after a period you choose.",
    ],
  },
  {
    id: "staff",
    title: "Livoform staff",
    bullets: [
      "Only the people who run Livoform can reach production systems, and every staff account must use two-factor.",
      "Staff look at an account only to answer a ticket, look into a report or investigate abuse. That view is read-only and every visit is logged.",
      "Business accounts get an audit log of who did what in their own company.",
    ],
  },
  {
    id: "engineering",
    title: "How Livoform is built",
    bullets: [
      "Every change is checked before it ships: typechecks, more than 200 automated tests, browser tests, a scan for keys or tokens committed by mistake, and a check of every package the app ships against known vulnerabilities.",
      "Dependencies are watched, and updates for known vulnerabilities are proposed automatically.",
      "Errors are reported so they can be fixed, with tokens removed from links and email addresses masked; answers are never included.",
    ],
  },
  {
    id: "report",
    title: "Found a problem?",
    paras: [
      "If you think you've found a security problem in Livoform, write to hello@livoform.com with “Security” in the subject, what you found and how to see it. Please give us a chance to fix it before telling anyone else. We answer within five working days, and we'll tell you when it's fixed.",
    ],
  },
];

export const SECURITY_FOOT =
  "For the legal detail, read the privacy policy and the data processing agreement. Questions go to hello@livoform.com.";
