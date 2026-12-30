"use client";

import { useRef } from "react";
import { CopyValue } from "./Copy";
import { useCycle } from "./loops";
import { contrast, rgbOf } from "./palette";

const KEY = [
  { name: "Ink", token: "--neutral-900", hex: "#21282E", role: "Text, the logo and the main button." },
  { name: "White", token: "--neutral-0", hex: "#ffffff", role: "Cards, and buttons on the sky." },
  { name: "Paper", token: "--paper", hex: "#f7fbff", role: "The page behind the cards." },
  { name: "Sky", token: "--blue-300", hex: "#a3c8e7", role: "The accent. It carries ink text." },
  { name: "Deep blue", token: "--blue-700", hex: "#1a5b95", role: "Links and small blue text." },
] as const;

const inkOn = (hex: string) => (contrast(hex, "#ffffff") > 4.5 ? "#ffffff" : "#21282E");

/** The five main colors. One opens at a time. */
export function KeyColors() {
  const root = useRef<HTMLDivElement | null>(null);
  const { index, pick, hold } = useCycle(root, KEY.length, 3200);
  const c = KEY[index]!;
  return (
    <div ref={root} {...hold}>
      <div className="lf-bk-keys" role="group" aria-label="Main colors">
        {KEY.map((k, i) => (
          <button
            key={k.name}
            type="button"
            aria-pressed={i === index}
            style={{ background: k.hex, color: inkOn(k.hex) }}
            onClick={() => pick(i)}
          >
            <span>{k.name}</span>
          </button>
        ))}
      </div>
      <div className="lf-bk-key-open">
        <p key={c.name}>{c.role}</p>
        <div className="lf-bk-values">
          <CopyValue value={c.hex} what={`${c.name} HEX`} />
          <CopyValue value={rgbOf(c.hex)} what={`${c.name} RGB`} />
          <CopyValue value={c.token} what={`${c.name} token`} />
        </div>
      </div>
    </div>
  );
}

const TEXTS = [
  { name: "Ink", hex: "#21282E" },
  { name: "White", hex: "#ffffff" },
  { name: "Gray 600", hex: "#5f666c" },
  { name: "Deep blue", hex: "#1a5b95" },
];
const FILLS = [
  { name: "White", hex: "#ffffff" },
  { name: "Paper", hex: "#f7fbff" },
  { name: "Sky", hex: "#a3c8e7" },
  { name: "Ink", hex: "#21282E" },
  { name: "Deep blue", hex: "#1a5b95" },
];
/** The pairs the product uses, which the loop shows. Any other can be picked. */
const PAIRS = [[0, 0], [1, 3], [0, 2], [3, 0], [2, 1], [1, 4]] as const;

/** Text on a ground, with its contrast worked out as you choose. */
export function ContrastLab() {
  const root = useRef<HTMLDivElement | null>(null);
  const count = TEXTS.length * FILLS.length;
  // Steps 0 to 5 are the loop; everything after is a pair somebody picked.
  const { index, pick, hold } = useCycle(root, PAIRS.length, 2600);
  const [t, f] = index < PAIRS.length ? PAIRS[index]! : [Math.floor((index - PAIRS.length) / FILLS.length), (index - PAIRS.length) % FILLS.length];
  const text = TEXTS[t]!;
  const fill = FILLS[f]!;
  const ratio = contrast(text.hex, fill.hex);
  const choose = (a: number, b: number) => pick(PAIRS.length + Math.min(count - 1, a * FILLS.length + b));
  return (
    <div ref={root} className="lf-bk-lab" {...hold}>
      <div className="lf-bk-lab-stage" style={{ background: fill.hex, color: ratio < 1.6 ? "#b33e3a" : text.hex }}>
        <span aria-hidden>Aa</span>
        <p>
          <b>{(Math.floor(ratio * 10) / 10).toFixed(1)}</b> to 1
          <small>{ratio >= 4.5 ? "Reads well" : ratio >= 3 ? "Large text only" : "Too faint"}</small>
        </p>
      </div>
      <div className="lf-bk-lab-picks">
        {(
          [
            ["Text", TEXTS, t, (i: number) => choose(i, f)],
            ["Ground", FILLS, f, (i: number) => choose(t, i)],
          ] as const
        ).map(([label, list, on, set]) => (
          <div key={label} role="group" aria-label={label}>
            <span>{label}</span>
            {list.map((c, i) => (
              <button key={c.name} type="button" aria-pressed={i === on} aria-label={c.name} title={c.name} onClick={() => set(i)}>
                <i style={{ background: c.hex }} />
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
