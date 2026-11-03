import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarCheck, FileCheck, Plus } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { PublicPage } from "@/components/site/PublicPage";
import { JsonLd, article, breadcrumb, faqPage } from "@/components/site/JsonLd";
import { COMPARE_ASOF, ROUNDUPS, rivalBySlug, roundupBySlug } from "@/content/compare";
import { Reveal } from "@/components/site/Reveal";
import { Logo } from "@/components/brand/Logo";
import { SITE_URL } from "@/lib/site";
import { coreOnSale } from "@/lib/onSale";
import { withPlans } from "@/lib/planCopy";

/** Plan names in the copy follow whether Core is on sale; the page is rebuilt every few minutes to notice. */
export const revalidate = 300;

export function generateStaticParams() {
  return ROUNDUPS.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata(props: PageProps<"/alternatives/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const r = withPlans(roundupBySlug(slug), await coreOnSale());
  if (!r) return {};
  const url = `${SITE_URL}/alternatives/${r.slug}`;
  return {
    title: r.seo,
    description: r.meta,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: "Livoform", url, title: r.seo, description: r.meta },
    twitter: { card: "summary_large_image", title: r.seo, description: r.meta },
  };
}

/** A pick's name and where to read more: Livoform's features, or the one-to-one comparison. */
function pickOf(slug: string) {
  if (slug === "livoform") return { name: "Livoform", href: "/features", more: "See what Livoform does" };
  const rival = rivalBySlug(slug);
  return rival ? { name: rival.name, href: `/compare/${rival.slug}`, more: `Livoform vs ${rival.name}` } : null;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);
}

/**
 * "Best <product> alternatives": a ranked list built only from facts already
 * checked for the comparisons (content/compare.ts), with Livoform first and
 * saying so.
 */
export default async function AlternativesPage(props: PageProps<"/alternatives/[slug]">) {
  const { slug } = await props.params;
  const r = withPlans(roundupBySlug(slug), await coreOnSale());
  const replaced = r ? rivalBySlug(r.slug) : null;
  if (!r || !replaced) notFound();

  const url = `${SITE_URL}/alternatives/${r.slug}`;
  const picks = r.picks.flatMap((p) => {
    const who = pickOf(p.slug);
    return who ? [{ ...p, ...who }] : [];
  });
  const others = ROUNDUPS.filter((x) => x.slug !== r.slug);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Compare", url: `${SITE_URL}/compare` },
              { name: `${replaced.name} alternatives`, url },
            ]),
            article({ headline: r.seo, description: r.meta, url, updated: r.updated, section: "Comparisons" }),
            {
              "@type": "ItemList",
              name: r.seo,
              itemListOrder: "https://schema.org/ItemListOrderAscending",
              itemListElement: picks.map((p, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: p.name,
                url: `${SITE_URL}${p.href}`,
              })),
            },
            faqPage(r.faqs),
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
              <span style={{ color: "#ffffff" }}>{replaced.name} alternatives</span>
            </nav>
            <h1 className="lf-cmp-h1">
              The best {replaced.name} alternatives
              <span className="lf-cmp-h1-sub">Free and paid, compared</span>
            </h1>
            <p className="lf-cmp-hero-p">{r.meta}</p>
            <ul className="lf-cmp-facts">
              <li>
                <b>{picks.length}</b> tools compared
              </li>
              <li>
                <FileCheck size={15} strokeWidth={2} aria-hidden /> From each product&rsquo;s own pricing page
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
            <section className="lf-cmp-sec" data-rise aria-labelledby="alt-why">
              <h2 id="alt-why" className="lf-cmp-h2">
                Why people look for a {replaced.name} alternative
              </h2>
              <p className="lf-cmp-lede">{r.intro}</p>
              <p className="lf-cmp-lede">
                <b>Pick {replaced.name} when</b> {replaced.when}
              </p>
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="alt-how">
              <h2 id="alt-how" className="lf-cmp-h2">
                What we compared
              </h2>
              <ul className="lf-alt-criteria">
                {r.criteria.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </section>

            <section className="lf-cmp-sec" aria-labelledby="alt-list">
              <h2 id="alt-list" className="lf-cmp-h2" data-rise>
                {picks.length} {replaced.name} alternatives worth trying
              </h2>
              <ol className="lf-alt-list">
                {picks.map((p, i) => (
                  <li key={p.slug} className="lf-alt-pick" data-rise data-ours={p.slug === "livoform" || undefined}>
                    <span className="lf-alt-mono" aria-hidden>
                      {p.slug === "livoform" ? <Logo size={18} wordmark={false} tone="inverse" /> : initials(p.name)}
                    </span>
                    <div className="lf-alt-body">
                      <h3>
                        <span>
                          <span className="lf-alt-n">{i + 1}.</span> {p.name}
                        </span>
                        <small>Best for: {p.bestFor}</small>
                      </h3>
                      <p>{p.why}</p>
                      <dl className="lf-alt-facts">
                        <div>
                          <dt>Free plan</dt>
                          <dd>{p.free}</dd>
                        </div>
                        {p.paid && (
                          <div>
                            <dt>First paid plan</dt>
                            <dd>{p.paid}</dd>
                          </div>
                        )}
                      </dl>
                      <Link href={p.href} className="lf-alt-more">
                        {p.more} <ArrowRight size={14} strokeWidth={2} aria-hidden />
                      </Link>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <div className="lf-cmp-close" data-rise>
              <p>
                Try Livoform free with no cap on responses. Paste a {replaced.name} link to bring a form across, or
                describe one and Livoform AI writes it.
              </p>
              <Link href="/signup" className="lf-pill lf-pill-dark lf-pill-md">
                Build a form <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
              </Link>
            </div>

            <section className="lf-cmp-sec" data-rise aria-labelledby="alt-faq">
              <h2 id="alt-faq" className="lf-cmp-h2">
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

            <section className="lf-cmp-sec" data-rise aria-labelledby="alt-more">
              <h2 id="alt-more" className="lf-cmp-h2">
                More alternatives
              </h2>
              <ul className="lf-alt-links">
                <li>
                  <Link href={`/compare/${replaced.slug}`}>
                    Livoform vs {replaced.name}, feature by feature <ArrowRight size={14} strokeWidth={2} aria-hidden />
                  </Link>
                </li>
                {others.map((o) => (
                  <li key={o.slug}>
                    <Link href={`/alternatives/${o.slug}`}>
                      {o.seo} <ArrowRight size={14} strokeWidth={2} aria-hidden />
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
          </Reveal>
        </main>
      </PublicPage>
    </>
  );
}
