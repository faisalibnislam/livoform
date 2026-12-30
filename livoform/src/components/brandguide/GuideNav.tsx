"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronDown, Pause, Play } from "lucide-react";
import { setStill, useStill } from "./loops";

export type GuideSection = { id: string; label: string };

/** Holds every loop on the page still, or sets them going again. */
function StillButton() {
  const still = useStill();
  const Icon = still ? Play : Pause;
  return (
    <button type="button" className="lf-bk-still" onClick={() => setStill(!still)}>
      <Icon size={15} strokeWidth={1.8} aria-hidden />
      <span>{still ? "Play motion" : "Pause motion"}</span>
    </button>
  );
}

/**
 * The guide's section list: a sticky rail on a wide screen, a "Jump to
 * section" menu on a narrow one. The links are ordinary anchors, so copying,
 * refreshing, Back and Forward are the browser's own. Scrolling only moves the
 * highlight and never touches the address.
 */
export function GuideNav({ sections }: { sections: readonly GuideSection[] }) {
  const [current, setCurrent] = useState(sections[0]!.id);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement | null>(null);
  const toggle = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const heads = sections.map((s) => document.getElementById(s.id)).filter((h) => h !== null);
      // The last heading to have passed under the bars. 200 clears where a jump leaves its heading.
      const passed = heads.filter((h) => h.getBoundingClientRect().top < 200);
      setCurrent((passed.at(-1) ?? heads[0])?.id ?? sections[0]!.id);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const links = (onPick?: (id: string) => void) => (
    <ul>
      {sections.map((s) => (
        <li key={s.id}>
          <a
            href={`#${s.id}`}
            aria-current={s.id === current ? "location" : undefined}
            onClick={onPick && (() => onPick(s.id))}
          >
            <span className="lf-bk-nav-dot" aria-hidden />
            {s.label}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <nav className="lf-bk-rail" aria-label="On this page">
        {links()}
        <a href="#top" className="lf-bk-top">
          <ArrowUp size={15} strokeWidth={1.8} aria-hidden /> Back to top
        </a>
        <StillButton />
      </nav>

      <div
        ref={menu}
        className="lf-bk-jump"
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
      >
        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="lf-bk-jump-list"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="lf-bk-jump-hint">Jump to section</span>
          <span className="lf-bk-jump-now">{sections.find((s) => s.id === current)?.label}</span>
          <ChevronDown size={18} strokeWidth={1.8} aria-hidden />
        </button>
        <StillButton />
        <nav id="lf-bk-jump-list" aria-label="Sections of this page" hidden={!open}>
          {links((id) => {
            setOpen(false);
            // The link still does the jump; the heading takes the focus with it.
            document.getElementById(id)?.focus({ preventScroll: true });
          })}
        </nav>
      </div>
    </>
  );
}
