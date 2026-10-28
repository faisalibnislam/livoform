"use client";

import { useRef } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SceneProps } from "../shared";
import { AppFrame, useArrivals } from "./shared";

/** An Airtable base with a table made for the form: each response is a new record. */

const ROWS = [
  { name: "Ravi Menon", stage: "Won", tone: "green", budget: "$8k", file: "brief.pdf" },
  { name: "Leo Brandt", stage: "Call booked", tone: "purple", budget: "$4k", file: "" },
] as const;

const FIELDS = [
  { label: "Name", tone: "blue" },
  { label: "Stage", tone: "yellow" },
  { label: "Budget", tone: "green", wide: true },
  { label: "Brief", tone: "pink" },
] as const;

export function AirtableScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { n, s, busy, who, send } = useArrivals(ref, compact, { steps: 3 });

  return (
    <AppFrame
      innerRef={ref}
      compact={compact}
      title="Airtable"
      label="A new Livoform response is added to an Airtable table as a record, with a stage and an attached brief."
      busy={busy}
      onSend={send}
    >
      <div className="lf-igs lf-igs-at">
        <div className="lf-igs-at-top">
          <span className="lf-igs-at-logo">
            <BrandLogo brand="airtable" size={16} />
          </span>
          <b>Studio CRM</b>
        </div>
        <div className="lf-igs-at-tabs">
          <span data-on>Enquiries</span>
          <span>Clients</span>
        </div>
        <div className="lf-igs-at-grid" role="table" aria-label="Enquiries">
          <div className="lf-igs-at-row lf-igs-at-head" role="row">
            <span role="columnheader" className="lf-igs-at-num" />
            {FIELDS.map((f) => (
              <span role="columnheader" key={f.label} data-tone={f.tone} data-wide={("wide" in f && f.wide) || undefined}>
                {f.label}
              </span>
            ))}
          </div>
          {ROWS.map((r, i) => (
            <div className="lf-igs-at-row" role="row" key={r.name}>
              <span role="cell" className="lf-igs-at-num">{i + 1}</span>
              <span role="cell">{r.name}</span>
              <span role="cell">
                <i className="lf-igs-at-chip" data-tone={r.tone}>{r.stage}</i>
              </span>
              <span role="cell" data-wide>{r.budget}</span>
              <span role="cell">{r.file && <i className="lf-igs-at-file">PDF</i>}</span>
            </div>
          ))}
          {n > 0 && (
            <div className="lf-igs-at-row lf-igs-at-new" role="row" key={n}>
              <span role="cell" className="lf-igs-at-num">3</span>
              <span role="cell">{who.name}</span>
              <span role="cell">
                {s >= 1 && (
                  <i className="lf-igs-at-chip" data-tone="red">
                    New lead
                  </i>
                )}
              </span>
              <span role="cell" data-wide>{s >= 2 && <em>{who.budget}</em>}</span>
              <span role="cell">{s >= 3 && <i className="lf-igs-at-file">PDF</i>}</span>
            </div>
          )}
          <div className="lf-igs-at-add" aria-hidden>
            +
          </div>
        </div>
        <div className="lf-igs-at-foot" aria-hidden>
          {n > 0 ? 3 : 2} records
        </div>
      </div>
    </AppFrame>
  );
}
