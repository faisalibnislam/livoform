import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bell,
  Bot,
  Check,
  CreditCard,
  FileDown,
  GitBranch,
  Globe,
  Inbox,
  KeyRound,
  LayoutTemplate,
  Link2,
  Minus,
  Palette,
  Undo2,
  ScrollText,
  ShieldCheck,
  Smartphone,
  Users,
  Webhook,
} from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { PublicPage } from "@/components/site/PublicPage";
import { PricingPlans } from "@/components/site/PricingPlans";
import { Reveal } from "@/components/site/Reveal";
import { PriceCalculator } from "@/components/pricing/PriceCalculator";
import { CreditPicker } from "@/components/pricing/CreditPicker";
import { ApproveDemo } from "@/components/pricing/ApproveDemo";
import { AiBuildScene } from "@/components/site/scenes/AiBuildScene";
import { ReplyScene } from "@/components/site/scenes/ReplyScene";
import { InsightsScene } from "@/components/site/scenes/InsightsScene";
import { BrandScene } from "@/components/site/scenes/BrandScene";
import { PaymentScene } from "@/components/site/scenes/PaymentScene";
import { ConnectScene } from "@/components/site/scenes/ConnectScene";
import { JsonLd, breadcrumb, faqPage, softwareApp } from "@/components/site/JsonLd";
import { SITE_URL } from "@/lib/site";
import { coreOnSale } from "@/lib/onSale";
import { priceNote, shownPlans } from "@/components/plan/PlanCards";
import { CREDIT_COST, FEATURES, PLANS, perSeat, planIncludes, type Feature, type PlanId } from "@convex/model/plans";
import { API_RATE } from "@convex/model/apiAuth";
import { PER_ACCOUNT, PER_RECIPIENT } from "@convex/model/mailCaps";

import { AiGlyph, AiIcon } from "@/components/brand/AiIcon";
import { NoAiBadge } from "@/components/plan/NoAiBadge";
/** Core is shown once it is on sale; the page is rebuilt every few minutes to notice. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const core = await coreOnSale();
  const TITLE = core ? "Form builder pricing: Free, Core, Pro, Business" : "Form builder pricing: Free, Pro and Business";
  // Kept under 160 characters, where search results cut descriptions off.
  const DESCRIPTION = `Free for unlimited forms, responses and members.${
    core ? ` Core $${PLANS.core.price.month}/mo for your brand.` : ""
  } Pro $${PLANS.pro.price.month}/mo for the whole company with your domain and AI. Business $${PLANS.business.price.month} a seat.`;
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: `${SITE_URL}/pricing` },
    openGraph: {
      type: "website",
      siteName: "Livoform",
      url: `${SITE_URL}/pricing`,
      title: TITLE,
      description: DESCRIPTION,
    },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  };
}

/** What every plan has, Free included. */
const EVERYONE: { icon: typeof Check; title: string; line: string; soon?: boolean }[] = [
  { icon: Inbox, title: "Unlimited forms and responses", line: "There is no cap to hit, so an upgrade never comes as a surprise." },
  { icon: GitBranch, title: "Pages and conditional logic", line: "Every question type, voice included; skip, show, hide and jump back." },
  { icon: Undo2, title: "Undo and redo", line: "The last 40 changes to questions, pages and logic." },
  { icon: Palette, title: "Themes and your logo", line: "Colours, type and layout that look like you." },
  { icon: Link2, title: "Your own link", line: "livoform.com/you/your-form, embeds and QR codes." },
  { icon: Bot, title: "AI assistants and agents", line: "Livoform in Claude and ChatGPT; forms agents can fill in." },
  { icon: Bell, title: "Notifications and routing", line: "The right answers to the right inbox." },
  { icon: BarChart3, title: "Analytics and drop-off", line: "Views, completions and where people stop." },
  { icon: FileDown, title: "Partial responses and exports", line: "Half-finished answers kept; CSV, JSON and PDFs any time." },
  { icon: KeyRound, title: "Passkeys and two-factor", line: "Sign in with Face ID or a fingerprint." },
  { icon: ShieldCheck, title: "Spam protection", line: "Cloudflare Turnstile, or a puzzle the browser solves, plus per-device limits." },
  { icon: Smartphone, title: "Push notifications", line: "New responses and mentions on your phone." },
];

