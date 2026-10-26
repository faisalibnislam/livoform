import { SceneCard } from "@/components/site/SceneCard";
import { Reveal } from "@/components/site/Reveal";
import { FEATURE_PAGES } from "@/content/features";
import { TeamCarousel } from "./TeamCarousel";

/**
 * Everything on /features, on the home page too: each feature as a card
 * with its scene playing, then the teams it is made for. The AI builder,
 * logic and AI replies have sections of their own above, so they are left
 * out here.
 */
const pick = (slug: string) => FEATURE_PAGES.find((f) => f.slug === slug);
const ORDER = [
  pick("builder"),
  pick("branding"),
  pick("quizzes"),
  pick("versions"),
  pick("insights"),
  pick("payments"),
  pick("integrations"),
  pick("custom-domains"),
  pick("ai-assistants"),
].filter((f) => f !== undefined);

/** Which cards span two columns: two wide, two narrow, in a zigzag. The ninth has the last row to itself. */
const WIDE = new Set([0, 3, 4, 7]);
const FULL = 8;

export function LandingFeatures() {
  return (
    <section id="every-feature" className="fk-lf" aria-labelledby="lf-title">
      <Reveal className="fk-lf-inner">
        <div className="fk-lf-head" data-rise>
          <span className="fk-more-kicker">Every feature</span>
          <h2 id="lf-title" className="fk-lp-h2">
            Everything a form can do here.
          </h2>
          <p className="fk-lp-lede">
            Build a form by describing it, send each person down the right path, and act on
            every answer. Every feature below is live: click around and see how it works.
          </p>
        </div>

        <div data-rise>
          <div className="fk-bento">
            {ORDER.map((s, i) => (
              <SceneCard key={s.slug} story={s} base="features" wide={WIDE.has(i)} full={i === FULL} />
            ))}
          </div>
        </div>

        <TeamCarousel />
      </Reveal>
    </section>
  );
}
