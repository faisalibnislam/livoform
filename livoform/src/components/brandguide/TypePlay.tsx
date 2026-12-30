"use client";

import { useRef, useState, type CSSProperties } from "react";
import { useCycle } from "./loops";

const WEIGHTS = [
  [200, "Extralight", "Large numbers"],
  [300, "Light", "Smaller numbers"],
  [400, "Regular", "Body and labels"],
  [500, "Medium", "Buttons and card titles"],
  [600, "Semibold", "Emphasis"],
  [700, "Bold", "Headlines"],
] as const;

/** One word in Outfit, passing through every weight Livoform uses. */
export function WeightStage() {
  const root = useRef<HTMLDivElement | null>(null);
  const { index, pick, hold } = useCycle(root, WEIGHTS.length, 1500);
  const [weight, name, use] = WEIGHTS[index]!;
  return (
    <div ref={root} className="lf-bk-weight" {...hold}>
      <p className="lf-bk-weight-word" style={{ fontWeight: weight }}>
        Outfit
      </p>
      <p className="lf-bk-weight-use">
        <b>
          {name} {weight}
        </b>{" "}
        {use}
      </p>
      <div className="lf-bk-weight-picks" role="group" aria-label="Weight">
        {WEIGHTS.map(([w, n], i) => (
          <button key={w} type="button" aria-label={`${n} ${w}`} aria-pressed={i === index} style={{ fontWeight: w }} onClick={() => pick(i)}>
            Aa
          </button>
        ))}
      </div>
    </div>
  );
}

type Row = { name: string; text: string; spec: string; style: CSSProperties };
const SETS: { name: string; rows: Row[] }[] = [
  {
    name: "Website",
    rows: [
      { name: "Home headline", text: "What will your next form do?", spec: "42 to 132 px · 700 · −0.045em", style: { fontSize: "clamp(42px, 8vw, 104px)", fontWeight: 700, lineHeight: 0.92, letterSpacing: "-0.045em" } },
      { name: "Page title", text: "Everything a form can do here.", spec: "32 to 58 px · 700 · −0.04em", style: { fontSize: "clamp(32px, 4.4vw, 58px)", fontWeight: 700, lineHeight: 1.02, letterSpacing: "-0.04em" } },
      { name: "Section heading", text: "Three ways to ask a question.", spec: "31 to 46 px · 700 · −0.035em", style: { fontSize: "clamp(31px, 3.2vw, 46px)", fontWeight: 700, lineHeight: 1.04, letterSpacing: "-0.035em" } },
      { name: "Lead", text: "Describe it and Livoform builds it.", spec: "16 to 19 px · 400", style: { fontSize: "clamp(16px, 1.4vw, 19px)", lineHeight: 1.55 } },
    ],
  },
  {
    name: "Product",
    rows: [
      { name: "Greeting", text: "Good morning, Maya", spec: "56 px · 700 · −0.024em", style: { fontSize: "clamp(34px, 4.2vw, 56px)", fontWeight: 700, lineHeight: 1.02, letterSpacing: "-0.024em" } },
      { name: "Number", text: "1,117", spec: "52 px · 200 · −0.03em", style: { fontSize: 52, fontWeight: 200, lineHeight: 1, letterSpacing: "-0.03em" } },
      { name: "Section title", text: "Recent forms", spec: "28 px · 500 · −0.018em", style: { fontSize: 28, fontWeight: 500, lineHeight: 1.2, letterSpacing: "-0.018em" } },
      { name: "Card title", text: "Client Onboarding", spec: "19 px · 500 · −0.012em", style: { fontSize: 19, fontWeight: 500, lineHeight: 1.3, letterSpacing: "-0.012em" } },
      { name: "Card text", text: "Everything people have sent you, in one inbox.", spec: "14 px · 400", style: { fontSize: 14, lineHeight: 1.55 } },
    ],
  },
  {
    name: "Live form",
    rows: [
      { name: "Form title", text: "Let's start your project", spec: "28 to 42 px · 500 · −0.024em", style: { fontSize: "clamp(28px, 3vw, 42px)", fontWeight: 500, lineHeight: 1.08, letterSpacing: "-0.024em" } },
      { name: "Fields and buttons", text: "Where should we send the proposal?", spec: "16 px · 400 and 500", style: { fontSize: 16, lineHeight: 1.6 } },
    ],
  },
];

/** The sizes in use, one place at a time. */
export function TypeSets() {
  const [on, setOn] = useState(0);
  return (
    <div>
      <div className="lf-bk-seg" role="group" aria-label="Show type from">
        {SETS.map((s, i) => (
          <button key={s.name} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>
            {s.name}
          </button>
        ))}
      </div>
      <div key={on} className="lf-bk-types">
        {SETS[on]!.rows.map((r, i) => (
          <div key={r.name} style={{ "--i": i } as CSSProperties}>
            <p style={r.style}>{r.text}</p>
            <small>
              <b>{r.name}</b> {r.spec}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}