/** Built and switching on soon: shown, and labelled so. */
const SOON = new Set<string>([]);
/** Rows that are not plan features yet, under the group they will join. */
const SOON_ROWS: { group: string; label: string; pro: boolean }[] = [];

const ALLOWANCES: { label: string; note?: string; value: (p: PlanId) => number | null; show: (p: PlanId) => string }[] = [
  {
    label: "New forms built by AI",
    note: "A month, per seat on Business",
    value: (p) => PLANS[p].ai.builds,
    show: (p) => (PLANS[p].ai.builds ? String(PLANS[p].ai.builds) : "None"),
  },
  {
    label: "AI edits to questions, logic and themes",
    note: "A month, per seat on Business",
    value: (p) => PLANS[p].ai.edits,
    show: (p) => (PLANS[p].ai.edits ? String(PLANS[p].ai.edits) : "None"),
  },
  {
    label: "Responses AI works on",
    note: "Replies, AI logic and pulled facts",
    value: (p) => PLANS[p].ai.responses,
    show: (p) => (PLANS[p].ai.responses ? String(PLANS[p].ai.responses) : "None"),
  },
  {
    label: "AI insights reports",
    note: "A month, per seat on Business",
    value: (p) => PLANS[p].ai.reports,
    show: (p) => (PLANS[p].ai.reports ? String(PLANS[p].ai.reports) : "None"),
  },
  { label: "Largest upload", note: "Each file a respondent sends", value: (p) => PLANS[p].uploadMb, show: (p) => `${PLANS[p].uploadMb} MB` },
  {
    label: "Emails to respondents",
    note: `A day, for an account’s forms together; at most ${PER_RECIPIENT.max} a day to any one address`,
    value: (p) => PER_ACCOUNT[p].max,
    show: (p) => PER_ACCOUNT[p].max.toLocaleString("en-GB"),
  },
  {
    label: "API requests",
    note: "A minute, across all your keys and apps",
    value: (p) => API_RATE[p === "free" ? "free" : "paid"].max,
    show: (p) => String(API_RATE[p === "free" ? "free" : "paid"].max),
  },
  {
    label: "Guests on a form",
    note: "Besides the company’s members",
    value: (p) => PLANS[p].collaborators,
    show: (p) => (PLANS[p].collaborators === null ? "Unlimited" : String(PLANS[p].collaborators)),
  },
  {
    label: "Version history",
    value: (p) => PLANS[p].historyDays,
    show: (p) => (PLANS[p].historyDays === null ? "Forever" : PLANS[p].historyDays === 365 ? "1 year" : `${PLANS[p].historyDays} days`),
  },
];

/** A bar's length: unlimited is full, the rest against the largest finite value in the row. */
function barFor(row: (typeof ALLOWANCES)[number], p: PlanId) {
  const v = row.value(p);
  if (v === null) return 100;
  const all = (["free", "core", "pro", "business"] as const).map((x) => row.value(x));
  const finite = all.filter((x): x is number => x !== null);
  const max = Math.max(...finite, 1) * (finite.length < all.length ? 1.25 : 1);
  return v === 0 ? 0 : Math.max(8, Math.round((v / max) * 100));
}

/** Who each plan suits, for "Which plan is right for me?". Core shows once it is on sale. */
const PICKS: { plan: PlanId; who: string; points: string[] }[] = [
  {
    plan: "free",
    who: "You are starting out, or need a few good forms without a bill.",
    points: ["Unlimited forms and responses", "Logic, themes and exports", "A little AI to get going"],
  },
  {
    plan: "core",
    who: "You want a polished, branded form tool, and prefer to read and reply to every answer yourself.",
    points: ["Your domain, brand and payments", "Every connection and calculation", "AI-free for the whole company"],
  },
  {
    plan: "pro",
    who: "You would like Livoform AI to build forms, reply to people and find patterns for you.",
    points: ["Everything in Core", "AI replies, AI logic and insights", "Livoform AI on your live forms"],
  },
  {
    plan: "business",
    who: "A team that needs approvals, an audit log and company sign-in.",
    points: ["Everything in Pro", "Bigger AI allowance on every seat", "Shared templates and retention rules"],
  },
];

