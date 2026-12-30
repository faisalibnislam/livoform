"use client";

import { useState } from "react";
import { MARK } from "@/components/brand/logo-paths";

/** MARK's own order is field, answer, line, dot; this reads top to bottom. */
const PIECES = [
  { path: 3, name: "Dot", size: "147 × 120", x: 73.5, y: 100.4 },
  { path: 2, name: "Line", size: "520 × 120", x: 430, y: 100.4 },
  { path: 0, name: "Field", size: "903 × 546, 120 thick", x: 60, y: 489 },
  { path: 1, name: "Answer", size: "480 × 120", x: 450, y: 491.9 },
] as const;

/** The symbol, taken apart: choose a piece to pick it out. */
export function MarkAnatomy() {
  const [on, setOn] = useState<number | null>(null);
  return (
    <div className="lf-bk-anatomy">
      <svg viewBox="-60 -20 1023 843" role="img" aria-label="Livoform symbol with its four pieces numbered">
        <g className="lf-bk-anatomy-grid" aria-hidden>
          {[0, 902.8].map((x) => (
            <line key={x} x1={x} x2={x} y1={-20} y2={823} />
          ))}
          {[40.4, 160.4, 215.9, 762.1].map((y) => (
            <line key={y} x1={-60} x2={963} y1={y} y2={y} />
          ))}
        </g>
        {PIECES.map((p, i) => (
          <path
            key={p.name}
            className="lf-bk-anatomy-piece"
            d={MARK[p.path]}
            fill="currentColor"
            opacity={on === null || on === i ? 1 : 0.16}
          />
        ))}
        {PIECES.map((p, i) => (
          <text key={p.name} x={p.x} y={p.y} dy="0.36em" textAnchor="middle" aria-hidden>
            {i + 1}
          </text>
        ))}
      </svg>
      <ol>
        {PIECES.map((p, i) => (
          <li key={p.name}>
            <button type="button" aria-pressed={on === i} onClick={() => setOn(on === i ? null : i)}>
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
