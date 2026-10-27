import Link from "next/link";
import { ArrowRight, CalendarCheck, FileCheck, Plus } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { PublicPage } from "@/components/site/PublicPage";
import { CompareTable } from "@/components/site/CompareTable";
import { JsonLd, article, breadcrumb, faqPage } from "@/components/site/JsonLd";
import { Reveal } from "@/components/site/Reveal";
import { COMPARE_ASOF, PAIRS, pairRows, pairSlug, rivalBySlug, roundupBySlug, type Pair } from "@/content/compare";
import { SITE_URL } from "@/lib/site";

/**
 * "<A> vs <B>": two other products head to head, at /compare/<a>-vs-<b>.
 * Each says when to pick either one, and offers Formkit as the third option
 * rather than pretending to be neutral.
 */
export function PairPage({ pair }: { pair: Pair }) {
  const a = rivalBySlug(pair.a)!;
  const b = rivalBySlug(pair.b)!;
  const slug = pairSlug(pair);
  const url = `${SITE_URL}/compare/${slug}`;
  const rows = pairRows(pair);
  const others = PAIRS.filter((p) => p !== pair && (p.a === pair.a || p.b === pair.a || p.a === pair.b || p.b === pair.b));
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
              { name: "Formkit", url: `${SITE_URL}/` },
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
          className="fk-hero"
          style={{ padding: "calc(104px + clamp(20px,4vw,44px)) clamp(20px,5vw,56px) clamp(48px,6vw,72px)" }}
        >
          <NightSky />
          <div className="fk-hero-inner fk-measure">
            <nav aria-label="Breadcrumb" className="fk-crumbs">
              <Link href="/">Formkit</Link>
              <span>/</span>
              <Link href="/compare">Compare</Link>
              <span>/</span>
              <span style={{ color: "#ffffff" }}>
                {a.name} vs {b.name}
              </span>
            </nav>
            <h1 className="fk-cmp-h1">
              {a.name} vs {b.name}
              <span className="fk-cmp-h1-sub">Which one to pick, and when</span>
            </h1>
            <p className="fk-cmp-hero-p">{pair.meta}</p>
            <ul className="fk-cmp-facts">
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
          id="fk-main"
          className="fk-main"
          style={{ padding: "clamp(34px,5vw,64px) clamp(20px,5vw,56px) clamp(44px,6vw,72px)" }}
        >
          <Reveal className="fk-measure">
            <section className="fk-cmp-sec" data-rise aria-labelledby="pair-short">
              <h2 id="pair-short" className="fk-cmp-h2">
                The short answer
              </h2>
              <p className="fk-cmp-lede">{pair.intro}</p>
              <p className="fk-cmp-lede">
                <b>{pair.verdict}</b>
              </p>
            </section>

            <div className="fk-vs" data-rise>
              {[a, b].map((r) => (
                <div key={r.slug} className="fk-vs-side">
                  <span className="fk-vs-mono" aria-hidden>
                    {r.name
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)}
                  </span>
                  <h2>Pick {r.name} when</h2>
                  <p>{r.when}</p>
                  <p className="fk-vs-line">{r.line}</p>
                </div>
              ))}
            </div>

            <section className="fk-cmp-sec" data-rise aria-labelledby="pair-rows">
              <h2 id="pair-rows" className="fk-cmp-h2">
                Feature by feature
              </h2>
              <p className="fk-cmp-lede">
                Based on each product&rsquo;s own pricing page, help centre and developer docs, {COMPARE_ASOF}, and the
                free plan unless a row says otherwise. Only what we could check for both is shown, with Formkit alongside.
                Plans change, so check theirs before you decide.
              </p>
              <CompareTable matrix={{ names: [a.name, b.name, "Formkit"], rows }} />
            </section>

            <section className="fk-cmp-sec" data-rise aria-labelledby="pair-faq">
              <h2 id="pair-faq" className="fk-cmp-h2">
                Questions people ask
              </h2>
              <div className="fk-cmp-faq">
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

            <div className="fk-cmp-close" data-rise>
              <p>
                Neither quite fits? Formkit is free with no cap on responses, one question at a time or a whole page, and
                your own link.
              </p>
              <Link href="/signup" className="fk-pill fk-pill-dark fk-pill-md">
                Build a form <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
              </Link>
            </div>

            <section className="fk-cmp-sec" data-rise aria-labelledby="pair-more">
              <h2 id="pair-more" className="fk-cmp-h2">
                More comparisons
              </h2>
              <ul className="fk-alt-links">
                {[a, b].map((r) => (
                  <li key={r.slug}>
                    <Link href={`/compare/${r.slug}`}>
                      Formkit vs {r.name} <ArrowRight size={14} strokeWidth={2} aria-hidden />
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
