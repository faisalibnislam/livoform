import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  ArrowUp,
  AtSign,
  Calendar,
  Check,
  Inbox,
  LayoutTemplate,
  ListChecks,
  MessageSquare,
  Mic,
  Palette,
  Plus,
  Star,
  Type,
  Upload,
} from "lucide-react";
import { AppSky, type SkyPeriod } from "@/components/brand/AppSky";
import { LivoformAiMark } from "@/components/brand/LivoformAiMark";
import { Logo } from "@/components/brand/Logo";
import { NightSky } from "@/components/brand/NightSky";
import { CopySectionLink, CopyValue } from "@/components/brandguide/Copy";
import { Easings } from "@/components/brandguide/Easings";
import { GuideNav, type GuideSection } from "@/components/brandguide/GuideNav";
import { MarkAnatomy } from "@/components/brandguide/MarkAnatomy";
import { MarkMoods } from "@/components/brandguide/MarkMoods";
import { BLUES, GREENS, NEUTRALS, NIGHT_SKY, REDS, YELLOWS, contrast, rgbOf } from "@/components/brandguide/palette";
import { Ramps } from "@/components/brandguide/Ramps";
import { RevealStage } from "@/components/brandguide/RevealStage";
import { JsonLd, breadcrumb } from "@/components/site/JsonLd";
import { PublicPage } from "@/components/site/PublicPage";
import { SITE_URL } from "@/lib/site";
import "@/styles/brand-guide.css";

const description = "How Livoform looks, sounds and moves: the logo, color, type, motion and words, shown as the product uses them today.";

export const metadata: Metadata = {
  title: "Brand guidelines",
  description,
  alternates: { canonical: `${SITE_URL}/brand` },
  openGraph: { type: "website", siteName: "Livoform", url: `${SITE_URL}/brand`, title: "Livoform brand guidelines", description },
  twitter: { card: "summary_large_image", title: "Livoform brand guidelines", description },
};

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "voice", label: "Voice" },
  { id: "logo", label: "Logo" },
  { id: "colors", label: "Colors" },
  { id: "typography", label: "Typography" },
  { id: "visual-language", label: "Visual language" },
  { id: "motion", label: "Motion" },
  { id: "applications", label: "In use" },
] as const satisfies readonly GuideSection[];

type SectionId = (typeof SECTIONS)[number]["id"];

/** "Rule" is a standing decision. "As used" is what the product does today, measured. */
function Kind({ rule = false }: { rule?: boolean }) {
  return (
    <span className="lf-bk-kind" data-rule={rule || undefined}>
      {rule ? "Rule" : "As used"}
    </span>
  );
}

function Section({ id, title, lede, children }: { id: SectionId; title: string; lede: string; children: ReactNode }) {
  return (
    <section className="lf-bk-section" aria-labelledby={id}>
      <div className="lf-bk-head">
        <h2 id={id} tabIndex={-1}>
          {title}
        </h2>
        <CopySectionLink id={id} label={title} />
      </div>
      <p className="lf-bk-lede">{lede}</p>
      {children}
    </section>
  );
}

function Block({ title, rule, note, children }: { title: string; rule?: boolean; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="lf-bk-block">
      <div className="lf-bk-block-head">
        <h3>{title}</h3>
        {rule !== undefined && <Kind rule={rule} />}
      </div>
      {note && <p className="lf-bk-note">{note}</p>}
      {children}
    </div>
  );
}

const FLOW = [
  { icon: LayoutTemplate, name: "Build", text: "Drag questions in, start from a template, or describe the form to Livoform AI." },
  { icon: ArrowRight, name: "Publish", text: "Share a link, embed the form, or use your own domain." },
  { icon: Inbox, name: "Read", text: "Every response lands in one inbox, with analytics beside it." },
  { icon: Check, name: "Act", text: "Reply to people, or send answers on to Google Sheets, Notion, Airtable, HubSpot and more." },
];

const NAMES = [
  ["Livoform", "The product’s name, the same in every sentence. One word, capital L."],
  ["Livoform AI", "The assistant that builds and edits forms and answers questions. Capital A, capital I."],
  ["Forms people actually finish", "The line that goes with the name. The site title and emails write it “Livoform: forms people actually finish”."],
  ["livoform.com", "The address. Lowercase, without www."],
];

const MARKETING_WORDS = [
  ["What will your next form do?", "Home page headline"],
  ["Describe it and Livoform builds it. Branch the journey. Answer every response.", "Home page, under the headline"],
  ["Logic that reads like a sentence, and AI that reads the answer.", "Logic page headline"],
  ["What will you ask first?", "Footer"],
];

const PRODUCT_WORDS = [
  ["Your form is live", "After publishing"],
  ["No forms yet. Your first form is waiting to be created.", "An empty list"],
  ["The link is off. Every response is kept.", "After unpublishing"],
  ["A link needs at least three characters.", "A name that is too short"],
  ["Livoform could not reach the clipboard. Select the text and copy it by hand.", "Copying failed"],
];

