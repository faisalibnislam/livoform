import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { PublicPage } from "@/components/site/PublicPage";
import { Reveal } from "@/components/site/Reveal";
import { AiFormGenerator } from "@/components/site/AiFormGenerator";
import { JsonLd, breadcrumb, faqPage } from "@/components/site/JsonLd";
import { ROUNDUPS, rivalBySlug } from "@/content/compare";
import { templateBySlug, templateTitle } from "@/content/templates";
import { FEATURES, PLANS } from "@convex/model/plans";
import { SITE_URL } from "@/lib/site";

const URL = `${SITE_URL}/ai-form-generator`;
const TITLE = "Free AI form generator: describe it, see it";
const DESCRIPTION =
  "Describe a form in a sentence and Livoform AI drafts the questions in seconds. Free, no account needed to try. Then build it, add logic and publish.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { type: "website", siteName: "Livoform", url: URL, title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const STEPS = [
  { title: "Describe the form", body: "Say who fills it in and what you need to know, in a sentence and in any language." },
  { title: "See the draft", body: "Livoform AI writes up to ten questions with the right field types and choices." },
  { title: "Build it for real", body: "Sign up free and your description comes with you: Livoform AI builds the form again in your own account, using one of your free monthly builds, ready to change, brand and publish." },
];

/** Popular starting points, for people who would rather begin from a written form. */
const STARTERS = [
  "job-application",
  "event-registration",
  "quote-request",
  "customer-satisfaction-survey",
  "order-form",
  "contact-form",
  "rsvp",
  "booking-request",
];

const FAQS = [
  {
    q: "Is the AI form generator free?",
    a: `Yes. You can draft a few forms a day here without an account. Livoform's free plan then includes ${PLANS.free.ai.builds} AI-built forms and ${PLANS.free.ai.edits} AI edits a month, with unlimited forms and responses.`,
  },
  {
    q: "Do I need an account to try it?",
    a: "No. Describe a form and see the draft straight away. You need a free account to build it, edit it and publish it.",
  },
  {
    q: "What can I change after it's generated?",
    a: "Everything. In the builder you can reword, add or remove questions, change field types, add logic that skips, shows or hides questions, and set your colours, type and logo. You can also ask Livoform AI to make changes in plain words.",
  },
  {
    q: "Does it work in other languages?",
    a: "Yes. Describe the form in your language and the draft is written in it.",
  },
  {
    q: "Can it build from a document or an existing form?",
    // Building from a brief is AI, so it is on Pro whether or not Core is on sale.
    a: `On ${PLANS[FEATURES["ai.brief"].plan].name}, Livoform AI can build from a brief, a document or an old form. You can also paste a Google Forms, Typeform, Jotform or Tally link and Livoform imports it as a draft.`,
  },
];

/**
 * The free AI form generator: a tool page people can use before they have an
 * account, aimed at "AI form generator". The deeper feature page is
 * /features/ai-form-builder.
 */
export default function AiFormGeneratorPage() {
  const starters = STARTERS.flatMap((slug) => {
    const t = templateBySlug(slug);
    return t ? [t] : [];
  });

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "AI form generator", url: URL },
            ]),
            {
              "@type": "WebApplication",
              name: "Livoform AI form generator",
              url: URL,
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              description: DESCRIPTION,
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              publisher: { "@type": "Organization", name: "Livoform", url: SITE_URL },
            },
            faqPage(FAQS),
          ],
        }}
      />

      <PublicPage>
        <section
          className="lf-hero"
          style={{ padding: "calc(104px + clamp(20px,4vw,44px)) clamp(20px,5vw,56px) clamp(40px,5vw,60px)" }}
        >
          <NightSky />
          <div className="lf-hero-inner lf-measure">
            <nav aria-label="Breadcrumb" className="lf-crumbs">
              <Link href="/">Livoform</Link>
              <span>/</span>
              <span style={{ color: "#ffffff" }}>AI form generator</span>
            </nav>
            <h1 className="lf-cmp-h1">
              Free AI form generator
              <span className="lf-cmp-h1-sub">Describe a form. See it drafted in seconds.</span>
            </h1>
            <p className="lf-cmp-hero-p">
              Tell Livoform AI what the form is for. It writes the questions, picks the field types and fills in the
              choices. No account needed to try.
            </p>
          </div>
        </section>

        <main
          id="lf-main"
          className="lf-main"
          style={{ padding: "clamp(28px,4vw,48px) clamp(20px,5vw,56px) clamp(44px,6vw,72px)" }}
        >
          <Reveal className="lf-measure">
            <AiFormGenerator />

            <section className="lf-cmp-sec" data-rise aria-labelledby="gen-how">
              <h2 id="gen-how" className="lf-cmp-h2">
                How the AI form generator works
              </h2>
              <ol className="lf-gen-steps">
                {STEPS.map((s, i) => (
                  <li key={s.title}>
                    <span className="lf-gen-step-n" aria-hidden>
                      {i + 1}
                    </span>
                    <h3>{s.title}</h3>
                    <p>{s.body}</p>
                  </li>
                ))}
              </ol>
              <p className="lf-cmp-all">
                <Link href="/features/ai-form-builder">
                  More on building forms with AI <ArrowRight size={15} strokeWidth={2} aria-hidden />
                </Link>
              </p>
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="gen-start">
              <h2 id="gen-start" className="lf-cmp-h2">
                Or start from a written form
              </h2>
              <p className="lf-cmp-lede">
                Every template is free and fully editable. Livoform AI can change any of them in plain words.
              </p>
              <ul className="lf-gen-starters">
                {starters.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/templates/${t.slug}`}>
                      {templateTitle(t)} <ArrowRight size={14} strokeWidth={2} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="lf-cmp-all">
                <Link href="/templates">
                  All templates <ArrowRight size={15} strokeWidth={2} aria-hidden />
                </Link>
              </p>
            </section>

            <section className="lf-cmp-sec" data-rise aria-labelledby="gen-faq">
              <h2 id="gen-faq" className="lf-cmp-h2">
                Questions people ask
              </h2>
              <div className="lf-cmp-faq">
                {FAQS.map((f, k) => (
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

            <section className="lf-cmp-sec" data-rise aria-labelledby="gen-more">
              <h2 id="gen-more" className="lf-cmp-h2">
                Choosing a form builder?
              </h2>
              <ul className="lf-alt-links">
                {ROUNDUPS.map((x) => (
                  <li key={x.slug}>
                    <Link href={`/alternatives/${x.slug}`}>
                      The best {rivalBySlug(x.slug)?.name} alternatives <ArrowRight size={14} strokeWidth={2} aria-hidden />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/compare">
                    Livoform compared with other form builders <ArrowRight size={14} strokeWidth={2} aria-hidden />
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
