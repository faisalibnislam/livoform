import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck, FileCheck } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { PublicPage } from "@/components/site/PublicPage";
import { CompareTable } from "@/components/site/CompareTable";
import { Reveal } from "@/components/site/Reveal";
import { FreeLimits } from "@/components/compare/FreeLimits";
import { Beyond } from "@/components/compare/Beyond";
import { RivalCard } from "@/components/compare/RivalCard";
import { JsonLd, breadcrumb } from "@/components/site/JsonLd";
import { COMPARE_ASOF, PAIRS, RIVALS, ROUNDUPS, pairSlug, rivalBySlug } from "@/content/compare";
import { SITE_URL } from "@/lib/site";
import { coreOnSale } from "@/lib/onSale";

const TITLE = "Compare form builders";
const DESCRIPTION =
  "Livoform compared honestly with Google Forms, Typeform, Jotform, Tally, Fillout, Microsoft Forms, SurveyMonkey and Paperform, on published pricing.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/compare` },
  openGraph: {
    type: "website",
    siteName: "Livoform",
    url: `${SITE_URL}/compare`,
    title: `${TITLE} | Livoform`,
    description: DESCRIPTION,
  },
};

/** Plan names in the copy follow whether Core is on sale; the page is rebuilt every few minutes to notice. */
export const revalidate = 300;

export default async function ComparePage() {
  const core = await coreOnSale();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Compare", url: `${SITE_URL}/compare` },
            ]),
          ],
        }}
      />

      <PublicPage current="compare">
        <section
          className="lf-hero"
          style={{
            padding:
              "calc(104px + clamp(20px,4vw,44px)) clamp(20px,5vw,56px) clamp(48px,6vw,72px)",
          }}
        >
          <NightSky />
          <div className="lf-hero-inner lf-measure">
            <nav aria-label="Breadcrumb" className="lf-crumbs">
              <Link href="/">Livoform</Link>
              <span>/</span>
              <span style={{ color: "#ffffff" }}>Compare</span>
            </nav>
            <h1 className="lf-cmp-h1">Livoform, next to the form builders you know</h1>
            <p className="lf-cmp-hero-p">
              Plenty of form builders collect answers well. This is what each one gives
              you for free, stated plainly, without attack language or invented
              specifications.
            </p>
            <ul className="lf-cmp-facts">
              <li>
                <b>{RIVALS.length}</b> form builders
              </li>
              <li>
                <FileCheck size={15} strokeWidth={2} aria-hidden /> Sourced from each product&rsquo;s own pages
              </li>
              <li>
                <CalendarCheck size={15} strokeWidth={2} aria-hidden /> Checked {COMPARE_ASOF}
              </li>
            </ul>
          </div>
        </section>

        <main
          id="lf-main"
          className="lf-main"
          style={{
            padding: "clamp(34px,5vw,64px) clamp(20px,5vw,56px) clamp(44px,6vw,72px)",
          }}
        >
          <Reveal className="lf-measure">
            <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-limits">
              <span className="lf-more-kicker">Start with the limit</span>
              <h2 id="cmp-limits" className="lf-cmp-h2">
                How many answers will you collect?
              </h2>
              <p className="lf-cmp-lede">
                A free plan&rsquo;s response limit decides more than any feature. Slide to
                your number and see which free plans still hold it.
              </p>
              <FreeLimits />
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-table">
              <span className="lf-more-kicker">The two most asked about</span>
              <h2 id="cmp-table" className="lf-cmp-h2">
                Google Forms, Typeform and Livoform
              </h2>
              <p className="lf-cmp-lede">
                Based on each product&rsquo;s published free tier, {COMPARE_ASOF}. A dash
                means the feature exists but is narrower, never that it is missing.
              </p>
              <CompareTable core={core} />
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-beyond">
              <span className="lf-more-kicker">Try it here</span>
              <h2 id="cmp-beyond" className="lf-cmp-h2">
                What a table can&rsquo;t show
              </h2>
              <p className="lf-cmp-lede">
                A tick says a feature exists. These show how it works in Livoform. Click
                around; nothing here needs an account.
              </p>
              <Beyond core={core} />
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-each">
              <span className="lf-more-kicker">One at a time</span>
              <h2 id="cmp-each" className="lf-cmp-h2">
                Every comparison
              </h2>
              <p className="lf-cmp-lede">
                Each one says when to pick the other product, too.
              </p>
              <div className="lf-rc-grid">
                {RIVALS.map((r) => (
                  <RivalCard key={r.slug} r={r} core={core} />
                ))}
              </div>
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-roundups">
              <span className="lf-more-kicker">Every option</span>
              <h2 id="cmp-roundups" className="lf-cmp-h2">
                Best alternatives, side by side
              </h2>
              <p className="lf-cmp-lede">
                Leaving one tool? These list every option worth trying, and what each is best at.
              </p>
              <ul className="lf-alt-links">
                {ROUNDUPS.map((x) => (
                  <li key={x.slug}>
                    <Link href={`/alternatives/${x.slug}`}>
                      The best {rivalBySlug(x.slug)?.name} alternatives <ArrowRight size={14} strokeWidth={2} aria-hidden />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/ai-form-generator">
                    Free AI form generator <ArrowRight size={14} strokeWidth={2} aria-hidden />
                  </Link>
                </li>
              </ul>
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-pairs">
              <span className="lf-more-kicker">Head to head</span>
              <h2 id="cmp-pairs" className="lf-cmp-h2">
                Deciding between two others?
              </h2>
              <p className="lf-cmp-lede">
                When to pick each one, with Livoform alongside in case neither fits.
              </p>
              <ul className="lf-alt-links">
                {PAIRS.map((p) => (
                  <li key={pairSlug(p)}>
                    <Link href={`/compare/${pairSlug(p)}`}>
                      {rivalBySlug(p.a)?.name} vs {rivalBySlug(p.b)?.name} <ArrowRight size={14} strokeWidth={2} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <div className="lf-cmp-close" data-rise>
              <p>
                Choose the tool that fits the job. Choose Livoform when the form is part of
                how people see you.
              </p>
              <Link href="/signup" className="lf-pill lf-pill-dark lf-pill-md">
                Build a form <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
              </Link>
            </div>
          </Reveal>
        </main>
      </PublicPage>
    </>
  );
}
