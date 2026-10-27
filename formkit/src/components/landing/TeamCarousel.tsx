"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Glyph } from "@/components/brand/Glyph";
import { USE_CASES } from "@/content/features";

/**
 * "Made for your team" on the home and features pages: every use case in a light-blue
 * panel, as a row that scrolls sideways (swipe on phones, the arrows move it
 * a card at a time), with a link to all of them.
 */
export function TeamCarousel() {
  const row = useRef<HTMLDivElement>(null);

  const move = (dir: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(".fk-team");
    const step = card ? card.offsetWidth + 12 : el.clientWidth * 0.8;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * step, behavior: calm ? "auto" : "smooth" });
  };

  return (
    <section className="fk-story-block fk-teams-panel" data-rise aria-labelledby="lf-teams">
      <div className="fk-teams-head">
        <h2 id="lf-teams" className="fk-story-h2">
          Made for your team
        </h2>
        <div className="fk-teams-nav">
          <button type="button" className="fk-teams-arrow" aria-label="Scroll back" onClick={() => move(-1)}>
            <ArrowLeft size={18} strokeWidth={1.8} aria-hidden />
          </button>
          <button type="button" className="fk-teams-arrow" aria-label="Scroll on" onClick={() => move(1)}>
            <ArrowRight size={18} strokeWidth={1.8} aria-hidden />
          </button>
          <Link href="/use-cases" className="fk-pill fk-pill-dark fk-teams-all">
            See all use cases
          </Link>
        </div>
      </div>
      <div ref={row} className="fk-teams fk-teams-row" role="list">
        {USE_CASES.map((u) => (
          <Link key={u.slug} href={`/use-cases/${u.slug}`} className="fk-team" role="listitem">
            <span className="fk-tpl-tile">
              <Glyph name={u.icon} size={20} />
            </span>
            <b>{u.name}</b>
            <span>{u.kicker}</span>
            <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
          </Link>
        ))}
      </div>
    </section>
  );
}
