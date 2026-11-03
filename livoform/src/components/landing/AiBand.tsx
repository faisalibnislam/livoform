"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { StarField } from "./StarField";
import { LivoformAiMark } from "@/components/brand/LivoformAiMark";
import dynamic from "next/dynamic";
import { NearView } from "@/components/site/NearView";
import { withPlans } from "@/lib/planCopy";

// Each row's scene is fetched when the row comes near (NearView), not with the page.
const AiBuildScene = dynamic(() => import("@/components/site/scenes/AiBuildScene").then((m) => m.AiBuildScene), {
  ssr: false,
});
const ThinkScene = dynamic(() => import("./ThinkScene").then((m) => m.ThinkScene), { ssr: false });
const ActScene = dynamic(() => import("./ActScene").then((m) => m.ActScene), { ssr: false });

/**
 * AI, the third thing on the page and the reason to pick Livoform: it builds
 * the form, decides where each person goes, and acts on every answer. Each
 * row is a scene people can play with. Rows rise in as they are reached.
 */

/** The three, with plan tokens (src/lib/planCopy.ts) worked out in AiBand. */
const RAW_ROWS = [
  {
    id: "ai-build",
    n: "01",
    kicker: "Build with AI",
    title: "Describe it. Livoform builds it.",
    body: "Say what you need in a sentence. Livoform AI drafts the questions, pages and logic, then changes anything you ask.",
    points: [
      "{ai:free.builds} AI-built forms a month on Free, {ai:pro.builds} on {plan:pro}",
      "On {plan:ai.brief}, build from a brief, a document or an old form",
      "It drafts, you decide: nothing goes live until you publish",
    ],
    href: "/features/ai-form-builder",
    link: "How AI builds forms",
  },
  {
    id: "ai-think",
    n: "02",
    kicker: "Forms that think",
    title: "Every person gets the form that fits them.",
    body: "On {plan:logic.ai}, the AI reads each answer, picks where the person goes next, and keeps facts like a budget for later.",
    points: [
      "Skip, show and hide on every plan",
      "AI decides: “is this a good fit?” picks the path",
      "Calculations, several endings and quizzes on {plan:logic.calc}",
    ],
    href: "/features/logic",
    link: "How logic works",
  },
  {
    id: "ai-act",
    n: "03",
    kicker: "Act on every answer",
    title: "Every response, answered. Every answer, understood.",
    body: "Each person gets a reply written from your own facts. You get how they feel, what they want and a lead score.",
    points: [
      "A personal reply to every response, on {plan:ai.reply}",
      "Sentiment, intent, topics and a lead score on each one",
      "Then on to Slack, Sheets, HubSpot, Notion or your webhook",
    ],
    href: "/features/ai-replies",
    link: "How AI replies work",
  },
] as const;

/** Wide enough, and tall enough, to pin the three and slide between them. */
const PIN_QUERY = "(min-width: 961px) and (min-height: 640px)";

/** `core` is whether Core is on sale, for the plan names in the points. */
export function AiBand({ core }: { core: boolean }) {
  const ROWS = withPlans(RAW_ROWS, core);
  const root = useRef<HTMLElement | null>(null);
  const rail = useRef<HTMLDivElement | null>(null);
  const [slide, setSlide] = useState(0);
  const [pinned, setPinned] = useState(false);

  // Which of the three is showing: the rail's scroll is cut into three equal
  // stretches, and each holds its feature until the next begins.
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const wide = window.matchMedia(PIN_QUERY);
    let raf = 0;
    const read = () => {
      raf = 0;
      const on = wide.matches;
      setPinned(on);
      if (!on) return;
      const r = el.getBoundingClientRect();
      const travel = Math.max(1, r.height - window.innerHeight);
      const p = Math.min(0.9999, Math.max(0, -r.top / travel));
      setSlide(Math.floor(p * RAW_ROWS.length));
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    kick();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    wide.addEventListener("change", kick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      wide.removeEventListener("change", kick);
    };
  }, []);

  /** Scroll the page to where feature `i` is showing. */
  const go = (i: number) => {
    const el = rail.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const travel = Math.max(1, el.offsetHeight - window.innerHeight);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: top + ((i + 0.2) / RAW_ROWS.length) * travel, behavior: reduced ? "auto" : "smooth" });
  };

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const rows = el.querySelectorAll<HTMLElement>("[data-rise]");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      rows.forEach((r) => r.setAttribute("data-in", ""));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-in", "");
          io.unobserve(e.target);
        }
      },
      { threshold: 0.18 },
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, []);

  return (
    <section ref={root} id="ai" className="lf-aib" aria-labelledby="ai-title">
      <StarField />
      <div className="lf-aib-glow" aria-hidden />
      <div className="lf-aib-glow lf-aib-glow-2" aria-hidden />
      <div className="lf-aib-glow lf-aib-glow-3" aria-hidden />
      <header className="lf-aib-head" data-rise>
        <span className="lf-aib-badge">
          <LivoformAiMark size={20} /> Livoform AI
        </span>
        <h2 id="ai-title">
          AI that builds the form, <span>runs it, and answers for you.</span>
        </h2>
        <p>
          Writing the form, sorting the people who fill it in, and getting back to each of them. Livoform takes the
          first pass at all three, and you stay in charge of every word.
        </p>
        <nav className="lf-aib-jump" aria-label="AI features">
          {ROWS.map((r, i) => (
            <a
              key={r.id}
              href={`#${r.id}`}
              onClick={(e) => {
                if (!pinned) return;
                e.preventDefault();
                go(i);
              }}
            >
              <b>{r.n}</b> {r.kicker}
            </a>
          ))}
        </nav>
      </header>

      {/* On a desktop the three stay pinned and slide sideways, one per stretch of scroll. */}
      <div ref={rail} className="lf-aib-rail">
        <div className="lf-aib-pin">
          <div className="lf-aib-stage" data-rise>
            <div className="lf-aib-track" style={{ ["--slide" as string]: slide }}>
              {ROWS.map((r, i) => (
                <div key={r.id} className="lf-aib-slide" aria-hidden={pinned && i !== slide ? true : undefined}>
                  <div id={r.id} className="lf-aib-row" data-flip={i % 2 === 1 || undefined}>
                    <div className="lf-aib-copy">
                      <span className="lf-aib-powered">
                        <LivoformAiMark size={18} />
                        <span>Powered by</span> <b>Livoform AI</b>
                      </span>
                      <span className="lf-aib-kicker">{r.kicker}</span>
                      <h3>{r.title}</h3>
                      <p>{r.body}</p>
                      <ul>
                        {r.points.map((p) => (
                          <li key={p}>
                            <Check size={16} strokeWidth={2.4} aria-hidden /> {p}
                          </li>
                        ))}
                      </ul>
                      <Link href={r.href} className="lf-aib-link" tabIndex={pinned && i !== slide ? -1 : undefined}>
                        {r.link} <ArrowRight size={15} strokeWidth={2} aria-hidden />
                      </Link>
                    </div>
                    <div className="lf-aib-scene">
                      <NearView>
                        {r.id === "ai-build" && <AiBuildScene />}
                        {r.id === "ai-think" && <ThinkScene />}
                        {r.id === "ai-act" && <ActScene />}
                      </NearView>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="lf-aib-steps" aria-label="AI features">
              {ROWS.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  aria-current={i === slide || undefined}
                  onClick={() => go(i)}
                >
                  <i aria-hidden />
                  <b>{r.n}</b> {r.kicker}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
