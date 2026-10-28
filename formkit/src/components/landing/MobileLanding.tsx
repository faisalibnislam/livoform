import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { Glyph } from "@/components/brand/Glyph";
import { FIELD_ICONS } from "@/content/landing";

/**
 * The phone telling of the hero (without the pointer-driven floaters).
 * Everything else on the landing page is shared by every screen size.
 *
 * LandingPage renders this and the desktop scenes side by side and CSS shows
 * one of them, so the first paint is right on either and nothing has to wait
 * for JavaScript to pick a layout.
 */
export function MobileLanding() {
  return (
    <div className="lf-mob">
      <MobileHero />
    </div>
  );
}

/* ---------- hero ---------- */

const PEEK_TYPES = ["Short text", "Email", "Multiple choice", "Dropdown", "Rating", "Long text"];

function MobileHero() {
  return (
    <section className="lf-m-sec lf-m-hero" data-nav-hide>
      <NightSky />
      <div className="lf-m-hero-body">
        {/* The desktop hero carries the page's one <h1>; only one of the two shows. */}
        <p className="lf-m-hero-eyebrow" role="heading" aria-level={1}>
          <span>AI form builder</span>
          Build with AI, add logic, act on every answer. Free to start.
        </p>
        <p className="lf-m-hero-head" role="heading" aria-level={2}>
          What will your next{" "}
          <span className="lf-m-hero-pill">
            <span>
              <Check strokeWidth={2.6} aria-hidden />
            </span>
            form
          </span>{" "}
          do?
        </p>
        <p className="lf-m-hero-sub">
          Describe it and Livoform builds it. Branch the journey. Answer every response.
        </p>
        <div className="lf-m-hero-cta">
          <Link href="/signup" className="lf-pill lf-pill-light">
            Build a form
            <ArrowRight size={18} strokeWidth={1.8} aria-hidden />
          </Link>
          <a href="#ai" className="lf-ghost-pill">
            Explore Livoform
          </a>
        </div>
      </div>

      {/* The builder rising out of the sky, as the desktop hero hands off to it. */}
      <div className="lf-m-hero-peek" aria-hidden>
        <div className="lf-m-peek-bar">
          <span className="lf-m-peek-dots">
            <span />
            <span />
            <span />
          </span>
          <span>Add a question</span>
          <span className="lf-m-peek-saved">16 types</span>
        </div>
        <div className="lf-m-peek-grid">
          {PEEK_TYPES.map((t) => (
            <span key={t}>
              <Glyph name={FIELD_ICONS[t] ?? "type"} size={15} />
              {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
