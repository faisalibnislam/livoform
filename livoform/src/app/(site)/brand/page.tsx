import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import {
  ArrowRight,
  ArrowUp,
  AtSign,
  Calendar,
  Inbox,
  ListChecks,
  MessageSquare,
  Mic,
  Palette,
  Plus,
  Star,
  Type,
  Upload,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { NightSky } from "@/components/brand/NightSky";
import { ContrastLab, KeyColors } from "@/components/brandguide/ColorPlay";
import { CopySectionLink, CopyValue } from "@/components/brandguide/Copy";
import { DayCycle } from "@/components/brandguide/DayCycle";
import { Easings } from "@/components/brandguide/Easings";
import { GuideNav, type GuideSection } from "@/components/brandguide/GuideNav";
import { Journey } from "@/components/brandguide/Journey";
import { LogoSizes, LogoStage } from "@/components/brandguide/LogoStage";
import { MarkAnatomy } from "@/components/brandguide/MarkAnatomy";
import { MarkMoods } from "@/components/brandguide/MarkMoods";
import { Merch } from "@/components/brandguide/Merch";
import { BLUES, GREENS, NEUTRALS, NIGHT_SKY, REDS, YELLOWS } from "@/components/brandguide/palette";
import { Ramps } from "@/components/brandguide/Ramps";
import { RevealStage } from "@/components/brandguide/RevealStage";
import { Corners, FormPieces } from "@/components/brandguide/ShapePlay";
import { Shots } from "@/components/brandguide/Shots";
import { TypeSets, WeightStage } from "@/components/brandguide/TypePlay";
import { Voices } from "@/components/brandguide/Voices";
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
  { id: "sky", label: "Sky" },
  { id: "overview", label: "Overview" },
  { id: "voice", label: "Voice" },
  { id: "logo", label: "Logo" },
  { id: "livoform-ai", label: "Livoform AI" },
  { id: "colors", label: "Colors" },
  { id: "typography", label: "Typography" },
  { id: "visual-language", label: "Visual language" },
  { id: "motion", label: "Motion" },
  { id: "merch", label: "Merch" },
  { id: "applications", label: "In use" },
] as const satisfies readonly GuideSection[];

type SectionId = (typeof SECTIONS)[number]["id"];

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

/** `rule` marks a standing decision. Everything else is what the site and the product do now. */
function Block({ title, rule, note, children }: { title: string; rule?: boolean; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="lf-bk-block">
      <div className="lf-bk-block-head">
        <h3>{title}</h3>
        {rule && <span className="lf-bk-kind">Rule</span>}
      </div>
      {note && <p className="lf-bk-note">{note}</p>}
      {children}
    </div>
  );
}

/** Share of the pixels on the home, dashboard and logic pages, counted from their pictures. */
const MIX = [
  ["Sky blues", 50, "var(--gradient-hero)", "#ffffff"],
  ["White", 18, "#ffffff", "#21282E"],
  ["Paper", 14, "#f7fbff", "#21282E"],
  ["Ink", 5, "#21282E", "#ffffff"],
  ["The rest", 13, "linear-gradient(90deg,#c9ced2,#7ec973,#e5c34a,#f09090)", "#21282E"],
] as const;

