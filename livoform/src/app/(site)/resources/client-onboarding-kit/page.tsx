import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Plus } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { Glyph } from "@/components/brand/Glyph";
import { PublicPage } from "@/components/site/PublicPage";
import { JsonLd, breadcrumb, faqPage } from "@/components/site/JsonLd";
import { Reveal } from "@/components/site/Reveal";
import { PrintButton } from "@/components/site/PrintButton";
import { KIT_FAQS, KIT_NAME, KIT_PATH, KIT_SLUGS, KIT_STAGES, KIT_UPDATED } from "@/content/onboardingKit";
import { templateBySlug, type FormTemplate } from "@/content/templates";
import { templatePreview } from "@/content/templatePreview";
import { SITE_URL } from "@/lib/site";

/**
 * The client onboarding kit: the agency templates in the order a client
 * project meets them, with when to send each and what to do with the
 * answers. Written to be linked to, so it stands on its own and prints as a
 * checklist.
 */

const URL = `${SITE_URL}${KIT_PATH}`;
const TITLE = "Free client onboarding kit for agencies";
const DESCRIPTION =
  "Free templates for every stage of a client project, from inquiry and discovery to branding, the brief and a signed handover, with when to send each.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    type: "article",
    siteName: "Livoform",
    url: URL,
    title: `${TITLE} | Livoform`,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const TEMPLATES = KIT_SLUGS.map(templateBySlug).filter((t): t is FormTemplate => t !== null);

const PRINCIPLES = [
  {
    title: "Ask in writing, once",
    body: "A form gets the facts down in the client's own words, so nobody relies on memory of a call and you chase gaps in one message instead of a thread.",
  },
  {
    title: "Send each form when it is needed",
    body: "Skip the pack of five on day one. Each stage asks only what you need for the next decision, which keeps every form short enough to finish.",
  },
  {
    title: "Give every answer a job",
    body: "Discovery answers price the proposal, onboarding answers run the kickoff, the brief settles feedback and the handover closes the project. If an answer has no job, cut the question.",
  },
];

