"use client";

import { useRef } from "react";
import { Play } from "lucide-react";

/** The curves the site and the app use, with their CSS values. */
const CURVES = [
  { name: "Ease out", value: [0.22, 0.8, 0.24, 1], use: "Buttons, links, fields and most movement" },
  { name: "Ease soft", value: [0.33, 0.9, 0.3, 1], use: "Menus opening, bars and charts growing" },
  { name: "Ease spring", value: [0.34, 1.42, 0.58, 1], use: "The switch knob and toasts arriving" },
] as const;

const TRAVEL_MS = 900;

/** Each curve drawn, and a dot that travels along it when asked. */
export function Easings() {
  const root = useRef<HTMLDivElement | null>(null);
  const play = () => {
    root.current?.querySelectorAll<HTMLElement>("[data-ease]").forEach((el) => {
      el.getAnimations().forEach((a) => a.cancel());
      el.animate([{ left: "0%" }, { left: "calc(100% - 20px)" }], {
        duration: TRAVEL_MS,
        easing: el.dataset.ease,
        fill: "forwards",
      });
    });
  };
  return (
    <div ref={root} className="lf-bk-eases">
      <ul>
        {CURVES.map(({ name, value: [x1, y1, x2, y2], use }) => (
          <li key={name}>
            <svg viewBox="-4 -24 108 128" aria-hidden>
              <path d="M0 0V100H100" className="lf-bk-ease-axis" />
              <path
                d={`M0 100C${x1 * 100} ${100 - y1 * 100} ${x2 * 100} ${100 - y2 * 100} 100 0`}
                className="lf-bk-ease-line"
              />
            </svg>
            <h4>{name}</h4>
            <p>{use}</p>
            <p className="lf-bk-num">cubic-bezier({[x1, y1, x2, y2].join(", ")})</p>
            <span className="lf-bk-ease-lane" aria-hidden>
              <span data-ease={`cubic-bezier(${[x1, y1, x2, y2].join(",")})`} />
            </span>
          </li>
        ))}
      </ul>
      <button type="button" className="lf-pill lf-bk-soft lf-pill-md" onClick={play}>
        <Play size={16} strokeWidth={1.8} aria-hidden /> Play the curves
      </button>
    </div>
  );
}
