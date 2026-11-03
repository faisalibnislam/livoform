import Link from "next/link";
import { ArrowRight, CalendarCheck, FileCheck, Plus } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { PublicPage } from "@/components/site/PublicPage";
import { CompareTable } from "@/components/site/CompareTable";
import { JsonLd, article, breadcrumb, faqPage } from "@/components/site/JsonLd";
import { Reveal } from "@/components/site/Reveal";
import { COMPARE_ASOF, PAIRS, pairRows, pairSlug, rivalBySlug, roundupBySlug, type Pair } from "@/content/compare";
import { SITE_URL } from "@/lib/site";
import { withPlans } from "@/lib/planCopy";

/**
 * "<A> vs <B>": two other products head to head, at /compare/<a>-vs-<b>.
 * Each says when to pick either one, and offers Livoform as the third option
 * rather than pretending to be neutral.
 */
export function PairPage({ pair: raw, core }: { pair: Pair; core: boolean }) {
  // Livoform's plan names follow whether Core is on sale (src/lib/planCopy.ts).
  const pair = withPlans(raw, core);
  const a = withPlans(rivalBySlug(pair.a)!, core);
  const b = withPlans(rivalBySlug(pair.b)!, core);
  const slug = pairSlug(pair);
  const url = `${SITE_URL}/compare/${slug}`;
  const rows = withPlans(pairRows(raw), core);
  const others = PAIRS.filter((p) => p !== raw && (p.a === pair.a || p.b === pair.a || p.a === pair.b || p.b === pair.b));
  const roundups = [pair.a, pair.b].flatMap((s) => {
    const r = roundupBySlug(s);
    return r ? [{ slug: r.slug, name: rivalBySlug(r.slug)!.name }] : [];
  });

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Compare", url: `${SITE_URL}/compare` },
              { name: `${a.name} vs ${b.name}`, url },
            ]),
            article({ headline: pair.seo, description: pair.meta, url, updated: pair.updated, section: "Comparisons" }),
            faqPage(pair.faqs),
          ],
        }}
      />

      <PublicPage current="compare">
        <section
          className="lf-hero"
          style={{ padding: "calc(104px + clamp(20px,4vw,44px)) clamp(20px,5vw,56px) clamp(48px,6vw,72px)" }}
        >
          <NightSky />
          <div className="lf-hero-inner lf-measure">
            <nav aria-label="Breadcrumb" className="lf-crumbs">
              <Link href="/">Livoform</Link>
              <span>/</span>
              <Link href="/compare">Compare</Link>
              <span>/</span>
              <span style={{ color: "#ffffff" }}>
                {a.name} vs {b.name}
              </span>
            </nav>
            <h1 className="lf-cmp-h1">
              {a.name} vs {b.name}
              <span className="lf-cmp-h1-sub">Which one to pick, and when</span>
            </h1>
            <p className="lf-cmp-hero-p">{pair.meta}</p>
            <ul className="lf-cmp-facts">
              <li>
                <b>{rows.length}</b> things compared
              </li>
              <li>
                <FileCheck size={15} strokeWidth={2} aria-hidden /> Free plans, unless a row says otherwise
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
          style={{ padding: "clamp(34px,5vw,64px) clamp(20px,5vw,56px) clamp(44px,6vw,72px)" }}
        >
          <Reveal className="lf-measure">
            <section className="lf-cmp-sec" data-rise aria-labelledby="pair-short">
              <h2 id="pair-short" className="lf-cmp-h2">
                The short answer
              </h2>
              <p className="lf-cmp-lede">{pair.intro}</p>
              <p className="lf-cmp-lede">
                <b>{pair.verdict}</b>
              </p>
            </section>

            <div className="lf-vs" data-rise>
              {[a, b].map((r) => (
                <div key={r.slug} className="lf-vs-side">
                  <span className="lf-vs-mono" aria-hidden>
                    {r.name
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)}
                  </span>
                  <h2>Pick {r.name} when</h2>
                  <p>{r.when}</p>
                  <p className="lf-vs-line">{r.line}</p>
                </div>
              ))}
            </div>

            <section className="lf-cmp-sec" data-rise aria-labelledby="pair-rows">
              <h2 id="pair-rows" className="lf-cmp-h2">
                Feature by feature
              </h2>
              <p className="lf-cmp-lede">
                Based on each product&rsquo;s own pricing page, help centre and developer docs, {COMPARE_ASOF}, and the
                free plan unless a row says otherwise. Only what we could check for both is shown, with Livoform alongside.
                Plans change, so check theirs before you decide.
              </p>
              <CompareTable matrix={{ names: [a.name, b.name, "Livoform"], rows }} core={core} />
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="pair-faq">
              <h2 id="pair-faq" className="lf-cmp-h2">
                Questions people ask
              </h2>
              <div className="lf-cmp-faq">
                {pair.faqs.map((f, k) => (
                  <details key={f.q} open={k === 0}>
                    <summary>
                      {f.q}
                      <Plus size={18} strokeWidth={2} aria-hidden />
                    </summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </section>

            <div className="lf-cmp-close" data-rise>
              <p>
                Neither quite fits? Livoform is free with no cap on responses, one question at a time or a whole page, and
                your own link.
              </p>
              <Link href="/signup" className="lf-pill lf-pill-dark lf-pill-md">
                Build a form <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
              </Link>
            </div>

            <section className="lf-cmp-sec" data-rise aria-labelledby="pair-more">
              <h2 id="pair-more" className="lf-cmp-h2">
                More comparisons
              </h2>
              <ul className="lf-alt-links">
                {[a, b].map((r) => (
                  <li key={r.slug}>
                    <Link href={`/compare/${r.slug}`}>
                      Livoform vs {r.name} <ArrowRight size={14} strokeWidth={2} aria-hidden />
                    </Link>
                  </li>
                ))}
                {roundups.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/alternatives/${r.slug}`}>
                      The best {r.name} alternatives <ArrowRight size={14} strokeWidth={2} aria-hidden />
                    </Link>
                  </li>
                ))}
                {others.map((p) => (
                  <li key={pairSlug(p)}>
                    <Link href={`/compare/${pairSlug(p)}`}>
                      {rivalBySlug(p.a)!.name} vs {rivalBySlug(p.b)!.name} <ArrowRight size={14} strokeWidth={2} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        </main>
      </PublicPage>
    </>
  );
}
