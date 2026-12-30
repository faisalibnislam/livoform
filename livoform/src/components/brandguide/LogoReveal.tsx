"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useRef, type Ref } from "react";
import { MARK, WORD } from "@/components/brand/logo-paths";
import { REVEALS, frameAt, type RevealKind } from "./revealTimeline";

export type LogoRevealHandle = {
  /** Carries on from where it stopped, or starts again if it has finished. */
  play: () => void;
  pause: () => void;
  /** Shows one moment of it, in ms. At or past the end that is the finished logo. */
  seek: (ms: number) => void;
};

/* MARK is, in order: the field's outline, the answer in it, the line, the dot. */
const [FIELD, ANSWER, LINE, DOT] = MARK;

/** The middle of the field's 120-unit outline, clockwise from its top left. */
const FIELD_CENTRE =
  "M273.086 275.881H629.678C747.362 275.881 842.764 371.283 842.764 488.967C842.764 606.651 747.362 702.052 629.678 702.052H273.086C155.402 702.052 60 606.651 60 488.967C60 371.283 155.402 275.881 273.086 275.881Z";

/** Where the two bars sit: left edge, middle, length. Both are 120 units thick with round ends. */
const LINE_BOX = { x: 170, mid: 100.38, length: 520 };
const ANSWER_BOX = { x: 210, mid: 491.88, length: 480 };

/**
 * Shows a bar up to `v` of its length through a window with round ends: a dot
 * that grows, then stretches. It is 1.5 units bigger all round than the bar,
 * so the bar's own edges stay as they were drawn.
 */
function openWindow(rect: Element, { x, mid, length }: typeof LINE_BOX, v: number) {
  const width = v * (length + 3);
  const height = Math.min(width, 123);
  for (const [name, n] of Object.entries({ x: x - 1.5, y: mid - height / 2, width, height, rx: height / 2 })) {
    rect.setAttribute(name, String(n));
  }
}

/**
 * The Livoform logo, filling itself in. `signature` is the full logo in two
 * seconds; `short` is the symbol alone in 0.6.
 *
 * It is the finished logo in the HTML and stays that way until `play` or
 * `seek` is called, so it shows without scripts and never starts by itself.
 * Colour comes from `currentColor`, as with Logo.
 */
export function LogoReveal({
  kind,
  ref,
  className,
  onFrame,
  onEnd,
}: {
  kind: RevealKind;
  ref?: Ref<LogoRevealHandle>;
  className?: string;
  /** Called with the time in ms each time a frame is drawn. */
  onFrame?: (ms: number) => void;
  onEnd?: () => void;
}) {
  const id = useId().replace(/:/g, "");
  const svg = useRef<SVGSVGElement | null>(null);
  const raf = useRef(0);
  const at = useRef<number>(REVEALS[kind].duration);
  const calls = useRef({ onFrame, onEnd });
  useEffect(() => {
    calls.current = { onFrame, onEnd };
  });

  const draw = useCallback(
    (ms: number) => {
      const root = svg.current;
      if (!root) return;
      at.current = ms;
      const part = (name: string) => root.querySelector<SVGElement>(`[data-part="${name}"]`)!;
      const letters = root.querySelectorAll<SVGElement>("[data-letter]");
      const f = frameAt(kind, ms);
      if (!f) {
        // Finished: take everything off again, so what is left is the artwork and nothing else.
        for (const el of [part("dot"), part("line"), part("field"), part("answer"), ...letters]) {
          for (const a of ["transform", "opacity", "clip-path", "mask"]) el.removeAttribute(a);
        }
      } else {
        part("dot").setAttribute("transform", `translate(73.54 100.38) scale(${f.dot}) translate(-73.54 -100.38)`);
        part("line").setAttribute("clip-path", `url(#${id}-line)`);
        openWindow(root.querySelector(`#${id}-line rect`)!, LINE_BOX, f.line);
        part("answer").setAttribute("clip-path", `url(#${id}-answer)`);
        openWindow(root.querySelector(`#${id}-answer rect`)!, ANSWER_BOX, f.answer);
        part("field").setAttribute("mask", `url(#${id}-field)`);
        const pen = root.querySelector(`#${id}-field path`)!;
        pen.setAttribute("stroke-dasharray", `${f.field} 2`);
        pen.setAttribute("visibility", f.field > 0 ? "visible" : "hidden");
        letters.forEach((el, i) => {
          const v = f.word[i]!;
          el.setAttribute("opacity", String(v));
          el.setAttribute("transform", `translate(${(v - 1) * 90} 0)`);
        });
      }
      calls.current.onFrame?.(Math.min(ms, REVEALS[kind].duration));
    },
    [id, kind],
  );

  useImperativeHandle(ref, () => {
    const stop = () => cancelAnimationFrame(raf.current);
    return {
      pause: stop,
      seek: (ms) => {
        stop();
        draw(Math.max(0, ms));
      },
      play: () => {
        stop();
        let last: number | null = null;
        let ms = at.current >= REVEALS[kind].duration ? 0 : at.current;
        const tick = (now: number) => {
          // A background tab stops the clock: carry on from there instead of skipping ahead.
          ms += last === null ? 0 : Math.min(64, now - last);
          last = now;
          draw(ms);
          if (ms >= REVEALS[kind].duration) calls.current.onEnd?.();
          else raf.current = requestAnimationFrame(tick);
        };
        raf.current = requestAnimationFrame(tick);
      },
    };
  }, [draw, kind]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const full = kind === "signature";
  return (
    <svg ref={svg} viewBox={full ? "0 0 4600 763" : "0 0 903 763"} fill="none" role="img" aria-label="Livoform" className={className}>
      <defs>
        <clipPath id={`${id}-line`}>
          <rect />
        </clipPath>
        <clipPath id={`${id}-answer`}>
          <rect />
        </clipPath>
        <mask id={`${id}-field`} maskUnits="userSpaceOnUse" x="-20" y="190" width="950" height="600">
          <path d={FIELD_CENTRE} pathLength={1} stroke="#fff" strokeWidth="132" strokeLinecap="round" />
        </mask>
      </defs>
      <path data-part="field" d={FIELD} fill="currentColor" />
      <path data-part="answer" d={ANSWER} fill="currentColor" />
      <path data-part="line" d={LINE} fill="currentColor" />
      <path data-part="dot" d={DOT} fill="currentColor" />
      {full && WORD.map((d, i) => <path key={i} data-letter={i} d={d} fill="currentColor" />)}
    </svg>
  );
}
