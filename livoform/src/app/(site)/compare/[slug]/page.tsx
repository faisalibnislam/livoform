import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarCheck, FileCheck, Plus } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { PublicPage } from "@/components/site/PublicPage";
import { CompareTable } from "@/components/site/CompareTable";
import { JsonLd, breadcrumb, faqPage } from "@/components/site/JsonLd";
import { COMPARE_ASOF, COMPARE_ROWS, PAIRS, RIVALS, pairBySlug, pairSlug, rivalBySlug, roundupBySlug } from "@/content/compare";
import { PairPage } from "@/components/compare/PairPage";
import { Reveal } from "@/components/site/Reveal";
import { Beyond } from "@/components/compare/Beyond";
import { RivalCard } from "@/components/compare/RivalCard";
import { SwitchBox } from "@/components/compare/SwitchBox";
import { Logo } from "@/components/brand/Logo";
import { SITE_URL } from "@/lib/site";
import { coreOnSale } from "@/lib/onSale";
import { withPlans } from "@/lib/planCopy";

/** Plan names in the copy follow whether Core is on sale; the page is rebuilt every few minutes to notice. */
export const revalidate = 300;

export function generateStaticParams() {
  return [...RIVALS.map((r) => ({ slug: r.slug })), ...PAIRS.map((p) => ({ slug: pairSlug(p) }))];
}

export async function generateMetadata(
  props: PageProps<"/compare/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const core = await coreOnSale();
  const pair = withPlans(pairBySlug(slug), core);
  if (pair) {
    const url = `${SITE_URL}/compare/${slug}`;
    return {
      title: pair.seo,
      description: pair.meta,
      alternates: { canonical: url },
      openGraph: { type: "article", siteName: "Livoform", url, title: pair.seo, description: pair.meta },
      twitter: { card: "summary_large_image", title: pair.seo, description: pair.meta },
    };
  }
  const r = withPlans(rivalBySlug(slug), core);
  if (!r) return {};
  // People search "typeform alternative"; " | Livoform" is added after it.
  const title = `${r.name} alternative: Livoform vs ${r.name}`.length <= 50 ? `${r.name} alternative: Livoform vs ${r.name}` : `${r.name} alternative: Livoform compared`;
  return {
    title,
    description: r.meta,
    alternates: { canonical: `${SITE_URL}/compare/${r.slug}` },
    openGraph: {
      type: "article",
      siteName: "Livoform",
      url: `${SITE_URL}/compare/${r.slug}`,
      title,
      description: r.meta,
    },
    twitter: { card: "summary_large_image", title, description: r.meta },
  };
}