/** Pro's points while Core is not shown, so they don't lean on it. */
const PRO_ALONE = ["Your domain, brand and payments", "AI replies, AI logic and insights", "Livoform AI on your live forms"];

function faqs(core: boolean) {
  const b = PLANS.business;
  return [
    ...FAQS.slice(0, 2),
    {
      q: "Is Pro priced per seat?",
      a: `No. ${core ? `Core is $${PLANS.core.price.month} a month and ` : ""}Pro is $${PLANS.pro.price.month} a month for the whole company, however many members it has. Only Business is per seat: every member is one, you included, at $${b.price.month} a month each, so a company of three on Business pays $${b.price.month * 3}. Its seats follow your members. Guests invited to a single form are free on every plan.`,
    },
    ...(core
      ? [
          {
            q: "What is Core?",
            a: `The complete form builder with your own brand and tools, for $${PLANS.core.price.month} a month or $${PLANS.core.price.year} a year for the whole company: your own domain, no “Powered by Livoform”, payments, webhooks and every connection, calculations, quizzes and Excel export. It is AI-free by design: Livoform AI is switched off for the company, including the AI form building Free has, so nothing you collect is sent to an AI model. If you want Livoform AI later, Pro adds it, and you can switch back whenever you like.`,
          },
        ]
      : []),
    {
      q: "Can I use Livoform without AI?",
      a: core
        ? "Yes. On every plan, Livoform AI only works when someone asks it to, so you can build, publish and read responses entirely by hand. If you want it off for good, choose Core: Livoform AI is switched off for the whole company, so nobody can turn it on by accident and nothing you collect is sent to an AI model. You keep the full builder, your own brand, payments and every connection."
        : "Yes. On every plan, Livoform AI only works when someone asks it to, so you can build, publish and read responses entirely by hand. AI replies, AI logic and insights are off on a form until you switch them on.",
    },
    ...FAQS.slice(2),
  ];
}

const FAQS = [
  {
    q: "Is the Free plan really free?",
    a: "Yes, for as long as you like, with no card. Unlimited forms and responses, every question type, logic, partial responses, drop-off, themes, your own livoform.com link and unlimited members are all on Free.",
  },
  {
    q: "What is a company?",
    a: "A workspace with its own forms, responses, brand, members and plan. Everyone starts with a personal company, and you can make as many more as you like, one for each business or client. Each company is upgraded on its own, so a paid plan for one does not touch the others.",
  },
  {
    q: "What does Pro add?",
    a: "Looking like your own brand (a custom domain, no “Powered by Livoform”, emails from your domain, your fonts and CSS), webhooks, Slack, Discord, Teams, Google Sheets, Notion, Airtable, HubSpot, payments, calculations and several endings, quizzes, unlimited guests on every form, and AI on your responses: replies written for each person, logic that reads answers, insights reports, and Livoform AI answering people’s questions on your live forms.",
  },
  {
    q: "Who is Business for?",
    a: "Teams and agencies. It has everything in Pro with bigger AI allowances, plus approval before publishing, templates shared across the company, an audit log, retention rules and Google sign-in required for everyone at your email domain.",
  },
  {
    q: "How do the AI allowances work?",
    a: `The allowance belongs to the company and is shared by everyone in it, refilling on the first of every month. On Free and Pro it is the same however many members you have: Pro gets ${PLANS.pro.ai.builds} AI form builds, ${PLANS.pro.ai.edits} AI edits, ${PLANS.pro.ai.responses} responses AI works on and ${PLANS.pro.ai.reports} insights reports a month. On Business each seat adds its allowance, so a company of three gets ${PLANS.business.ai.builds * 3} builds, ${PLANS.business.ai.edits * 3} edits, ${PLANS.business.ai.responses * 3} responses and ${PLANS.business.ai.reports * 3} reports. Free has ${PLANS.free.ai.builds} builds and ${PLANS.free.ai.edits} edits a month.`,
  },
  {
    q: "What happens when the AI allowance runs out?",
    a: "Nothing stops working unless you want it to. Buy AI credits and they are used once the month’s allowance is gone: a form build is 2 credits, an edit 1, a response AI works on 1 and an insights report 3. Packs are $5 for 100, $20 for 420 and $50 for 1,050, and credits last 12 months. Free companies can use credits for builds and edits.",
  },
  {
    q: "Can I switch between monthly and yearly?",
    a: `Yes. Yearly is two months free: Pro is $${PLANS.pro.price.year} a year instead of $${PLANS.pro.price.month * 12}, Business $${PLANS.business.price.year} a seat instead of $${PLANS.business.price.month * 12}. Change it from Settings → Plan whenever you like.`,
  },
  {
    q: "Can I cancel any time?",
    a: "Yes, from Settings → Plan. Your plan stays on until the end of the period you have paid for, and you are not charged again.",
  },
  {
    q: "What happens to my forms if I downgrade?",
    a: "Nothing is deleted. Features outside your new plan stop working. A custom domain goes back to your livoform.com link, and everything you built or collected stays yours and exportable.",
  },
  {
    q: "Who handles the payment?",
    a: "Polar, who act as the merchant of record. They take the card, add any sales tax or VAT that applies, and send the receipt. Prices are in US dollars.",
  },
  {
    q: "Do you take a cut of payments my forms collect?",
    a: "No. Payments go straight to your own Stripe account. Livoform never touches the money and takes nothing.",
  },
];

