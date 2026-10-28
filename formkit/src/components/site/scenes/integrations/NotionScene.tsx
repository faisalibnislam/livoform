"use client";

import { useRef } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SceneProps } from "../shared";
import { AppFrame, Avatar, useArrivals } from "./shared";

/** A Notion database made for the form: each response slides in as a new row. */

const ROWS = [
  { name: "Ravi Menon", project: "Branding", budget: "$8k", status: "Done", tone: "green" },
  { name: "Leo Brandt", project: "Website", budget: "$4k", status: "In progress", tone: "blue" },
] as const;

export function NotionScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { n, s, busy, who, send } = useArrivals(ref, compact, { steps: 3 });

  return (
    <AppFrame
      innerRef={ref}
      compact={compact}
      title="Notion"
      label="A new Livoform response arrives in a Notion database as a row with Name, Project, Budget and Status."
      busy={busy}
      onSend={send}
    >
      <div className="lf-igs lf-igs-nt">
        <div className="lf-igs-nt-crumb">
          <BrandLogo brand="notion" size={14} />
          <span>Northstar Studio</span>
          <span aria-hidden>/</span>
          <span>Client enquiries</span>
        </div>
        <b className="lf-igs-nt-h">Client enquiries</b>
        <div className="lf-igs-nt-view">
          <span data-on>Table</span>
          <span>Board</span>
        </div>
        <div className="lf-igs-nt-table" role="table" aria-label="Client enquiries">
          <div className="lf-igs-nt-row lf-igs-nt-head" role="row">
            <span role="columnheader">Aa Name</span>
            <span role="columnheader" data-wide>Project</span>
            <span role="columnheader">Budget</span>
            <span role="columnheader">Status</span>
          </div>
          {ROWS.map((r) => (
            <div className="lf-igs-nt-row" role="row" key={r.name}>
              <span role="cell" className="lf-igs-nt-name">
                <Avatar name={r.name} size={16} />
                {r.name}
              </span>
              <span role="cell" data-wide>{r.project}</span>
              <span role="cell">{r.budget}</span>
              <span role="cell">
                <i className="lf-igs-nt-tag" data-tone={r.tone}>{r.status}</i>
              </span>
            </div>
          ))}
          {n > 0 && (
            <div className="lf-igs-nt-row lf-igs-nt-new" role="row" key={n}>
              <span role="cell" className="lf-igs-nt-name">
                <Avatar name={who.name} size={16} />
                {who.name}
              </span>
              <span role="cell" data-wide>{s >= 1 && <em>{who.project}</em>}</span>
              <span role="cell">{s >= 2 && <em>{who.budget}</em>}</span>
              <span role="cell">
                {s >= 3 && (
                  <i className="lf-igs-nt-tag" data-tone="orange">
                    New
                  </i>
                )}
              </span>
            </div>
          )}
          <div className="lf-igs-nt-add" aria-hidden>
            + New
          </div>
        </div>
      </div>
    </AppFrame>
  );
}