const PLACEMENTS: { where: string; size: number; ground: "white" | "ink" | "sky"; symbol?: boolean; note: string }[] = [
  { where: "Site header", size: 19, ground: "ink", note: "19 px high, white. 16 px on phones up to 440 px wide." },
  { where: "Product header", size: 22, ground: "sky", note: "22 px high, white, on the sky." },
  { where: "Product header on a phone", size: 24, ground: "sky", symbol: true, note: "Symbol only, 24 px high." },
  { where: "Setting up an account", size: 24, ground: "white", note: "24 px high, ink." },
  { where: "Emails", size: 26, ground: "sky", note: "26 px high, white, on a still of the Night Sky." },
  { where: "“Powered by” on a live form", size: 14, ground: "white", note: "14 px high, ink. The smallest full logo in use." },
];

const KEY_COLORS = [
  {
    name: "Ink",
    token: "--neutral-900",
    hex: "#21282E",
    role: "All main text, the logo on light grounds, and the main button. Livoform’s one dark.",
    demo: <span className="lf-pill lf-pill-dark lf-pill-md">Create form</span>,
  },
  {
    name: "White",
    token: "--neutral-0",
    hex: "#ffffff",
    role: "Cards, the logo on dark grounds, and buttons on the sky.",
    demo: <span className="lf-pill lf-pill-light lf-pill-md">Build a form</span>,
  },
  {
    name: "Paper",
    token: "--paper",
    hex: "#f7fbff",
    role: "The page behind the cards. A white with a little blue in it, used only as the page background.",
    demo: <span className="lf-bk-demo-card">A white card on paper</span>,
  },
  {
    name: "Sky",
    token: "--blue-300",
    hex: "#a3c8e7",
    role: "The accent. It fills highlighted cards and form covers, and carries ink text.",
    demo: <span className="lf-bk-demo-tile">This week</span>,
  },
  {
    name: "Deep blue",
    token: "--blue-700",
    hex: "#1a5b95",
    role: "Links and small blue text on light grounds.",
    demo: <span className="lf-bk-demo-link">Forgot password?</span>,
  },
];

const STATES = [
  { name: "Success", fg: "#337c38", bg: "#edf8e9", tokens: "--green-600 on --green-100", use: "Published, saved, done" },
  { name: "Warning", fg: "#846a11", bg: "#fdf7e0", tokens: "--yellow-600 on --yellow-100", use: "Paused, needs a look" },
  { name: "Error", fg: "#b33e3a", bg: "#fdeeed", tokens: "--red-600 on --red-100", use: "Failed, or about to delete" },
  { name: "Info", fg: "#1a5b95", bg: "#d8e9f7", tokens: "--blue-700 on --blue-100", use: "Logic, selection, notes" },
];

const PAIRS = [
  { name: "Ink on white", fg: "#21282E", bg: "#ffffff" },
  { name: "Ink on paper", fg: "#21282E", bg: "#f7fbff" },
  { name: "Gray 600 on white", fg: "#5f666c", bg: "#ffffff" },
  { name: "White on ink", fg: "#ffffff", bg: "#21282E" },
  { name: "Ink on sky", fg: "#21282E", bg: "#a3c8e7" },
  { name: "Deep blue on white", fg: "#1a5b95", bg: "#ffffff" },
];

const WEIGHTS = [
  [200, "Extralight", "Large numbers"],
  [300, "Light", "Smaller numbers"],
  [400, "Regular", "Body, labels, navigation"],
  [500, "Medium", "Buttons, card titles, form titles"],
  [600, "Semibold", "Emphasis, document headings"],
  [700, "Bold", "Marketing headlines, page titles"],
] as const;

type TypeRow = { name: string; text: string; size: string; spec: string; style: React.CSSProperties };

const SITE_TYPE: TypeRow[] = [
  {
    name: "Home headline",
    text: "What will your next form do?",
    size: "42 to 132 px",
    spec: "Bold 700 · line 0.92 · tracking −0.045em",
    style: { fontSize: "clamp(42px, 8vw, 104px)", fontWeight: 700, lineHeight: 0.92, letterSpacing: "-0.045em" },
  },
  {
    name: "Page title",
    text: "Everything a form can do here.",
    size: "32 to 58 px",
    spec: "Bold 700 · line 1.02 · tracking −0.04em",
    style: { fontSize: "clamp(32px, 4.4vw, 58px)", fontWeight: 700, lineHeight: 1.02, letterSpacing: "-0.04em" },
  },
  {
    name: "Section heading",
    text: "Three ways to ask a question.",
    size: "31 px on a phone, 46 px on a desktop",
    spec: "Bold 700 · line 1.04 · tracking −0.035em",
    style: { fontSize: "clamp(31px, 3.2vw, 46px)", fontWeight: 700, lineHeight: 1.04, letterSpacing: "-0.035em" },
  },
  {
    name: "Lead",
    text: "Describe it and Livoform builds it. Branch the journey. Answer every response.",
    size: "16 px on a phone, 19 px on a desktop",
    spec: "Regular 400 · line 1.55",
    style: { fontSize: "clamp(16px, 1.4vw, 19px)", lineHeight: 1.55 },
  },
];

