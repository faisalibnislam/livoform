"use client";

import { useRef } from "react";
import { MARK } from "@/components/brand/logo-paths";
import { useCycle } from "./loops";

/** MARK's own order is field, answer, line, dot; this reads top to bottom. `away` is where a piece goes when it is picked out. */
const PIECES = [
  { path: 3, name: "Dot", size: "147 × 120", x: 73.5, y: 100.4, away: "-46px, -26px" },
  { path: 2, name: "Line", size: "520 × 120", x: 430, y: 100.4, away: "46px, -26px" },
  { path: 0, name: "Field", size: "903 × 546", x: 60, y: 489, away: "0px, 40px" },
  { path: 1, name: "Answer", size: "480 × 120", x: 450, y: 491.9, away: "0px, 0px" },
] as const;

/** The symbol, taken apart one piece at a time. */
export function MarkAnatomy() {
  const root = useRef<HTMLDivElement | null>(null);
  // The fifth step is the whole symbol.
  const { index, pick, hold } = useCycle(root, PIECES.length + 1, 1700);
  const on = index - 1;
  return (
    <div ref={root} className="lf-bk-anatomy" {...hold}>
      <svg viewBox="-60 -40 1023 883" role="img" aria-label="Livoform symbol with its four pieces numbered">
        <g className="lf-bk-anatomy-grid" aria-hidden>
          {[0, 902.8].map((x) => (
            <line key={x} x1={x} x2={x} y1={-40} y2={843} />
          ))}
          {[40.4, 160.4, 215.9, 762.1].map((y) => (
            <line key={y} x1={-60} x2={963} y1={y} y2={y} />
          ))}
        </g>
        {PIECES.map((p, i) => (
          <g
            key={p.name}
            className="lf-bk-anatomy-piece"
            style={{ opacity: on < 0 || on === i ? 1 : 0.2, transform: on === i ? `translate(${p.away})` : "none" }}
          >
            <path d={MARK[p.path]} fill="currentColor" />
            <text x={p.x} y={p.y} dy="0.36em" textAnchor="middle" aria-hidden>
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
      <ol>
        {PIECES.map((p, i) => (
          <li key={p.name}>
            <button type="button" aria-pressed={on === i} onClick={() => pick(on === i ? 0 : i + 1)}>
              <span aria-hidden>{i + 1}</span>
              <b>{p.name}</b>
              <small>{p.size}</small>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