const STATES = [
  { name: "Success", fg: "#337c38", bg: "#edf8e9" },
  { name: "Warning", fg: "#846a11", bg: "#fdf7e0" },
  { name: "Error", fg: "#b33e3a", bg: "#fdeeed" },
  { name: "Info", fg: "#1a5b95", bg: "#d8e9f7" },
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

const SHADOWS = [
  ["card", "Cards"],
  ["md", "On hover"],
  ["float", "Menus"],
] as const;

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
            <p className="lf-story-lead">How Livoform looks, sounds and moves. Press anything.</p>
          </div>
        </section>

        <main id="lf-main" className="lf-main lf-bk-main">
          <DayCycle />
          <div className="lf-bk-measure lf-bk-layout">
            <GuideNav sections={SECTIONS} />

            <div className="lf-bk-body">
              <Section id="overview" title="Overview" lede="An online form builder for people whose forms are part of how they look.">
                <Journey />
                <div className="lf-bk-names">
                  <p>
                    <b>Livoform</b>
                    <span>One word, capital L</span>
                  </p>
                  <p>
                    <b>Livoform AI</b>
                    <span>The assistant</span>
                  </p>
                  <p>
                    <b>Forms people actually finish</b>
                    <span>The line that goes with the name</span>
                  </p>
                </div>
              </Section>

              <Section id="voice" title="Voice" lede="Plain and warm, to one person at a time.">
                <Voices />
                <Block title="How it is written" rule>
                  <ul className="lf-bk-says-rules">
                    <li>Say “you”</li>
                    <li>Everyday words</li>
                    <li>Say what to do next</li>
                    <li data-no>No hype</li>
                    <li data-no>No filler</li>
                    <li data-no>No em dashes</li>
                  </ul>
                </Block>
                <Block title="Buttons start with a verb">
                  <div className="lf-bk-buttons">
                    <span className="lf-pill lf-pill-dark lf-pill-md">
                      <Plus size={16} strokeWidth={1.8} aria-hidden /> Create form
                    </span>
                    <span className="lf-pill lf-pill-dark lf-pill-md">Save changes</span>
                    <span className="lf-pill lf-bk-soft lf-pill-md">Export CSV</span>
                    <span className="lf-pill lf-pill-dark lf-pill-md">
                      Build a form <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
                    </span>
                  </div>
                </Block>
              </Section>

              <Section id="logo" title="Logo" lede="One piece of artwork, always in one color.">
                <LogoStage />
                <Block title="Use the artwork as it is" rule note="Ink #21282E or white. Never retyped, respaced or recolored.">
                  <div className="lf-bk-grid" data-cols="3">
                    <figure className="lf-bk-tile">
                      <div className="lf-bk-stage" data-ground="white">
                        <Logo size={72} wordmark={false} />
                      </div>
                      <figcaption>Symbol, for small places</figcaption>
                    </figure>
                    <figure className="lf-bk-tile">
                      <div className="lf-bk-stage" data-ground="white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/icons/icon-512.png" width={104} height={104} alt="Livoform app icon" loading="lazy" />
                      </div>
                      <figcaption>App icon</figcaption>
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
                      <figcaption>Favicon</figcaption>
                    </figure>
                  </div>
                </Block>
                <Block title="The symbol is a question on a form">
                  <MarkAnatomy />
                </Block>
                <Block title="Real sizes" note="Drawn at twice their size.">
                  <LogoSizes />
                </Block>
                <Block title="Proportions" note="In units of the artwork.">
                  <div className="lf-bk-panel">
                    <LockupDiagram />
                  </div>
                </Block>
              </Section>

              <Section id="livoform-ai" title="Livoform AI" lede="A face for the assistant. It never replaces the logo.">
                <MarkMoods />
              </Section>

              <Section id="colors" title="Colors" lede="Ink on white, under one blue sky.">
                <KeyColors />
                <Block title="How much of each" note="Counted from the home page, the dashboard and a feature page.">
                  <ul className="lf-bk-mix">
                    {MIX.map(([name, n, background, color]) => (
                      <li key={name} style={{ flexGrow: n, background, color }}>
                        <b>{n}%</b>
                        <span>{name}</span>
                      </li>
                    ))}
                  </ul>
                </Block>
                <Block title="Night Sky" rule note="The only background for a public hero.">
                  <div className="lf-bk-night">
                    <NightSky />
                    <ul>
                      {NIGHT_SKY.map(([hex, at]) => (
                        <li key={hex}>
                          <span style={{ background: hex }} />
                          <CopyValue value={hex} what={`Night Sky at ${at}%`} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </Block>
                <Block title="Full scales" note="Press a step to copy it.">
                  <Ramps
                    ramps={[
                      { name: "Neutral", swatches: NEUTRALS },
                      { name: "Blue", swatches: BLUES },
                      { name: "Green", swatches: GREENS },
                      { name: "Yellow", swatches: YELLOWS },
                      { name: "Red", swatches: REDS },
                    ]}
                  />
                </Block>
                <Block title="Check a pair" note="Normal text needs 4.5 to 1.">
                  <ContrastLab />
                </Block>
                <Block title="Only for states">
                  <ul className="lf-bk-states">
                    {STATES.map((s) => (
                      <li key={s.name} style={{ background: s.bg, color: s.fg }}>
                        {s.name}
                      </li>
                    ))}
                  </ul>
                </Block>
              </Section>

              <Section id="typography" title="Typography" lede="One typeface for everything: Outfit.">
                <WeightStage />
                <Block
                  title="Outfit only"
                  rule
                  note={
                    <>
                      Numbers and code too. It is free on{" "}
                      <a href="https://fonts.google.com/specimen/Outfit" target="_blank" rel="noopener">
                        Google Fonts
                      </a>
                      .
                    </>
                  }
                >
                  <TypeSets />
                </Block>
              </Section>

              <Section id="visual-language" title="Visual language" lede="Round, soft and made of form parts.">
                <FormPieces />
                <Block title="Corners" rule note="Every control is a pill. Surfaces get rounder as they grow.">
                  <Corners />
                </Block>
                <Block title="Inset cards">
                  <div className="lf-bk-frame" aria-hidden>
                    <span data-part="sky" />
                    <span data-part="card">
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                </Block>
                <Block title="Shadows">
                  <ul className="lf-bk-shadows">
                    {SHADOWS.map(([name, use], i) => (
                      <li key={name} style={{ boxShadow: `var(--shadow-${name})`, "--i": i } as CSSProperties}>
                        {use}
                      </li>
                    ))}
                  </ul>
                </Block>
                <Block
                  title="Icons"
                  note={
                    <>
                      <a href="https://lucide.dev" target="_blank" rel="noopener">
                        Lucide
                      </a>
                      , 1.8 stroke, 14 to 22 px.
                    </>
                  }
                >
                  <div className="lf-bk-icons">
                    {[0, 1].map((copy) => (
                      <ul key={copy} aria-hidden={copy === 1 || undefined}>
                        {ICONS.map(([Icon, name]) => (
                          <li key={name}>
                            <Icon size={22} strokeWidth={1.8} aria-hidden />
                            {name}
                          </li>
                        ))}
                      </ul>
                    ))}
                  </div>
                </Block>
              </Section>

              <Section id="motion" title="Motion" lede="Quick and soft, and it shows what changed.">
                <Block title="Signature reveal" note="The logo fills itself in like a form. For video and slides.">
                  <RevealStage kind="signature" name="Signature reveal" />
                </Block>
                <Block title="Short reveal" note="For loading screens and avatars.">
                  <RevealStage kind="short" name="Short reveal" />
                </Block>
                <Block title="Curves and timing">
                  <Easings />
                </Block>
              </Section>

              <Section id="merch" title="Merch" lede="Livoform on things you can hold. These are mockups.">
                <Merch />
              </Section>

              <Section id="applications" title="In use" lede="Real pages. Press a number.">
                <Shots />
              </Section>

              <p className="lf-bk-end">
                <span>
                  Need a logo file? <Link href="/contact">Contact us</Link>.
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