export default async function CompareDetailPage(props: PageProps<"/compare/[slug]">) {
  const { slug } = await props.params;
  // "<a>-vs-<b>": two other products head to head.
  const core = await coreOnSale();
  const pair = pairBySlug(slug);
  if (pair) return <PairPage pair={pair} core={core} />;
  const raw = rivalBySlug(slug);
  if (!raw) notFound();
  const r = withPlans(raw, core);

  const i = RIVALS.indexOf(raw);
  const more = withPlans([1, 2, 3].map((k) => RIVALS[(i + k) % RIVALS.length]!), core);
  const rowCount = r.rows?.length ?? COMPARE_ROWS.length;
  const roundup = roundupBySlug(r.slug);
  const pairs = PAIRS.filter((p) => p.a === r.slug || p.b === r.slug);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Compare", url: `${SITE_URL}/compare` },
              { name: `Livoform vs ${r.name}`, url: `${SITE_URL}/compare/${r.slug}` },
            ]),
            faqPage(r.faqs),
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
              <Link href="/compare">Compare</Link>
              <span>/</span>
              <span style={{ color: "#ffffff" }}>Livoform vs {r.name}</span>
            </nav>
            <h1 className="lf-cmp-h1">
              Livoform vs {r.name}
              <span className="lf-cmp-h1-sub">The free {r.name} alternative</span>
            </h1>
            <p className="lf-cmp-hero-p">{r.meta}</p>
            <ul className="lf-cmp-facts">
              <li>
                <b>{rowCount}</b> things compared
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
          style={{
            padding: "clamp(34px,5vw,64px) clamp(20px,5vw,56px) clamp(44px,6vw,72px)",
          }}
        >
          <Reveal className="lf-measure">
            <div className="lf-vs" data-rise>
              <div className="lf-vs-side">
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
              <span className="lf-vs-badge" aria-hidden>
                vs
              </span>
              <div className="lf-vs-side" data-ours>
                <span className="lf-vs-mono" aria-hidden>
                  <Logo size={18} wordmark={false} tone="inverse" />
                </span>
                <h2>Pick Livoform when</h2>
                <p>{r.ourWhen}</p>
                <p className="lf-vs-line">
                  A complete workspace for designing the form, shaping the journey, and
                  using what comes back. Free to start.
                </p>
              </div>
            </div>

            {r.importExample && (
              <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-switch">
                <span className="lf-more-kicker">Switch in 60 seconds</span>
                <h2 id="cmp-switch" className="lf-cmp-h2">
                  Bring your {r.name} form with you
                </h2>
                <p className="lf-cmp-lede">
                  Paste its link. The questions, options, pages and required answers come over, and anything that
                  can&rsquo;t is listed for you to add.
                </p>
                <SwitchBox rival={r.name} example={r.importExample} />
              </section>
            )}

            <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-rows">
              <h2 id="cmp-rows" className="lf-cmp-h2">
                Feature by feature
              </h2>
              <p className="lf-cmp-lede">
                Based on each product&rsquo;s own pricing page, help centre and developer docs, {COMPARE_ASOF}, and
                the free plan unless a row says otherwise. A dash means the feature exists
                but is narrower. Plans change, so check theirs before you decide.
              </p>
              <CompareTable rival={r} core={core} />
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-beyond">
              <span className="lf-more-kicker">Try it here</span>
              <h2 id="cmp-beyond" className="lf-cmp-h2">
                What a table can&rsquo;t show
              </h2>
              <p className="lf-cmp-lede">
                A tick says a feature exists. These show how it works in Livoform.
              </p>
              <Beyond core={core} />
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-faq">
              <h2 id="cmp-faq" className="lf-cmp-h2">
                Questions people ask
              </h2>
              <div className="lf-cmp-faq">
                {r.faqs.map((f, k) => (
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
                Choose the tool that fits the job. Choose Livoform when the form is part of
                how people see you.
              </p>
              <Link href="/signup" className="lf-pill lf-pill-dark lf-pill-md">
                Build a form <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
              </Link>
            </div>

            <section className="lf-cmp-sec" data-rise aria-labelledby="cmp-more">
              <h2 id="cmp-more" className="lf-cmp-h2">
                More comparisons
              </h2>
              <div className="lf-rc-grid">
                {more.map((x) => (
                  <RivalCard key={x.slug} r={x} core={core} />
                ))}
              </div>
              {pairs.length > 0 && (
                <ul className="lf-alt-links" style={{ marginTop: 20 }}>
                  {pairs.map((p) => (
                    <li key={pairSlug(p)}>
                      <Link href={`/compare/${pairSlug(p)}`}>
                        {rivalBySlug(p.a)?.name} vs {rivalBySlug(p.b)?.name} <ArrowRight size={14} strokeWidth={2} aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {roundup && (
                <p className="lf-cmp-all">
                  <Link href={`/alternatives/${roundup.slug}`}>
                    Every {r.name} alternative, ranked <ArrowRight size={15} strokeWidth={2} aria-hidden />
                  </Link>
                </p>
              )}
              <p className="lf-cmp-all">
                <Link href="/compare">
                  All comparisons <ArrowRight size={15} strokeWidth={2} aria-hidden />
                </Link>
              </p>
            </section>
          </Reveal>
        </main>
      </PublicPage>
    </>
  );
}