const groups = [...new Set(Object.values(FEATURES).map((f) => f.group))];

const GROUP_ICON: Record<string, typeof Check> = {
  "Your brand": Palette,
  Responses: Inbox,
  "Smarter forms": GitBranch,
  AI: AiGlyph,
  Teams: Users,
  Connections: Webhook,
  Control: ShieldCheck,
};

function Yes() {
  return (
    <span className="lf-cmp-yes" role="img" aria-label="Included">
      <Check size={13} strokeWidth={2.6} aria-hidden />
    </span>
  );
}
function No() {
  return (
    <span className="lf-cmp-no" role="img" aria-label="Not included">
      <Minus size={14} strokeWidth={2} aria-hidden />
    </span>
  );
}

export default async function PricingPage() {
  const core = await coreOnSale();
  const plans = shownPlans(core);
  const FAQ = faqs(core);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            softwareApp(SITE_URL, core),
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Pricing", url: `${SITE_URL}/pricing` },
            ]),
            faqPage(FAQ.map((f) => ({ q: f.q, a: f.a }))),
          ],
        }}
      />

      <PublicPage current="pricing">
        <section className="lf-hero lf-price-hero">
          <NightSky />
          <div className="lf-hero-inner lf-price-hero-inner">
            <span className="lf-price-eyebrow">Pricing</span>
            <h1 className="lf-price-title">
              Free to start.
              <br />
              <span>Simple when you grow.</span>
            </h1>
            <p className="lf-price-sub">
              Unlimited forms, responses and members on Free, for as long as you like.{" "}
              {core ? "Core adds your own brand and tools, AI-free; Pro adds Livoform AI on top. " : "Pro puts your own brand, tools and AI on it. "}
              Business adds the controls a team needs, per seat. Each company has its own plan.
            </p>
            <ul className="lf-price-trust">
              <li>
                <Check size={14} strokeWidth={2.4} aria-hidden /> No card for Free
              </li>
              <li>
                <Check size={14} strokeWidth={2.4} aria-hidden /> Cancel any time
              </li>
              <li>
                <Check size={14} strokeWidth={2.4} aria-hidden /> Nothing deleted on a downgrade
              </li>
            </ul>
            <PricingPlans core={core} />
          </div>
        </section>

        <main id="lf-main" className="lf-main lf-price-main">
          <Reveal className="lf-measure">
            {/* The bill, worked out */}
            <section className="lf-price-section lf-price-calc" data-rise>
              <div className="lf-price-section-head">
                <span className="lf-price-kicker">Your bill</span>
                <h2 className="lf-price-h2">What will you pay?</h2>
                <p className="lf-price-lede">
                  Move the slider to the size of your team. {core ? "Core and Pro cost" : "Pro costs"} the same at any size;
                  on Business each seat adds its price, and its AI allowance to one pool the company shares.
                </p>
              </div>
              <PriceCalculator core={core} />
            </section>

            {/* Which plan is right for me? */}
            <section className="lf-price-section" data-rise>
              <div className="lf-price-section-head">
                <span className="lf-price-kicker">Choosing</span>
                <h2 className="lf-price-h2">Which plan is right for me?</h2>
              </div>
              <div className="lf-price-pick" data-count={core ? 4 : 3}>
                {PICKS.filter((x) => core || x.plan !== "core").map((x) => ({ ...x, points: !core && x.plan === "pro" ? PRO_ALONE : x.points })).map((x) => (
                  <div key={x.plan} className="lf-price-pick-card" data-plan={x.plan}>
                    <b>
                      {PLANS[x.plan].name}
                      {x.plan === "core" && <NoAiBadge />}
                    </b>
                    <p>{x.who}</p>
                    <ul>
                      {x.points.map((p) => (
                        <li key={p}>
                          <Check size={14} strokeWidth={2.4} aria-hidden /> {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* Every plan */}
            <section className="lf-price-section lf-price-everyone" data-rise>
              <div className="lf-price-section-head">
                <span className="lf-price-kicker">On every plan</span>
                <h2 className="lf-price-h2">The whole form builder, free.</h2>
                <p className="lf-price-lede">All of it is part of Free, for as long as you like.</p>
              </div>
              <div className="lf-price-tiles">
                {EVERYONE.map((t, i) => (
                  <div key={t.title} className="lf-price-tile" style={{ transitionDelay: `${i * 50}ms` }}>
                    <span className="lf-price-tile-icon">
                      <t.icon size={18} strokeWidth={1.8} aria-hidden />
                    </span>
                    <strong>
                      {t.title}
                      {t.soon && <span className="lf-soon">Coming soon</span>}
                    </strong>
                    <span>{t.line}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* AI */}
            <section className="lf-price-section lf-price-ai" data-rise>
              <div className="lf-price-ai-glow" aria-hidden />
              <div className="lf-price-section-head">
                <span className="lf-price-kicker" data-tone="inverse">
                  <AiIcon size={13} strokeWidth={2} aria-hidden /> AI, included
                </span>
                <h2 className="lf-price-h2">Free builds with AI. Pro puts it to work on every answer.</h2>
                <p className="lf-price-lede">
                  There is no add-on to buy and nothing to set up. The allowance comes with the plan, grows with every Business
                  seat, and credits cover the busy months.{core ? " Core is AI-free by design." : ""}
                </p>
              </div>
              <div className="lf-price-ai-cards">
                <article className="lf-price-ai-card">
                  <div className="lf-price-ai-scene" aria-hidden>
                    <AiBuildScene compact />
                  </div>
                  <span className="lf-price-ai-plan">{core ? "Every plan but Core" : "Every plan"}</span>
                  <h3>Build and edit forms by asking</h3>
                  <p>
                    {PLANS.free.ai.builds} builds and {PLANS.free.ai.edits} edits a month on Free.{" "}
                    {PLANS.pro.ai.builds} and {PLANS.pro.ai.edits} on Pro, {PLANS.business.ai.builds} and{" "}
                    {PLANS.business.ai.edits} per Business seat.
                  </p>
                  <Link href="/features/ai-form-builder">
                    How it works <ArrowRight size={14} strokeWidth={2} aria-hidden />
                  </Link>
                </article>
                <article className="lf-price-ai-card">
                  <div className="lf-price-ai-scene" aria-hidden>
                    <ReplyScene compact />
                  </div>
                  <span className="lf-price-ai-plan" data-plan="pro">
                    Pro and Business
                  </span>
                  <h3>A reply to every response, and AI logic</h3>
                  <p>
                    {PLANS.pro.ai.responses} responses AI works on with Pro, {PLANS.business.ai.responses} per
                    Business seat, each month.
                  </p>
                  <Link href="/features/ai-replies">
                    How it works <ArrowRight size={14} strokeWidth={2} aria-hidden />
                  </Link>
                </article>
                <article className="lf-price-ai-card">
                  <div className="lf-price-ai-scene" aria-hidden>
                    <InsightsScene compact />
                  </div>
                  <span className="lf-price-ai-plan" data-plan="pro">
                    Pro and Business
                  </span>
                  <h3>Insights across your responses</h3>
                  <p>
                    {PLANS.pro.ai.reports} reports with Pro, {PLANS.business.ai.reports} per Business seat, each
                    month.
                  </p>
                  <Link href="/features/insights">
                    How it works <ArrowRight size={14} strokeWidth={2} aria-hidden />
                  </Link>
                </article>
              </div>
            </section>

            {/* Pro */}
            <section className="lf-price-section" data-rise>
              <div className="lf-price-section-head">
                <span className="lf-price-kicker">{core ? "Core and Pro" : "Pro"}</span>
                <h2 className="lf-price-h2">Use your own brand, and connect your tools.</h2>
              </div>
              <div className="lf-price-spots">
                <Link href="/features/branding" className="lf-price-spot">
                  <div className="lf-spot-live" aria-hidden>
                    <BrandScene compact />
                  </div>
                  <h3>
                    <Globe size={16} strokeWidth={1.8} aria-hidden /> Your domain, your emails
                  </h3>
                  <p>Forms at forms.yourcompany.com, confirmations from your own address, no Livoform badge.</p>
                </Link>
                <Link href="/features/payments" className="lf-price-spot">
                  <div className="lf-spot-live" aria-hidden>
                    <PaymentScene compact />
                  </div>
                  <h3>
                    <CreditCard size={16} strokeWidth={1.8} aria-hidden /> Take payments
                  </h3>
                  <p>People pay as they send the form, through your own Stripe. Livoform takes nothing.</p>
                </Link>
                <Link href="/features/integrations" className="lf-price-spot">
                  <div className="lf-spot-live" aria-hidden>
                    <ConnectScene compact />
                  </div>
                  <h3>
                    <Webhook size={16} strokeWidth={1.8} aria-hidden /> Send answers anywhere
                  </h3>
                  <p>Slack, Google Sheets, Notion, Airtable, HubSpot or your own webhook, the moment a response lands.</p>
                </Link>
              </div>
            </section>

            <section className="lf-price-section lf-price-biz" data-rise>
              <div className="lf-price-biz-copy">
                <span className="lf-price-kicker" data-tone="inverse">
                  Business
                </span>
                <h2 className="lf-price-h2">Built for the whole team.</h2>
                <p className="lf-price-lede">
                  Everything in Pro, with the controls an organisation needs.
                </p>
                <ul className="lf-price-biz-list">
                  <li>
                    <AiIcon size={16} strokeWidth={1.8} aria-hidden /> Bigger AI allowances on every seat
                  </li>
                  <li>
                    <BadgeCheck size={16} strokeWidth={1.8} aria-hidden /> Approval before publishing
                  </li>
                  <li>
                    <LayoutTemplate size={16} strokeWidth={1.8} aria-hidden /> Templates shared across the team
                  </li>
                  <li>
                    <ScrollText size={16} strokeWidth={1.8} aria-hidden /> Audit log and data retention
                  </li>
                  <li>
                    <KeyRound size={16} strokeWidth={1.8} aria-hidden /> Google sign-in required for your email domain
                  </li>
                </ul>
                <Link href="/app/settings?tab=plan&upgrade=business&interval=year" className="lf-pill lf-pill-lg lf-pill-light">
                  Get Business <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
                </Link>
              </div>
              <ApproveDemo />
            </section>

            {/* Allowances */}
            <section className="lf-price-section" data-rise>
              <div className="lf-price-section-head">
                <span className="lf-price-kicker">Allowances</span>
                <h2 className="lf-price-h2">How far each plan goes.</h2>
                <p className="lf-price-lede">{priceNote(core)}</p>
              </div>
              <div className="lf-price-allow">
                <div className="lf-price-allow-head" data-count={plans.length}>
                  <span />
                  {plans.map((p) => (
                    <span key={p} data-plan={p}>
                      {PLANS[p].name}
                    </span>
                  ))}
                </div>
                {ALLOWANCES.map((row) => (
                  <div key={row.label} className="lf-price-allow-row" data-count={plans.length}>
                    <span className="lf-price-allow-label">
                      {row.label}
                      {row.note && <small>{row.note}</small>}
                    </span>
                    {plans.map((p) => (
                      <span key={p} className="lf-price-allow-cell" data-plan={p}>
                        <span className="lf-price-allow-val">{row.show(p)}</span>
                        <span className="lf-price-allow-bar">
                          <i style={{ width: `${barFor(row, p)}%` }} />
                        </span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
              <div className="lf-price-credits">
                <div className="lf-price-credits-copy">
                  <h3>
                    <AiIcon size={16} strokeWidth={1.8} aria-hidden /> AI credits, for when the month runs out
                  </h3>
                  <p>
                    Credits are used only after the month’s allowance is gone, and last 12 months. A form build is{" "}
                    {CREDIT_COST.builds} credits, an edit {CREDIT_COST.edits}, a response AI works on {CREDIT_COST.responses}{" "}
                    and an insights report {CREDIT_COST.reports}. Free companies can use them for builds and edits
                    {core ? "; Core has no AI, so no credits" : ""}.
                  </p>
                </div>
                <CreditPicker />
              </div>
            </section>

            {/* Full comparison */}
            <section className="lf-price-section" data-rise>
              <div className="lf-price-section-head">
                <span className="lf-price-kicker">Compare</span>
                <h2 className="lf-price-h2">Every feature, plan by plan.</h2>
              </div>
              <div className="lf-cmp-wrap">
                <table className="lf-cmp">
                  <thead>
                    <tr>
                      <th scope="col">
                        <span className="sr-only">Feature</span>
                      </th>
                      {plans.map((p) => (
                        <th key={p} scope="col" data-plan={p}>
                          <b>
                            {PLANS[p].name}
                            {p === "core" && <NoAiBadge />}
                          </b>
                          <span>{p === "free" ? "$0" : `$${PLANS[p].price.month}${perSeat(p) ? " a seat" : " a month"}`}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="lf-cmp-group">
                      <th scope="colgroup" colSpan={plans.length + 1}>
                        <span className="lf-cmp-group-label">
                          <Inbox size={15} strokeWidth={1.8} aria-hidden /> On every plan
                        </span>
                      </th>
                    </tr>
                    {EVERYONE.map((row) => (
                      <tr key={row.title}>
                        <th scope="row">{row.title}</th>
                        {plans.map((p) => (
                          <td key={p}>
                            <Yes />
                          </td>
                        ))}
                      </tr>
                    ))}
                    {groups.map((g) => (
                      <GroupRows key={g} group={g} plans={plans} />
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* FAQ */}
            <section className="lf-price-section" data-rise>
              <div className="lf-price-section-head">
                <span className="lf-price-kicker">Questions</span>
                <h2 className="lf-price-h2">About pricing.</h2>
              </div>
              <div className="lf-price-faq">
                {FAQ.map((f) => (
                  <details key={f.q} className="lf-price-q">
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          </Reveal>

          <section className="lf-price-final">
            <NightSky />
            <div className="lf-price-final-inner">
              <h2>Your next form is free.</h2>
              <p>Start on Free and upgrade the day you need your own domain, payments or AI on your responses.</p>
              <div className="lf-price-final-ctas">
                <Link href="/signup" className="lf-pill lf-pill-lg lf-pill-light">
                  Start building free <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
                </Link>
                <Link href="/templates" className="lf-pill lf-pill-lg lf-price-ghost">
                  Browse templates
                </Link>
              </div>
            </div>
          </section>
        </main>
      </PublicPage>
    </>
  );
}

function GroupRows({ group, plans }: { group: string; plans: PlanId[] }) {
  const rows = (Object.keys(FEATURES) as Feature[]).filter((f) => FEATURES[f].group === group);
  const Icon = GROUP_ICON[group] ?? Check;
  return (
    <>
      <tr className="lf-cmp-group">
        <th scope="colgroup" colSpan={plans.length + 1}>
          <span className="lf-cmp-group-label">
            <Icon size={15} strokeWidth={1.8} aria-hidden /> {group}
          </span>
        </th>
      </tr>
      {rows.map((f) => (
        <tr key={f}>
          <th scope="row">
            {FEATURES[f].label}
            {SOON.has(f) && <span className="lf-soon">Coming soon</span>}
          </th>
          {plans.map((p) => (
            <td key={p}>{planIncludes(p, f) ? <Yes /> : <No />}</td>
          ))}
        </tr>
      ))}
      {SOON_ROWS.filter((r) => r.group === group).map((r) => (
        <tr key={r.label}>
          <th scope="row">
            {r.label}
            <span className="lf-soon">Coming soon</span>
          </th>
          {plans.map((p) => (
            <td key={p}>{p === "business" || (p === "pro" && r.pro) ? <Yes /> : <No />}</td>
          ))}
        </tr>
      ))}
    </>
  );
}
