import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowUp,
  AtSign,
  Calendar,
  Inbox,
  ListChecks,
  MessageSquare,
  Mic,
  Palette,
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
import { Ads, SocialPosts } from "@/components/brandguide/Social";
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
  { id: "overview", label: "Overview" },
  { id: "sky", label: "Sky" },
  { id: "voice", label: "Voice" },
  { id: "logo", label: "Logo" },
  { id: "livoform-ai", label: "Livoform AI" },
  { id: "colors", label: "Colors" },
  { id: "typography", label: "Typography" },
  { id: "visual-language", label: "Visual language" },
  { id: "motion", label: "Motion" },
  { id: "merch", label: "Merch" },
  { id: "social", label: "Social and ads" },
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
          <div className="lf-bk-measure lf-bk-layout">
            <GuideNav sections={SECTIONS} />

            <div className="lf-bk-body">
              <Section id="overview" title="Overview" lede="An online form builder for people whose forms are part of how they look.">
                <Journey />
              </Section>

              <Section id="sky" title="A sky that keeps time" lede="Open the app at 9 am or 9 pm and you see a different sky.">
                <DayCycle />
              </Section>

              <Section id="voice" title="Voice" lede="Plain and warm, to one person at a time.">
                <Voices />
                <Block title="How it is written" rule>
                  <ul className="lf-bk-says-rules">
                    <li>Say “you”</li>
                    <li>Everyday words</li>
                    <li>Say what to do next</li>
                    <li>Start buttons with a verb</li>
                    <li data-no>No hype</li>
                    <li data-no>No filler</li>
                    <li data-no>No em dashes</li>
                  </ul>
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
                        {name === "Sky blues" && <NightSky />}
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
                <div className="lf-bk-reveals">
                  <RevealStage kind="signature" name="Signature reveal" />
                  <RevealStage kind="short" name="Short reveal" />
                </div>
                <Block title="Curves and timing">
                  <Easings />
                </Block>
              </Section>

              <Section id="merch" title="Merch" lede="Livoform on things you can hold. These are mockups.">
                <Merch />
              </Section>

              <Section id="social" title="Social and ads" lede="Livoform in a feed. These are examples to start from.">
                <SocialPosts />
                <Block title="Digital ads" note="728 × 90, 300 × 250, 1200 × 628 and 300 × 600.">
                  <Ads />
                </Block>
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