export default function ClientOnboardingKitPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Templates", url: `${SITE_URL}/templates` },
              { name: KIT_NAME, url: URL },
            ]),
            {
              "@type": "CollectionPage",
              "@id": `${URL}#page`,
              url: URL,
              name: TITLE,
              description: DESCRIPTION,
              inLanguage: "en",
              dateModified: KIT_UPDATED,
              isAccessibleForFree: true,
              publisher: { "@id": `${SITE_URL}/#organization` },
              mainEntity: {
                "@type": "ItemList",
                itemListOrder: "https://schema.org/ItemListOrderAscending",
                itemListElement: TEMPLATES.map((t, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  name: `${t.name} template`,
                  url: `${SITE_URL}/templates/${t.slug}`,
                })),
              },
            },
            faqPage(KIT_FAQS),
          ],
        }}
      />

      <PublicPage current="templates">
        <section
          className="lf-hero lf-kit-hero"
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
              <Link href="/templates">Templates</Link>
              <span>/</span>
              <span style={{ color: "#ffffff" }}>{KIT_NAME}</span>
            </nav>
            <h1 className="lf-kit-title">The client onboarding kit</h1>
            <p className="lf-kit-lead">
              Free form templates for every stage of a client project, from the first inquiry to a
              signed handover, with when to send each one and what to do with the answers when
              they come back.
            </p>
            <div className="lf-kit-ctas">
              <Link href="/signup?template=client-onboarding" className="lf-pill lf-pill-light lf-pill-lg">
                Use the onboarding template <ArrowRight size={17} strokeWidth={1.8} aria-hidden />
              </Link>
              <PrintButton label="Print the checklist" className="lf-pill lf-story-cta2 lf-pill-lg" />
            </div>
            <ul className="lf-tpl-facts">
              <li>
                <b>{TEMPLATES.length}</b> templates
              </li>
              <li>
                <b>{KIT_STAGES.length}</b> stages
              </li>
              <li>
                <b>Free</b> to use
              </li>
            </ul>
          </div>
        </section>

        <main id="lf-main" className="lf-main lf-tpd">
          <Reveal className="lf-measure">
            <div className="lf-tpd-intro" data-rise>
              <div>
                <p className="lf-tpd-lead">
                  Most project trouble starts before the work does: a scope agreed on a call, a
                  sign-off name nobody wrote down, brand files that arrive in week three. This kit
                  puts each of those questions in writing at the point you need the answer.
                </p>
                <div className="lf-tpd-who">
                  <span className="lf-more-kicker">Who it&rsquo;s for</span>
                  <p>
                    Freelancers, studios and small agencies doing websites, brands and campaigns
                    for clients, and the people who teach them. Use the whole kit or only the
                    stage that causes you the most back-and-forth.
                  </p>
                  <p>
                    Every template is a working form you can change completely: rewrite any
                    question, add your logo and colours, and publish under your own link.
                  </p>
                </div>
              </div>
              <nav className="lf-tpd-glance lf-kit-toc" aria-label="Stages in the kit">
                <span className="lf-more-kicker">The stages</span>
                <ol>
                  {KIT_STAGES.map((s, i) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`}>
                        <span className="lf-kit-num">{i + 1}</span>
                        <span>
                          <b>{s.stage}</b>
                          <em>{s.when}</em>
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </div>

            <section className="lf-tpd-sec" data-rise aria-labelledby="kit-how">
              <span className="lf-more-kicker">How to use it</span>
              <h2 id="kit-how" className="lf-tpd-h2">
                Three rules the kit follows
              </h2>
              <div className="lf-kit-principles">
                {PRINCIPLES.map((p) => (
                  <div key={p.title}>
                    <h3>{p.title}</h3>
                    <p>{p.body}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="lf-tpd-sec" aria-labelledby="kit-stages">
              <span className="lf-more-kicker" data-rise>
                Stage by stage
              </span>
              <h2 id="kit-stages" className="lf-tpd-h2" data-rise>
                When to send each template
              </h2>
              <ol className="lf-kit-stages">
                {KIT_STAGES.map((s, i) => (
                  <li key={s.id} id={s.id} className="lf-kit-stage" data-rise>
                    <div className="lf-kit-stage-head">
                      <span className="lf-kit-num">{i + 1}</span>
                      <div>
                        <h3>{s.stage}</h3>
                        <p className="lf-kit-when">{s.when}</p>
                      </div>
                    </div>
                    <div className="lf-kit-stage-body">
                      <p>{s.body}</p>
                      <ul className="lf-tpd-checks">
                        {s.tips.map((tip) => (
                          <li key={tip}>
                            <Check size={15} strokeWidth={2.4} aria-hidden /> {tip}
                          </li>
                        ))}
                      </ul>
                      <div className="lf-kit-tpls">
                        {s.slugs.map((slug) => {
                          const t = templateBySlug(slug);
                          return t ? <KitTemplate key={slug} t={t} /> : null;
                        })}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="lf-tpd-sec lf-kit-sheet" data-rise aria-labelledby="kit-sheet">
              <div className="lf-tpd-others-head">
                <div>
                  <span className="lf-more-kicker">The kit on one page</span>
                  <h2 id="kit-sheet" className="lf-tpd-h2">
                    A checklist for every project
                  </h2>
                </div>
                <PrintButton label="Print" className="lf-pill lf-pill-dark lf-pill-md" />
              </div>
              <ol className="lf-kit-checklist">
                {KIT_STAGES.map((s) => (
                  <li key={s.id}>
                    <span className="lf-kit-box" aria-hidden />
                    <div>
                      <b>{s.stage}</b>
                      <span>
                        {s.when}. Template:{" "}
                        {s.slugs
                          .map((slug) => templateBySlug(slug)?.name)
                          .filter(Boolean)
                          .join(" or ")}
                        .
                      </span>
                      <span className="lf-kit-done">Done when: {s.done}.</span>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="lf-kit-source">From the free client onboarding kit at livoform.com{KIT_PATH}</p>
            </section>

            <section className="lf-tpd-sec lf-kit-faq" data-rise aria-labelledby="kit-faq">
              <h2 id="kit-faq" className="lf-tpd-h2">
                Questions about the kit
              </h2>
              <div className="lf-cmp-faq">
                {KIT_FAQS.map((f, k) => (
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

            <section className="lf-story-final lf-kit-final" data-rise>
              <h2>Start with the stage that hurts most.</h2>
              <p>Each template becomes your own draft. Change every word, then share one link.</p>
              <div className="lf-story-ctas">
                <Link href="/signup?template=client-onboarding" className="lf-pill lf-pill-dark lf-pill-lg">
                  Use the onboarding template <ArrowRight size={17} strokeWidth={1.8} aria-hidden />
                </Link>
                <Link href="/templates" className="lf-pill lf-pill-light lf-pill-lg">
                  Every template
                </Link>
              </div>
            </section>
          </Reveal>
        </main>
      </PublicPage>
    </>
  );
}

function KitTemplate({ t }: { t: FormTemplate }) {
  const accent = templatePreview(t.slug)?.accent ?? "var(--blue-200)";
  return (
    <div className="lf-kit-tpl">
      <span className="lf-tpd-glance-icon" style={{ ["--accent" as string]: accent }}>
        <Glyph name={t.icon} size={20} />
      </span>
      <div className="lf-kit-tpl-copy">
        <b>{t.name}</b>
        <span className="lf-kit-tpl-meta">
          {t.questions.length} questions · {t.time}
          {t.logic ? " · logic" : ""}
        </span>
        <span className="lf-kit-tpl-blurb">{t.blurb}</span>
      </div>
      <div className="lf-kit-tpl-actions">
        <Link href={`/signup?template=${t.slug}`} className="lf-pill lf-pill-dark lf-pill-md">
          Use this template <ArrowRight size={15} strokeWidth={1.8} aria-hidden />
        </Link>
        <Link href={`/templates/${t.slug}`} className="lf-kit-tpl-more">
          See every question
        </Link>
      </div>
    </div>
  );
}
