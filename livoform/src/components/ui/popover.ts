"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

/**
 * What the pickers and dropdown menus share: where a popover sits against
 * the field that opened it, how it closes, and how it takes on a published
 * form's look.
 */

/**
 * A published form's look, for a popover painted outside the form (they all
 * render into <body>, so nothing is inherited). In the app no skin is passed
 * and the design system's tokens apply.
 */
export type Skin = {
  /** The popover's own background, and its text. */
  bg: string;
  ink: string;
  /** The form's accent, and the text that sits on it. */
  accent: string;
  accentInk: string;
  /** The form's corner rounding for controls, in pixels. */
  radius: number;
};

/** A skin as the CSS variables the popovers read (src/styles/ui.css, `.ui-pop`). */
export function skinStyle(skin: Skin | undefined, font?: string): CSSProperties | undefined {
  if (!skin) return undefined;
  return {
    "--pk-bg": skin.bg,
    "--pk-ink": skin.ink,
    "--pk-accent": skin.accent,
    "--pk-accent-ink": skin.accentInk,
    "--pk-radius": `${skin.radius}px`,
    fontFamily: font,
  } as CSSProperties;
}

/** A field's own font, so a popover painted in <body> matches the form it came from. */
export function fontOf(el: Element | null) {
  return el ? getComputedStyle(el).fontFamily : undefined;
}

const GAP = 6;
const EDGE = 8;

/**
 * Places a fixed popover against its anchor: below it, or above when it
 * would leave the viewport and there is more room there; along its start
 * edge, pulled back in when it would run off the side. Measures the popover
 * itself, and again on scroll, resize and whenever its size changes - a
 * popover inside a scrolling preview or an embed follows its field.
 *
 * Until it is measured the popover is kept out of sight, never flashed at
 * the wrong place.
 */
export function useAnchoredPosition(
  open: boolean,
  anchor: RefObject<HTMLElement | null>,
  pop: RefObject<HTMLElement | null>,
  opts: { matchWidth?: boolean; align?: "start" | "end" } = {},
): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({ position: "fixed", top: 0, left: 0, visibility: "hidden" });
  const { matchWidth, align = "start" } = opts;

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const a = anchor.current;
      const p = pop.current;
      if (!a || !p) return;
      const r = a.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = Math.min(Math.max(p.offsetWidth, matchWidth ? r.width : 0), vw - EDGE * 2);
      const h = p.offsetHeight;
      const below = vh - r.bottom - GAP - EDGE;
      const above = r.top - GAP - EDGE;
      const up = h > below && above > below;
      const rtl = getComputedStyle(a).direction === "rtl";
      const fromEnd = (align === "end") !== rtl;
      let left = fromEnd ? r.right - w : r.left;
      left = Math.max(EDGE, Math.min(left, vw - w - EDGE));
      const next: CSSProperties = {
        position: "fixed",
        left,
        minWidth: matchWidth ? r.width : undefined,
        maxWidth: `calc(100vw - ${EDGE * 2}px)`,
        // The room it has; a list scrolls within the smaller of this and its own cap.
        ["--pop-room" as string]: `${Math.max(160, up ? above : below)}px`,
        ...(up ? { bottom: vh - r.top + GAP } : { top: r.bottom + GAP }),
      };
      setStyle((prev) => (same(prev, next) ? prev : next));
    };
    place();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(place) : null;
    if (pop.current) ro?.observe(pop.current);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      ro?.disconnect();
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, anchor, pop, matchWidth, align]);

  return style;
}

function same(a: CSSProperties, b: CSSProperties) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof CSSProperties>;
  for (const k of keys) if (a[k] !== b[k]) return false;
  return true;
}

/**
 * Closes a popover on a press anywhere outside it and its field. A dropdown
 * menu opened from inside the popover (the calendar's month and year) is
 * part of it, though it is painted elsewhere.
 */
export function useOutsidePress(open: boolean, inside: RefObject<HTMLElement | null>[], close: () => void) {
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t || inside.some((r) => r.current?.contains(t))) return;
      if (t.closest?.(".ui-select-menu")) return;
      closeRef.current();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
    // The refs are stable; only opening and closing matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}
