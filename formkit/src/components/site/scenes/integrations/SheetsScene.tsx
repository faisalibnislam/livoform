"use client";

import { useRef } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SceneProps } from "../shared";
import { AppFrame, useArrivals, type Person } from "./shared";

/** A Google Sheet the form writes to: each response is typed into the next row, cell by cell. */

const COLS = [
  { letter: "A", head: "Name", get: (p: Person) => p.name },
  { letter: "B", head: "Email", get: (p: Person) => p.email, wide: true },
  { letter: "C", head: "Project", get: (p: Person) => p.project },
  { letter: "D", head: "Budget", get: (p: Person) => p.budget },
];

const ROWS = [
  ["Ravi Menon", "ravi@menon.io", "Branding", "$8k"],
  ["Leo Brandt", "leo@brandt.de", "Website", "$4k"],
];

export function SheetsScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { n, s, busy, who, send } = useArrivals(ref, compact, { steps: 4, tick: 600 });
  const active = busy ? s : -1;
  const shown = active >= 0 ? COLS[active]! : null;

  return (
    <AppFrame
      innerRef={ref}
      compact={compact}
      title="Google Sheets"
      label="A Formkit response is typed into a new row of a Google Sheet, one cell at a time."
      busy={busy}
      onSend={send}
    >
      <div className="fk-igs fk-igs-gs">
        <div className="fk-igs-gs-top">
          <BrandLogo brand="sheets" size={18} />
          <div>
            <b>Enquiries</b>
            <span className="fk-igs-gs-menu" aria-hidden>
              File Edit View Insert Format Data
            </span>
          </div>
        </div>
        <div className="fk-igs-gs-fx" aria-hidden>
          <span className="fk-igs-gs-ref">{shown ? `${shown.letter}4` : "A1"}</span>
          <i>fx</i>
          <span className="fk-igs-gs-val">{shown && n > 0 ? shown.get(who) : "Name"}</span>
        </div>
        <div className="fk-igs-gs-grid" role="table" aria-label="Enquiries sheet">
          <div className="fk-igs-gs-row fk-igs-gs-letters" aria-hidden>
            <span />
            {COLS.map((c) => (
              <span key={c.letter} data-wide={c.wide || undefined} data-on={shown?.letter === c.letter || undefined}>
                {c.letter}
              </span>
            ))}
          </div>
          <div className="fk-igs-gs-row" role="row">
            <span className="fk-igs-gs-num">1</span>
            {COLS.map((c) => (
              <span role="columnheader" key={c.letter} data-wide={c.wide || undefined}>
                <b>{c.head}</b>
              </span>
            ))}
          </div>
          {ROWS.map((r, i) => (
            <div className="fk-igs-gs-row" role="row" key={r[0]}>
              <span className="fk-igs-gs-num">{i + 2}</span>
              {r.map((v, j) => (
                <span role="cell" key={j} data-wide={COLS[j]!.wide || undefined}>
                  {v}
                </span>
              ))}
            </div>
          ))}
          <div className="fk-igs-gs-row" role="row" key={n}>
            <span className="fk-igs-gs-num" data-on={busy || undefined}>4</span>
            {COLS.map((c, j) => (
              <span role="cell" key={c.letter} data-wide={c.wide || undefined} data-sel={active === j || undefined}>
                {n > 0 && s >= j && <em>{c.get(who)}</em>}
              </span>
            ))}
          </div>
          <div className="fk-igs-gs-row" aria-hidden>
            <span className="fk-igs-gs-num">5</span>
            {COLS.map((c) => (
              <span key={c.letter} data-wide={c.wide || undefined} />
            ))}
          </div>
        </div>
        <div className="fk-igs-gs-tabs" aria-hidden>
          <span>+</span>
          <span data-on>Responses</span>
        </div>
      </div>
    </AppFrame>
  );
}