const PRODUCT_TYPE: TypeRow[] = [
  {
    name: "Greeting",
    text: "Good morning, Maya",
    size: "56 px on a desktop",
    spec: "Bold 700 · line 1.02 · tracking −0.024em",
    style: { fontSize: "clamp(34px, 4.2vw, 56px)", fontWeight: 700, lineHeight: 1.02, letterSpacing: "-0.024em" },
  },
  {
    name: "Number",
    text: "1,117",
    size: "52 px",
    spec: "Extralight 200 · line 1 · tracking −0.03em",
    style: { fontSize: 52, fontWeight: 200, lineHeight: 1, letterSpacing: "-0.03em" },
  },
  {
    name: "Section title",
    text: "Recent forms",
    size: "28 px",
    spec: "Medium 500 · tracking −0.018em",
    style: { fontSize: 28, fontWeight: 500, lineHeight: 1.2, letterSpacing: "-0.018em" },
  },
  {
    name: "Card title",
    text: "Client Onboarding",
    size: "19 px",
    spec: "Medium 500 · line 1.3 · tracking −0.012em",
    style: { fontSize: 19, fontWeight: 500, lineHeight: 1.3, letterSpacing: "-0.012em" },
  },
  {
    name: "Card text",
    text: "Everything people have sent you, in one inbox.",
    size: "14 px",
    spec: "Regular 400 · line 1.55",
    style: { fontSize: 14, lineHeight: 1.55 },
  },
];

const FORM_TYPE: TypeRow[] = [
  {
    name: "Form title",
    text: "Let's start your project",
    size: "28 px on a phone, 42 px on a desktop",
    spec: "Medium 500 · line 1.08 · tracking −0.024em",
    style: { fontSize: "clamp(28px, 3vw, 42px)", fontWeight: 500, lineHeight: 1.08, letterSpacing: "-0.024em" },
  },
  {
    name: "Fields and buttons",
    text: "Where should we send the proposal?",
    size: "16 px",
    spec: "Regular 400 in fields, Medium 500 on buttons",
    style: { fontSize: 16, lineHeight: 1.6 },
  },
];

const ICONS = [
  [Type, "Short text"],
  [MessageSquare, "Long text"],
  [AtSign, "Email"],
  [ListChecks, "Choice"],
  [Star, "Rating"],
  [Calendar, "Date"],
  [Upload, "Upload"],
  [Mic, "Voice"],
  [Palette, "Design"],
  [Inbox, "Responses"],
] as const;

const RADII = [
  [8, "Smallest"],
  [12, "Fields, menu rows"],
  [20, "Inside a card"],
  [28, "Cards"],
  [36, "Panels"],
  [999, "Controls"],
] as const;

const SHADOWS = [
  ["card", "Cards at rest", "0 12px 40px -16px, 6% and 0 2px 6px -3px, 2%"],
  ["md", "White buttons, on hover", "0 10px 28px -12px, 12% and 0 2px 6px -2px, 4%"],
  ["float", "Menus", "0 18px 44px -14px, 20%"],
] as const;

const SKIES: { period: SkyPeriod; name: string; when: string; stops: string }[] = [
  { period: "morning", name: "Morning", when: "Before noon", stops: "#33417f to #f7cd9c" },
  { period: "afternoon", name: "Afternoon", when: "Noon to 6 pm", stops: "#539eee to #d9f1fe" },
  { period: "evening", name: "Evening", when: "After 6 pm", stops: "The Night Sky" },
];

const TIMINGS = [
  ["140 ms", "Fast", "Buttons, links and fields changing state"],
  ["220 ms", "Base", "Menus, cards, switches and toasts"],
  ["340 ms", "Slow", "Bars and charts growing"],
  ["450 ms", "Header", "The site header narrowing as you scroll"],
];

type Shot = {
  src: string;
  width: number;
  height: number;
  alt: string;
  title: string;
  phone?: boolean;
  /** Each with where its pin sits, in percent of the picture. */
  notes: { x: number; y: number; text: string }[];
};

