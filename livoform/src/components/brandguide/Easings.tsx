"use client";

import { useState, type CSSProperties } from "react";

/** The curves the site and the app use, each doing the job it does there. */
const CURVES = [
  { id: "out", name: "Ease out", value: [0.22, 0.8, 0.24, 1], use: "Buttons, links, fields" },
  { id: "soft", name: "Ease soft", value: [0.33, 0.9, 0.3, 1], use: "Menus, bars, charts" },
  { id: "spring", name: "Ease spring", value: [0.34, 1.42, 0.58, 1], use: "Switches and toasts" },
] as const;

const TIMINGS = [
  [140, "Fast", "Buttons and fields"],
  [220, "Base", "Menus, cards, switches"],
  [340, "Slow", "Charts growing"],
  [450, "Header", "The header narrowing"],
] as const;

/**
 * Curves and timings, always running. The motion is CSS: a dot moves across
 * at a steady pace and up along the curve, and a real control beside it uses
 * the same curve. Slow motion stretches every cycle by four.
 */
export function Easings() {
  const [slow, setSlow] = useState(false);
  return (
    <div className="lf-bk-eases" style={{ "--cycle": slow ? "10.4s" : "2.6s" } as CSSProperties}>
      <ul>
        {CURVES.map(({ id, name, value: [x1, y1, x2, y2], use }) => (
          <li key={id} style={{ "--ease": `cubic-bezier(${x1},${y1},${x2},${y2})` } as CSSProperties}>
            <div className="lf-bk-ease-graph" aria-hidden>
              <svg viewBox="0 0 100 100">
                <path d="M0 0V100H100" className="lf-bk-ease-axis" />
                <path d={`M0 100C${x1 * 100} ${100 - y1 * 100} ${x2 * 100} ${100 - y2 * 100} 100 0`} className="lf-bk-ease-line" />
              </svg>
              <span className="lf-bk-ease-x">
                <span className="lf-bk-ease-y">
                  <i />
                </span>
              </span>
            </div>
            <div className="lf-bk-ease-demo" data-demo={id} aria-hidden>
              {id === "out" && <span className="lf-pill lf-pill-dark lf-pill-md">Save changes</span>}
              {id === "soft" && [46, 72, 58, 100, 80].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}
              {id === "spring" && (
                <span className="lf-bk-switch">
                  <i />
                </span>
              )}
            </div>
            <h4>{name}</h4>
            <p>{use}</p>
            <p className="lf-bk-num">{[x1, y1, x2, y2].join(", ")}</p>
          </li>
        ))}
      </ul>
      <dl className="lf-bk-race">
        {TIMINGS.map(([ms, name, use]) => (
          <div key={ms}>
            <dt>
              {ms} ms <small>{name}</small>
            </dt>
            <dd>
              <span className="lf-bk-race-lane" aria-hidden>
                <span data-ms={ms}>
                  <i />
                </span>
              </span>
              {use}
            </dd>
          </div>
        ))}
      </dl>
      <button type="button" className="lf-pill lf-bk-soft lf-pill-md" aria-pressed={slow} onClick={() => setSlow((s) => !s)}>
        {slow ? "Back to real speed" : "Slow it down"}
      </button>
    </div>
  );
}
