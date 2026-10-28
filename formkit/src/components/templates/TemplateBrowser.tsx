"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { Glyph } from "@/components/brand/Glyph";
import { LivoformAiMark } from "@/components/brand/LivoformAiMark";

/**
 * /templates: every template by category, with a sticky bar to search them
 * and jump between categories, each card showing a
 * miniature of the form itself (its welcome line and first questions, drawn
 * by answer type) rather than an icon alone.
 */

export type BrowserTemplate = {
  slug: string;
  name: string;
  blurb: string;
  category: string;
  icon: string;
  count: number;
  time: string;
  logic: boolean;
  /** What the form it builds sets up besides its questions: "Logic", "Payment"… */
  sets: string[];
  accent: string;
  welcome: string;
  first: { title: string; type: string; options?: string[] }[];
  /** Question titles, for search. */
  words: string;
};

export function TemplateBrowser({ templates, categories }: { templates: BrowserTemplate[]; categories: string[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const shown = useMemo(
    () => templates.filter((t) => !q || `${t.name} ${t.blurb} ${t.category} ${t.words}`.toLowerCase().includes(q)),
    [templates, q],
  );
  // Every category is a section; search narrows what is in them.
  const sections = useMemo(
    () => categories.map((c) => ({ c, id: sectionId(c), list: shown.filter((t) => t.category === c) })).filter((x) => x.list.length),
    [categories, shown],
  );

  // The category row is a sticky nav: picking one jumps to its section, and
  // the section being read is highlighted, scrolled into view in the row.
  // The row's edges fade where there is more to see.
  const catsRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ before: false, after: false });
  const [here, setHere] = useState<string | null>(null);
  const measure = useCallback(() => {
    const el = catsRef.current;
    if (!el) return;
    const before = el.scrollLeft > 2;
    const after = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((e) => (e.before === before && e.after === after ? e : { before, after }));
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);
  useEffect(() => {
    let frame = 0;
    const spy = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const line = stuckBottom(barRef.current) + 24;
        let at: string | null = null;
        for (const x of sections) {
          const el = document.getElementById(x.id);
          if (el && el.getBoundingClientRect().top <= line) at = x.id;
        }
        setHere(at ?? sections[0]?.id ?? null);
      });
    };
    spy();
    window.addEventListener("scroll", spy, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", spy);
    };
  }, [sections]);
  // Keep the highlighted category visible in the row.
  useEffect(() => {
    const row = catsRef.current;
    const btn = row?.querySelector<HTMLElement>(`[data-for="${here}"]`);
    if (!row || !btn) return;
    const left = btn.offsetLeft - row.clientWidth / 2 + btn.offsetWidth / 2;
    row.scrollTo({ left, behavior: reduced() ? "auto" : "smooth" });
  }, [here]);

  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const offset = stuckBottom(barRef.current) + 12;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: reduced() ? "auto" : "smooth" });
  };

  return (
    <div className="lf-tb">
      <div className="lf-tb-bar" ref={barRef}>
        <label className="lf-tb-search">
          <Search size={18} strokeWidth={1.8} aria-hidden />
          <input
            type="search"
            placeholder="Search templates and their questions"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search templates"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
              <X size={15} strokeWidth={2} />
            </button>
          )}
        </label>
        <nav
          ref={catsRef}
          className="lf-tb-cats"
          aria-label="Template categories"
          data-more-before={edges.before || undefined}
          data-more-after={edges.after || undefined}
          onScroll={measure}
        >
          {sections.map((x) => (
            <a
              key={x.c}
              href={`#${x.id}`}
              data-for={x.id}
              aria-current={here === x.id ? "true" : undefined}
              onClick={(e) => {
                e.preventDefault();
                jump(x.id);
              }}
            >
              {x.c} <span>{x.list.length}</span>
            </a>
          ))}
        </nav>
      </div>

      {q && (
        <p className="lf-tb-count" aria-live="polite">
          {shown.length} {shown.length === 1 ? "template" : "templates"}
        </p>
      )}
      {shown.length === 0 ? (
        <div className="lf-tb-empty">
          <p>No template matches “{query.trim()}”.</p>
          <AiCard query={query.trim()} />
        </div>
      ) : (
        sections.map((x, i) => (
          <section key={x.c} id={x.id} className="lf-tpl-group">
            <h2 className="lf-tpl-group-head">
              {x.c} <span>{x.list.length}</span>
            </h2>
            <div className="lf-tb-grid">
              {i === 0 && !q && <AiCard />}
              {x.list.map((t) => (
                <TemplateCard key={t.slug} t={t} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

/** Where the sticky bar's bottom edge sits once it has stuck, wherever it is now. */
function stuckBottom(bar: HTMLElement | null) {
  if (!bar) return 0;
  return parseFloat(getComputedStyle(bar).top) + bar.offsetHeight;
}

const sectionId = (c: string) => c.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function AiCard({ query }: { query?: string }) {
  return (
    <Link href="/signup" className="lf-tb-ai">
      <span className="lf-tb-ai-icon">
        <LivoformAiMark size={42} />
      </span>
      <b>{query ? "Describe it instead" : "Not here? Describe it."}</b>
      <span className="lf-tb-ai-prompt">
        “{query ? `A ${query} form` : "A booking form for my photography studio, with a deposit"}”
      </span>
      <span className="lf-tb-ai-copy">Livoform AI writes the whole form from one sentence. 3 AI builds a month on Free.</span>
      <span className="lf-tb-go">
        Build it with AI <ArrowRight size={15} strokeWidth={2} aria-hidden />
      </span>
    </Link>
  );
}

export function TemplateCard({ t }: { t: BrowserTemplate }) {
  return (
    <Link href={`/templates/${t.slug}`} className="lf-tb-card">
      <span className="lf-tb-mini" style={{ ["--accent" as string]: t.accent }} aria-hidden>
        <span className="lf-tb-sheet">
          <span className="lf-tb-sheet-top">
            <Glyph name={t.icon} size={13} />
            {t.welcome}
          </span>
          {t.first.map((q) => (
            <span key={q.title} className="lf-tb-mq">
              <span className="lf-tb-mq-title">{q.title}</span>
              <Mini q={q} />
            </span>
          ))}
        </span>
      </span>
      <span className="lf-tb-copy">
        <span className="lf-tb-cat">{t.category}</span>
        <b>{t.name}</b>
        <span className="lf-tb-blurb">{t.blurb}</span>
        <span className="lf-tb-meta">
          {t.count} questions · {t.time}
          {t.sets.slice(0, 2).map((s) => ` · ${s}`).join("")}
        </span>
      </span>
    </Link>
  );
}

/** A question's answer area, drawn small by type. */
function Mini({ q }: { q: BrowserTemplate["first"][number] }) {
  if ((q.type === "single-choice" || q.type === "multi-choice") && q.options?.length) {
    return (
      <span className="lf-tb-mopts">
        {q.options.slice(0, 3).map((o, i) => (
          <span key={o} data-on={i === 0 || undefined} data-multi={q.type === "multi-choice" || undefined}>
            <i />
            {o}
          </span>
        ))}
      </span>
    );
  }
  if (q.type === "yes-no") {
    return (
      <span className="lf-tb-mpair">
        <span data-on>Yes</span>
        <span>No</span>
      </span>
    );
  }
  if (q.type === "scale" || q.type === "rating") {
    return (
      <span className="lf-tb-mscale">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} data-on={n === 4 || undefined}>
            {n}
          </span>
        ))}
      </span>
    );
  }
  return <span className="lf-tb-mline" data-tall={q.type === "long-text" || undefined} />;
}