const SHOTS: Shot[] = [
  {
    src: "/brand-guide/home.webp",
    width: 1600,
    height: 1000,
    alt: "The Livoform home page: a white headline on the Night Sky under a dark header",
    title: "Home page",
    notes: [
      { x: 14.8, y: 7, text: "The white logo sits at the left of the dark header." },
      { x: 66.5, y: 43, text: "The word “form” sits in a field with a green check. The headline does what the product does." },
      { x: 38, y: 71, text: "Two buttons: white for the main action, outlined for the other." },
    ],
  },
  {
    src: "/brand-guide/dashboard.webp",
    width: 1600,
    height: 1000,
    alt: "The Livoform dashboard in the morning, with four number cards under a sunrise header",
    title: "Dashboard, with sample data",
    notes: [
      { x: 42, y: 21, text: "The header sky follows the time of day." },
      { x: 23, y: 33, text: "The open tab is the same paper as the page, so the two join." },
      { x: 66, y: 64.5, text: "Numbers are large and thin, in ink. Green stays in the disc and the bars." },
    ],
  },
  {
    src: "/brand-guide/feature.webp",
    width: 1600,
    height: 1000,
    alt: "The logic page: headline on the left, a working product scene on the right",
    title: "Feature page",
    notes: [
      { x: 46, y: 32, text: "The headline is one plain sentence, set tight and bold." },
      { x: 94, y: 24, text: "The picture is the product itself, in a white window with 22 px corners." },
      { x: 4, y: 84, text: "White cards sit on paper with a 20 px gap and a thin blue ring." },
    ],
  },
  {
    src: "/brand-guide/email.webp",
    width: 1100,
    height: 1229,
    alt: "A Livoform email with a six digit code, the white logo on a night sky band",
    title: "Email, with a sample code",
    notes: [
      { x: 40, y: 10, text: "White logo, 26 px high, on a still of the Night Sky." },
      { x: 54, y: 24, text: "The heading is a short instruction in white." },
      { x: 91, y: 48, text: "One thing to read or do, in a pale blue panel." },
    ],
  },
  {
    src: "/brand-guide/m-form.webp",
    width: 780,
    height: 1688,
    alt: "A published form on a phone, in its owner’s own style, with a small Powered by Livoform label",
    title: "A live form on a phone",
    phone: true,
    notes: [
      { x: 42, y: 4, text: "The form belongs to its owner. Livoform signs it once, 14 px high." },
      { x: 90, y: 16, text: "The form’s colors, type and corners are the owner’s to change." },
    ],
  },
  {
    src: "/brand-guide/m-home.webp",
    width: 780,
    height: 1688,
    alt: "The Livoform home page on a phone",
    title: "Home page on a phone",
    phone: true,
    notes: [
      { x: 41, y: 5, text: "The full logo stays, at 16 px." },
      { x: 90, y: 48, text: "Buttons stack and fill the width." },
    ],
  },
];

function TypeRows({ rows }: { rows: TypeRow[] }) {
  return (
    <div className="lf-bk-type">
      {rows.map((r) => (
        <div key={r.name} className="lf-bk-type-row">
          <div>
            <h4>{r.name}</h4>
            <p>{r.size}</p>
            <p>{r.spec}</p>
          </div>
          <p className="lf-bk-type-sample" style={r.style}>
            {r.text}
          </p>
        </div>
      ))}
    </div>
  );
}

/** The left end of the site header at its real proportions: 60 px bar, 44 px link, 19 px logo. */
function HeaderDiagram() {
  return (
    <svg className="lf-bk-diagram" viewBox="-30 -22 214 104" role="img" aria-label="The site header, measured: the bar is 60 pixels high, the logo 19 high and 115 wide, 18 pixels from the bar’s end and 20.5 from its top and bottom">
      <path d="M184 0H30a30 30 0 0 0 0 60H184Z" className="lf-bk-diagram-bar" />
      <rect x="8" y="8" width="137" height="44" rx="22" className="lf-bk-diagram-link" />
      <svg x="18" y="20.5" width="115" height="19" color="#ffffff" overflow="visible">
        <Logo size={19} tone="current" />
      </svg>
      <g className="lf-bk-diagram-lines">
        <path d="M0 -5V65M18 -5V65M133 14V65" className="lf-bk-diagram-guide" />
        <path d="M0 -8H18M18 71H133M-9 0V60M160 0V20.5M160 39.5V60" />
      </g>
      <g className="lf-bk-diagram-text">
        <text x="9" y="-12" textAnchor="middle">18</text>
        <text x="75" y="79" textAnchor="middle">115</text>
        <text x="-13" y="32.5" textAnchor="end">60</text>
      </g>
      <g className="lf-bk-diagram-text" data-on-ink>
        <text x="164" y="12.5">20.5</text>
        <text x="164" y="32.5">19</text>
        <text x="164" y="52.5">20.5</text>
      </g>
    </svg>
  );
}

/** The full logo with its measures, in the artwork's own units. */
function LockupDiagram() {
  return (
    <svg className="lf-bk-lockup" viewBox="-40 -170 4680 1150" role="img" aria-label="The full logo, measured in units of the artwork: 4600 wide and 762 high, the symbol 903 wide, 161 between symbol and wordmark">
      <g className="lf-bk-lockup-guides">
        {[0, 902.8, 1064, 4599.6].map((x) => (
          <path key={x} d={`M${x} -100V900`} />
        ))}
        {[0, 762.1].map((y) => (
          <path key={y} d={`M-40 ${y}H4640`} />
        ))}
      </g>
      <svg x="0" y="0" width="4600" height="763">
        <Logo size={763} />
      </svg>
      <rect x="902.8" y="0" width="161.2" height="762" className="lf-bk-lockup-gap" />
      <g className="lf-bk-lockup-text">
        <text x="451" y="970" textAnchor="middle">903</text>
        <text x="983" y="-50" textAnchor="middle">161</text>
        <text x="2832" y="970" textAnchor="middle">3536</text>
      </g>
    </svg>
  );
}

