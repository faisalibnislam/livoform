"use client";

import { useRef, type CSSProperties, type PointerEvent } from "react";
import { Calendar, Check, Star } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { useCycle, useReducedMotion } from "./loops";

const RADII = [
  [8, "Smallest"],
  [12, "Fields"],
  [20, "Inside a card"],
  [28, "Cards"],
  [36, "Panels"],
  [90, "Controls"],
] as const;

/** One shape passing through every corner size. */
export function Corners() {
  const root = useRef<HTMLDivElement | null>(null);
  const { index, pick, hold } = useCycle(root, RADII.length, 1500);
  const [r, use] = RADII[index]!;
  return (
    <div ref={root} className="lf-bk-corners" {...hold}>
      <div className="lf-bk-corner" style={{ borderRadius: r }}>
        <b>{r === 90 ? "Pill" : r}</b>
        <span>{use}</span>
      </div>
      <div className="lf-bk-chips" role="group" aria-label="Corner size">
        {RADII.map(([n], i) => (
          <button key={n} type="button" aria-pressed={i === index} onClick={() => pick(i)}>
            {n === 90 ? "Pill" : `${n} px`}
          </button>
        ))}
      </div>
    </div>
  );
}

/** How far each piece follows the pointer, in px, and where it floats. */
const PIECES = [
  { id: "field", x: 7, y: 16, depth: 26 },
  { id: "switch", x: 80, y: 14, depth: -20 },
  { id: "stars", x: 72, y: 78, depth: 32 },
  { id: "choice", x: 9, y: 74, depth: -28 },
  { id: "date", x: 43, y: 6, depth: 16 },
] as const;

/** Livoform decorates with parts of a form. They float, and lean away from the pointer. */
export function FormPieces() {
  const root = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType === "touch") return;
    const box = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - box.left) / box.width - 0.5;
    const dy = (e.clientY - box.top) / box.height - 0.5;
    root.current?.querySelectorAll<HTMLElement>("[data-depth]").forEach((el) => {
      const d = Number(el.dataset.depth);
      el.style.transform = `translate(${dx * d}px, ${dy * d}px)`;
    });
  };
  const rest = () => root.current?.querySelectorAll<HTMLElement>("[data-depth]").forEach((el) => (el.style.transform = ""));
  return (
    <div ref={root} className="lf-bk-motif" onPointerMove={lean} onPointerLeave={rest}>
      <NightSky />
      {PIECES.map((p, i) => (
        <div key={p.id} className="lf-bk-piece" data-depth={p.depth} style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-hidden>
          <div data-piece={p.id} style={{ "--i": i } as CSSProperties}>
            {p.id === "field" && <span>maya@studio</span>}
            {p.id === "switch" && (
              <span className="lf-bk-switch">
                <i />
              </span>
            )}
            {p.id === "stars" &&
              [0, 1, 2, 3, 4].map((s) => <Star key={s} size={20} strokeWidth={1.8} style={{ "--i": s } as CSSProperties} />)}
            {p.id === "choice" && (
              <>
                <i>
                  <Check size={13} strokeWidth={3} />
                </i>
                Yes, please
              </>
            )}
            {p.id === "date" && (
              <>
                <Calendar size={16} strokeWidth={1.8} /> Friday
              </>
            )}
          </div>
        </div>
      ))}
      <p>
        What will your next{" "}
        <span className="lf-hero-pill">
          <span>
            <Check size={20} strokeWidth={2.4} aria-hidden />
          </span>
          form
        </span>{" "}
        do?
      </p>
    </div>
  );
}
