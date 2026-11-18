/**
 * The landing page's content.
 *
 * One continuous story on Client onboarding / Maya Okafor / Northstar website
 * redesign - 8 of 11 questions, 72.5%, 2 minutes ago - reused across every
 * section, so the page reads as one form travelling through the product.
 *
 * The four brand marks (Northstar, Merrow, Velto, Fieldnote) are invented and
 * appear only as selectable answers inside a form question. They are never
 * presented as customer proof.
 */

/** Glyphs for the field types the phone hero lists. */
export const FIELD_ICONS: Record<string, string> = {
  "Short text": "type",
  "Long text": "message-square",
  Number: "sliders-horizontal",
  Email: "at-sign",
  Phone: "user",
  Website: "globe",
  Name: "user",
  "Multiple choice": "list-checks",
  Dropdown: "compass",
  Rating: "star",
};

/** The small form pieces that float around the hero headline and lean with the pointer. */
export const FLOATIES = [
  { kind: "check", depth: 26, pos: { left: "6%", top: "24%" } },
  { kind: "toggle", depth: 40, pos: { right: "9%", top: "20%" } },
  { kind: "radio", depth: 18, pos: { left: "11%", bottom: "24%" } },
  { kind: "stars", depth: 34, pos: { right: "12%", bottom: "27%" } },
  { kind: "field", depth: 14, pos: { left: "3%", top: "52%" } },
  { kind: "upload", depth: 30, pos: { right: "4%", top: "56%" } },
] as const;

export const LANDING_FAQS = [
  {
    q: "Is Livoform free?",
    a: "Yes. Unlimited forms, responses and members, free for as long as you like, with AI for 3 new forms and 10 edits a month. {core:{plan:core} is {price:core} and {plan:pro}, with AI, {price:pro} a month for the whole company|{plan:pro} is {price:pro} a month for the whole company}, and Business {price:business} a seat a month, paid for each company on its own.",
  },
  {
    q: "What can the AI do?",
    a: "Livoform AI sits in the corner of every screen. It builds a form from a sentence (or, on {plan:ai.brief}, a brief or a document), edits questions, logic and themes when you ask, answers about the page you have open and acts on it once you confirm, in any language. On {plan:logic.ai} it also decides where someone goes next from what they wrote, writes a personal reply to every response, reports on what your responses say, and can answer people's questions on your live forms.",
  },
  {
    q: "What happens when the AI allowance runs out?",
    a: "The allowance is one monthly pool the company shares, and on Business each seat adds to it. When it runs out you can buy AI credits, from $5 for 100, and they last a year. Nothing stops working without you knowing.",
  },
  {
    q: "Does it do conditional logic?",
    a: "Rules read like sentences: when someone answers this way, jump ahead or back, finish the form, or show or hide a question. {plan:logic.calc} adds calculations and several endings{core:, and {plan:logic.ai} AI logic that reads what people wrote|, and AI logic that reads what people wrote}.",
  },
  {
    q: "Can I take payments?",
    a: "On {plan:payments}, through your own Stripe account: a fixed amount, the total your form works out, or what people choose to pay, with quantities, promotion codes and Stripe Tax. Answers arrive once they are paid for, the money goes straight to you, and Livoform takes no cut.",
  },
  {
    q: "Does it work with Claude or ChatGPT?",
    a: "Yes, on every plan. Connect Livoform and your assistant can build forms, publish them when you say, and show you your forms and responses right in the chat. You can also let people's AI agents fill in the forms you choose.",
  },
  {
    q: "Can my team work on forms together?",
    a: "Each company has members who work on every form, as Admin, Editor or Viewer. Members are free on {core:Free, {plan:core} and {plan:pro}|Free and {plan:pro}}; on Business each is a seat. Guests invited to one form are always free.",
  },
  {
    q: "What about people who do not finish?",
    a: "Livoform keeps half-finished answers and marks them, leaves them out of your finish rate, and gives each one a link you can send back so the person can carry on. This works on every plan.",
  },
  {
    q: "How do I cancel?",
    a: "Turn off auto-renew in Settings → Plan. It takes one click, with no survey and no call. The plan runs to the end of the period you paid for, and nothing is deleted.",
  },
];

/** Things people want to know before they trust a form builder with their answers. */
export const TRUST_POINTS: { icon: string; title: string; body: string; href?: string }[] = [
  { icon: "receipt", title: "Billing by Polar", body: "Polar is the merchant of record: they take the card, add the tax and send the receipt." },
  { icon: "credit-card", title: "Your money, your Stripe", body: "Payments go straight to your own Stripe account. Livoform never holds them and takes no cut." },
  { icon: "check", title: "Cancel in one click", body: "Turn off auto-renew and the plan runs to the end of what you paid for. There is no survey and no call." },
  {
    icon: "shield",
    title: "Security built in",
    body: "A spam check with no tick box and per-device limits on every form, two-factor and passkeys for your account, and data stored in the United States.",
    href: "/security",
  },
];