export default function BrandPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Brand guidelines", url: `${SITE_URL}/brand` },
            ]),
          ],
        }}
      />
      <PublicPage>
        <section id="top" className="lf-hero lf-story-hero lf-bk-hero">
          <NightSky />
          <div className="lf-hero-inner lf-bk-measure">
            <div className="lf-bk-hero-logo">
              <Logo size={160} tone="inverse" style={{ width: "100%", height: "auto" }} />
            </div>
            <h1 className="lf-story-title">Livoform brand guidelines</h1>
            <p className="lf-story-lead">
              How Livoform looks, sounds and moves, for anyone designing, building or writing with it. Everything here
              comes from the website and the product as they are today.
            </p>
          </div>
        </section>

        <main id="lf-main" className="lf-main lf-bk-main">
          <div className="lf-bk-measure lf-bk-layout">
            <GuideNav sections={SECTIONS} />

            <div className="lf-bk-body">
              <p className="lf-bk-key">
                <span>
                  <Kind rule /> A standing decision. Keep to it.
                </span>
                <span>
                  <Kind /> What the site and the product do now, measured. A pattern to follow.
                </span>
              </p>

              <Section
                id="overview"
                title="Overview"
                lede="Livoform is an online form builder. You build a form, brand it, publish it at your own link, and read the answers in one place."
              >
                <ol className="lf-bk-flow">
                  {FLOW.map(({ icon: Icon, name, text }) => (
                    <li key={name}>
                      <Icon size={20} strokeWidth={1.8} aria-hidden />
                      <h3>{name}</h3>
                      <p>{text}</p>
                    </li>
                  ))}
                </ol>
                <p className="lf-bk-para">
                  It is made for freelancers, agencies, and small and mid-size companies. A form often goes out before a
                  person has met you, so Livoform is for the times when the form is part of how people see you.
                </p>
                <Block title="Names">
                  <dl className="lf-bk-rows">
                    {NAMES.map(([name, text]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{text}</dd>
                      </div>
                    ))}
                  </dl>
                </Block>
              </Section>

              <Section
                id="voice"
                title="Voice"
                lede="Plain and warm. Livoform uses short sentences and everyday words, and talks to one person at a time."
              >
                <Block
                  title="How it is written"
                  rule
                  note="Say “you”. Use words people say out loud. Leave out hype, filler and em dashes. When something fails, say what happened and what to do next."
                >
                  <div className="lf-bk-voices">
                    <div className="lf-bk-voice" data-ground="sky">
                      <h4>On the website</h4>
                      <p>Livoform asks a question or makes one clear promise.</p>
                      <ul>
                        {MARKETING_WORDS.map(([words, where]) => (
                          <li key={words}>
                            <q>{words}</q>
                            <span>{where}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="lf-bk-voice">
                      <h4>In the product</h4>
                      <p>Livoform says what happened and what comes next.</p>
                      <ul>
                        {PRODUCT_WORDS.map(([words, where]) => (
                          <li key={words}>
                            <q>{words}</q>
                            <span>{where}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Block>
                <Block
                  title="Buttons"
                  rule={false}
                  note="A button starts with a verb and is written in sentence case, without a period. Most are one to three words."
                >
                  <div className="lf-bk-buttons">
                    <span className="lf-pill lf-pill-dark lf-pill-md">
                      <Plus size={16} strokeWidth={1.8} aria-hidden /> Create form
                    </span>
                    <span className="lf-pill lf-pill-dark lf-pill-md">Save changes</span>
                    <span className="lf-pill lf-bk-soft lf-pill-md">Export CSV</span>
                    <span className="lf-pill lf-bk-soft lf-pill-md">Explore Livoform</span>
                    <span className="lf-pill lf-pill-dark lf-pill-md">
                      Build a form <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
                    </span>
                  </div>
                </Block>
              </Section>

              <Section
                id="logo"
                title="Logo"
                lede="A symbol and a wordmark, drawn as one piece of artwork and always in a single color."
              >
                <div className="lf-bk-stage" data-ground="white">
                  <Logo size={150} style={{ width: "min(74%, 720px)", height: "auto" }} />
                </div>
                <Block
                  title="Use the artwork as it is"
                  rule
                  note="The wordmark is artwork, not type. Do not set it in a font, change its spacing or give it another color. It comes in ink #21282E and in white."
                >
                  <div className="lf-bk-grid" data-cols="3">
                    <figure className="lf-bk-tile">
                      <div className="lf-bk-stage" data-ground="white">
                        <Logo size={34} />
                      </div>
                      <figcaption>
                        <b>Full logo, ink</b> White and pale grounds.
                      </figcaption>
                    </figure>
                    <figure className="lf-bk-tile">
                      <div className="lf-bk-stage" data-ground="ink">
                        <Logo size={34} tone="inverse" />
                      </div>
                      <figcaption>
                        <b>Full logo, white</b> The site header and other ink surfaces.
                      </figcaption>
                    </figure>
                    <figure className="lf-bk-tile">
                      <div className="lf-bk-stage" data-ground="sky">
                        <NightSky />
                        <Logo size={34} tone="inverse" />
                      </div>
                      <figcaption>
                        <b>Full logo, white</b> The Night Sky, in the product and emails.
                      </figcaption>
                    </figure>
                    <figure className="lf-bk-tile">
                      <div className="lf-bk-stage" data-ground="white">
                        <Logo size={64} wordmark={false} />
                      </div>
                      <figcaption>
                        <b>Symbol</b> Where the full logo does not fit, and at the foot of emails.
                      </figcaption>
                    </figure>
                    <figure className="lf-bk-tile">
                      <div className="lf-bk-stage" data-ground="white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/icons/icon-512.png" width={104} height={104} alt="Livoform app icon" loading="lazy" />
                      </div>
                      <figcaption>
                        <b>App icon</b> Home screens. The symbol fills 70% of the width.
                      </figcaption>
                    </figure>
                    <figure className="lf-bk-tile">
                      <div className="lf-bk-stage lf-bk-favicons" data-ground="white">
                        {[32, 16].map((s) => (
                          <span key={s}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/favicon.ico" width={s} height={s} alt={`Livoform favicon at ${s} pixels`} loading="lazy" />
                            <small>{s} px</small>
                          </span>
                        ))}
                      </div>
                      <figcaption>
                        <b>Favicon</b> Browser tabs. The app icon, shown here at its real size.
                      </figcaption>
                    </figure>
                  </div>
                </Block>

                <Block
                  title="The symbol"
                  note="Four shapes: a dot and a line above a field with an answer in it. It can be read as one question on a form. The bars and the field’s outline are all 120 units thick, close to the 119-unit stems of the letters. Choose a shape to pick it out."
                >
                  <MarkAnatomy />
                </Block>

                <Block
                  title="Proportions"
                  note="Measured in units of the artwork. The symbol and the wordmark are 161 units apart, about a fifth of the logo’s height. The file has no empty space around the artwork, so any margin you see comes from the layout."
                >
                  <div className="lf-bk-panel">
                    <LockupDiagram />
                  </div>
                </Block>

                <Block title="Real sizes" rule={false} note="The logo at the sizes the site and the product use it.">
                  <ul className="lf-bk-sizes">
                    {PLACEMENTS.map((p) => (
                      <li key={p.where}>
                        <span className="lf-bk-size-stage" data-ground={p.ground}>
                          <Logo size={p.size} tone={p.ground === "white" ? "ink" : "inverse"} wordmark={!p.symbol} />
                        </span>
                        <b>{p.where}</b>
                        <span>{p.note}</span>
                      </li>
                    ))}
                  </ul>
                </Block>

                <Block
                  title="In the site header"
                  rule={false}
                  note="The logo is centered in a 60 px bar and starts 18 px from its rounded end. Those 18 pixels are the bar’s 8 px of padding and the link’s 10. The lighter shape is the link you can click, 44 px high."
                >
                  <div className="lf-bk-panel">
                    <HeaderDiagram />
                  </div>
                </Block>

                <Block
                  title="Livoform AI"
                  rule={false}
                  note="The assistant has a mark of its own: sparkle eyes and a smile in a circle that runs from green #7DC973 to blue #11548E. It stands for Livoform AI only, and never replaces the logo."
                >
                  <div className="lf-bk-panel lf-bk-ai">
                    <LivoformAiMark size={96} />
                    <LivoformAiMark size={36} />
                    <LivoformAiMark size={18} />
                    <span className="lf-bk-launch">
                      <LivoformAiMark size={36} />
                      <span>
                        <b>Livoform AI</b>
                        <small>Ask about your forms</small>
                      </span>
                    </span>
                  </div>
                </Block>

                <p className="lf-bk-files">
                  Building in the codebase? Use the shared <b>Logo</b> component, with its ink, inverse or current tone. For
                  logo files, <Link href="/contact">contact us</Link>.
                </p>
              </Section>

              <Section
                id="colors"
                title="Colors"
                lede="Ink on white, on pale blue paper, under one blue sky. Other colors are small and each has a job."
              >
                <ul className="lf-bk-colors">
                  {KEY_COLORS.map((c) => (
                    <li key={c.name}>
                      <div className="lf-bk-color" style={{ background: c.hex }} data-dark={contrast(c.hex, "#ffffff") > 3 || undefined}>
                        <h3>{c.name}</h3>
                      </div>
                      <p>{c.role}</p>
                      <div className="lf-bk-color-use" data-on={c.name === "White" ? "sky" : c.name === "Paper" ? "paper" : undefined}>
                        {c.demo}
                      </div>
                      <div className="lf-bk-values">
                        <CopyValue value={c.hex} what={`${c.name} HEX`} />
                        <CopyValue value={rgbOf(c.hex)} what={`${c.name} RGB`} />
                        <CopyValue value={c.token} what={`${c.name} token`} />
                      </div>
                    </li>
                  ))}
                </ul>

                <Block
                  title="Night Sky"
                  rule
                  note="The only background for a public hero. It is drawn in code from this gradient, top to bottom, with stars and thin cloud over it. There is no picture file behind it on the website."
                >
                  <div className="lf-bk-night">
                    <div className="lf-bk-night-sky">
                      <NightSky />
                    </div>
                    <ul>
                      {NIGHT_SKY.map(([hex, at]) => (
                        <li key={hex}>
                          <span className="lf-bk-night-chip" style={{ background: hex }} />
                          <CopyValue value={hex} what={`Night Sky at ${at}%`} />
                          <small>{at}%</small>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Block>

                <Block title="Full scales" note="Every step, with its value. Switch between HEX, RGB and the token name.">
                  <Ramps
                    ramps={[
                      { name: "Neutral", note: "Surfaces, lines and text", swatches: NEUTRALS },
                      { name: "Blue", note: "The accent, links and selection", swatches: BLUES },
                      { name: "Green", note: "Charts and success", swatches: GREENS },
                      { name: "Yellow", note: "Charts and warnings", swatches: YELLOWS },
                      { name: "Red", note: "Charts and errors", swatches: REDS },
                    ]}
                  />
                </Block>

                <Block
                  title="Colors that mean something"
                  rule={false}
                  note="Green, yellow and red report a state. They are not brand colors, so keep them out of layouts and headlines."
                >
                  <ul className="lf-bk-states">
                    {STATES.map((s) => (
                      <li key={s.name}>
                        <span style={{ background: s.bg, color: s.fg }}>{s.name}</span>
                        <b>{s.use}</b>
                        <small>{s.tokens}</small>
                      </li>
                    ))}
                  </ul>
                </Block>

                <Block
                  title="Pairs that read well"
                  rule={false}
                  note="Contrast between text and ground. WCAG AA asks for 4.5 to 1 for normal text."
                >
                  <ul className="lf-bk-pairs">
                    {PAIRS.map((p) => (
                      <li key={p.name} style={{ background: p.bg, color: p.fg }}>
                        <span className="lf-bk-pair-aa" aria-hidden>
                          Aa
                        </span>
                        <b>{p.name}</b>
                        <span>{(Math.floor(contrast(p.fg, p.bg) * 10) / 10).toFixed(1)} to 1</span>
                      </li>
                    ))}
                  </ul>
                </Block>
              </Section>

              <Section
                id="typography"
                title="Typography"
                lede="One typeface, Outfit, for everything. Bold and tight in headlines, very light in large numbers."
              >
                <Block
                  title="Outfit"
                  rule
                  note={
                    <>
                      Outfit is the only typeface, including for code and numbers. There is no monospace. It is an open
                      source family on{" "}
                      <a href="https://fonts.google.com/specimen/Outfit" target="_blank" rel="noopener">
                        Google Fonts
                      </a>
                      . If it cannot load, the page falls back to Helvetica Neue, then Arial.
                    </>
                  }
                >
                  <ul className="lf-bk-weights">
                    {WEIGHTS.map(([weight, name, use]) => (
                      <li key={weight}>
                        <span style={{ fontWeight: weight }} aria-hidden>
                          Aa
                        </span>
                        <b>
                          {name} {weight}
                        </b>
                        <small>{use}</small>
                      </li>
                    ))}
                  </ul>
                </Block>
                <Block title="On the website" rule={false}>
                  <TypeRows rows={SITE_TYPE} />
                </Block>
                <Block title="In the product" rule={false}>
                  <TypeRows rows={PRODUCT_TYPE} />
                </Block>
                <Block
                  title="On a live form"
                  rule={false}
                  note="These are the starting styles. The person who owns the form can choose another font, size and color."
                >
                  <TypeRows rows={FORM_TYPE} />
                </Block>
              </Section>

              <Section
                id="visual-language"
                title="Visual language"
                lede="White cards on pale paper, round corners, soft shadows and a sky overhead."
              >
                <Block
                  title="The sky in the product"
                  rule={false}
                  note="Inside the product, the header sky follows your clock. Public pages use the evening one all day."
                >
                  <div className="lf-bk-grid" data-cols="3">
                    {SKIES.map((s) => (
                      <figure key={s.period} className="lf-bk-tile">
                        <div className="lf-bk-sky">
                          <AppSky period={s.period} />
                        </div>
                        <figcaption>
                          <b>{s.name}</b> {s.when}. {s.stops}.
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </Block>

                <Block
                  title="Inset cards"
                  rule={false}
                  note="A public page is a stack of rounded cards on paper. The gap and side margin are 10 to 20 px, the corners 20 to 34 px, and each card has a 1 px ring in blue 400 at 25%."
                >
                  <div className="lf-bk-frame" aria-hidden>
                    <span data-part="sky" />
                    <span data-part="card">
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                </Block>

                <Block
                  title="Corners"
                  rule
                  note="Every control in the product and on the site is a pill, and icon buttons are circles. Surfaces step up in size as they get larger."
                >
                  <ul className="lf-bk-radii">
                    {RADII.map(([r, use]) => (
                      <li key={r}>
                        <span style={{ borderTopLeftRadius: Math.min(r, 76) }} aria-hidden />
                        <b>{r === 999 ? "Pill" : `${r} px`}</b>
                        <small>{use}</small>
                      </li>
                    ))}
                  </ul>
                </Block>

                <Block
                  title="Shadows"
                  rule={false}
                  note="Cards in the product have no border. A wide, faint shadow in rgb(44, 48, 52) lifts them off the paper."
                >
                  <ul className="lf-bk-shadows">
                    {SHADOWS.map(([name, use, value]) => (
                      <li key={name}>
                        <span style={{ boxShadow: `var(--shadow-${name})` }}>{use}</span>
                        <small>{value}</small>
                      </li>
                    ))}
                  </ul>
                </Block>

                <Block
                  title="Icons"
                  rule={false}
                  note={
                    <>
                      Icons come from{" "}
                      <a href="https://lucide.dev" target="_blank" rel="noopener">
                        Lucide
                      </a>
                      , usually with a 1.8 stroke and 14 to 22 px in size. They take the color of the text beside them.
                    </>
                  }
                >
                  <ul className="lf-bk-icons">
                    {ICONS.map(([Icon, name]) => (
                      <li key={name}>
                        <Icon size={22} strokeWidth={1.8} aria-hidden />
                        <span>{name}</span>
                      </li>
                    ))}
                  </ul>
                </Block>

                <Block
                  title="Form pieces"
                  rule={false}
                  note="Livoform decorates with parts of a form. A word in a headline can sit in a field, as it does on the home page. Small faded fields, switches and stars float behind it."
                >
                  <div className="lf-bk-motif">
                    <NightSky />
                    <p>
                      What will your next{" "}
                      <span className="lf-hero-pill">
                        <span>
                          <Check size={20} strokeWidth={2.4} aria-hidden />
                        </span>
                        form
                      </span>{" "}
                      do?
                    </p>
                  </div>
                </Block>
              </Section>

              <Section
                id="motion"
                title="Motion"
                lede="Movement is quick and soft, and it shows what changed. Nothing here plays until you press Play."
              >
                <Block
                  title="Signature reveal"
                  note="New, made for this guide. The logo fills itself in the way a person fills in a form: the dot, the line, the field, the answer, then the name. For the start or end of a video, or a slide. 2 seconds."
                >
                  <RevealStage kind="signature" name="Signature reveal" />
                </Block>
                <Block
                  title="Short reveal"
                  note="New, made for this guide. The symbol stays readable while the line and the answer fill in from the left. For small places, such as a loading screen or a social avatar. 0.6 seconds."
                >
                  <RevealStage kind="short" name="Short reveal" />
                </Block>
                <Block
                  title="Livoform AI’s moods"
                  rule={false}
                  note="Already in the product. The assistant’s mark follows the conversation. With reduced motion turned on it keeps still."
                >
                  <MarkMoods />
                </Block>
                <Block
                  title="Timing"
                  rule={false}
                  note="With reduced motion turned on, the timings that menus, buttons and cards share drop to zero."
                >
                  <dl className="lf-bk-rows">
                    {TIMINGS.map(([ms, name, use]) => (
                      <div key={name}>
                        <dt>
                          {ms} <small>{name}</small>
                        </dt>
                        <dd>{use}</dd>
                      </div>
                    ))}
                  </dl>
                  <Easings />
                </Block>
              </Section>

              <Section
                id="applications"
                title="In use"
                lede="The brand on real pages. The numbers point out what to reuse."
              >
                <div className="lf-bk-shots">
                  {SHOTS.map((s) => (
                    <figure key={s.src} data-phone={s.phone || undefined}>
                      <div className="lf-bk-shot">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={s.src} width={s.width} height={s.height} alt={s.alt} loading="lazy" decoding="async" />
                        {s.notes.map((n, i) => (
                          <span key={n.text} className="lf-bk-pin" style={{ left: `${n.x}%`, top: `${n.y}%` }} aria-hidden>
                            {i + 1}
                          </span>
                        ))}
                      </div>
                      <figcaption>
                        <h3>{s.title}</h3>
                        <ol>
                          {s.notes.map((n) => (
                            <li key={n.text}>{n.text}</li>
                          ))}
                        </ol>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </Section>

              <p className="lf-bk-end">
                <span>
                  Something missing? <Link href="/contact">Contact us</Link>.
                </span>
                <a href="#top" className="lf-pill lf-bk-soft lf-pill-md">
                  <ArrowUp size={16} strokeWidth={1.8} aria-hidden /> Back to top
                </a>
              </p>
            </div>
          </div>
        </main>
      </PublicPage>
    </>
  );
}
