import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CompareTable } from "@/components/site/CompareTable";
import { COMPARE_ASOF } from "@/content/compare";
import { HELP_ARTICLES } from "@/content/help";
import { LANDING_FAQS } from "@/content/landing";
import { HeroScene } from "./HeroScene";
import { LogicSection } from "./LogicSection";
import { AnalyticsSection } from "./AnalyticsSection";
import { IntegrationsSection } from "./IntegrationsSection";
import { LandingFeatures } from "./LandingFeatures";
import { MobileLanding } from "./MobileLanding";
import { MoreScenes } from "./MoreScenes";
import { AiBand } from "./AiBand";
import { LandingShell } from "./LandingShell";
import { withPlans } from "@/lib/planCopy";

/**
 * The marketing home: the headline in the night sky with form pieces that lean
 * with the pointer, then AI takes the stage
 * (building, deciding, answering), logic, every feature playing, analytics,
 * the integrations and the plans.
 *
 * Rendered on the server: only the interactive scenes inside it, and the
 * motion in LandingShell, run in the browser.
 */
export function LandingPage({ core = false }: { core?: boolean }) {
  return (
    <LandingShell>
      <a className="lf-skip" href="#content">
        Skip to content
      </a>
      <SiteNav />
      <span id="content" tabIndex={-1} />

      <main className="lf-lp-main">
        {/* The hero has a desktop and a phone telling; CSS shows the one that fits. */}
        <div className="lf-desk">
          <HeroScene />
        </div>
        <MobileLanding />

        {/* The same on every screen: AI first, the reason to pick Livoform.
            Each section below the hero is its own Suspense boundary, so React
            hydrates them one at a time in short tasks rather than the whole
            page in one long one; the HTML is all there from the server. */}
        <Suspense fallback={null}>
          <AiBand core={core} />
        </Suspense>
        <Suspense fallback={null}>
          <LogicSection core={core} />
        </Suspense>
        <Suspense fallback={null}>
          <LandingFeatures core={core} />
        </Suspense>
        <Suspense fallback={null}>
          <AnalyticsSection />
        </Suspense>
        <IntegrationsSection core={core} />

        {/* The plans. */}
        <Suspense fallback={null}>
          <MoreScenes core={core} />
        </Suspense>

        <section id="compare" className="lf-lp-compare">
          <h2 className="lf-lp-h2">Three ways to ask a question.</h2>
          <p className="lf-lp-lede">
            Based on what each one gives you for free in {COMPARE_ASOF}. Paid plans differ, and all
            three are good tools.
          </p>
          <div className="lf-lp-compare-table">
            <CompareTable core={core} />
          </div>
          <p className="lf-lp-close">
            Pick the tool that fits the job. Pick Livoform when the form is part of how people see
            you.
          </p>
        </section>

        <section id="faq" className="lf-lp-faq">
          <div className="lf-lp-faq-grid">
            <div className="lf-lp-faq-intro">
              <h2 className="lf-lp-h2">Questions people ask</h2>
              <p className="lf-lp-lede">
                The rest is in the help center: {HELP_ARTICLES.length} articles on building forms, AI,
                logic, responses, companies and billing.
              </p>
              <div className="lf-lp-faq-links">
                <Link href="/help" className="lf-pill lf-pill-light">
                  Visit the help center
                  <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden />
                </Link>
                <Link href="/signup" className="lf-pill lf-pill-dark">
                  Start building free
                  <ArrowRight size={17} strokeWidth={1.8} aria-hidden />
                </Link>
              </div>
            </div>

            <div className="lf-lp-faq-list">
              {withPlans(LANDING_FAQS, core).map((f, i) => (
                <details key={f.q} className="lf-lp-faq-item" open={i === 0}>
                  <summary>
                    <h3>{f.q}</h3>
                    <Plus size={18} strokeWidth={2} aria-hidden />
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </LandingShell>
  );
}
