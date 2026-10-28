"use client";

import { useRef } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SceneProps } from "../shared";
import { AppFrame, useArrivals, type Person } from "./shared";

/** A webhook delivery: the signed POST, its JSON body, and the 200 that comes back. */

/** `x`: left out on the small card, where there is room for fewer lines. */
type Line = { i: number; k?: string; v?: string; p?: string; x?: true };

function body(p: Person): Line[] {
  return [
    { i: 0, p: "{" },
    { i: 1, k: "event", v: "response.created", p: ",", x: true },
    { i: 1, k: "form", v: "Project enquiry", p: ",", x: true },
    { i: 1, k: "answers", p: "{" },
    { i: 2, k: "name", v: p.name, p: "," },
    { i: 2, k: "project", v: p.project, p: "," },
    { i: 2, k: "budget", v: p.budget },
    { i: 1, p: "}" },
    { i: 0, p: "}" },
  ];
}

const LINES = 9;

export function WebhookScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  // One step per line of the body, then one for the reply.
  const { n, s, busy, who, send } = useArrivals(ref, compact, { steps: LINES + 1, tick: 200, hold: 3200 });
  const shown = body(who);
  const done = n > 0 && s > shown.length;

  return (
    <AppFrame
      innerRef={ref}
      compact={compact}
      title="Webhooks"
      label="Livoform sends a signed POST request with the response as JSON to a webhook URL, and gets 200 OK back."
      busy={busy}
      onSend={send}
    >
      <div className="lf-igs lf-igs-wh">
        <div className="lf-igs-wh-req">
          <i className="lf-igs-wh-verb">POST</i>
          <span className="lf-igs-wh-url">
            https://<span className="lf-igs-wh-host">api.northstar.studio</span>
            <span className="lf-igs-wh-dots">…</span>/hooks/livoform
          </span>
          <span className="lf-igs-wh-status" data-ok={done || undefined} key={done ? `ok${n}` : `wait${n}`}>
            {n === 0 ? "Idle" : done ? "200 OK" : "Sending"}
          </span>
        </div>
        <div className="lf-igs-wh-hdr" aria-hidden>
          <span>Content-Type</span> application/json
        </div>
        <pre className="lf-igs-wh-body" key={n}>
          {n > 0 &&
            shown.slice(0, s).map((l, j) => (
              <span className="lf-igs-wh-line" key={j} data-x={l.x}>
                {"  ".repeat(l.i)}
                {l.k && <span className="lf-igs-wh-k">&quot;{l.k}&quot;</span>}
                {l.k && ": "}
                {l.v && <span className="lf-igs-wh-v">&quot;{l.v}&quot;</span>}
                {l.p}
              </span>
            ))}
          {busy && <i className="lf-igs-wh-caret" aria-hidden />}
        </pre>
        <div className="lf-igs-wh-res" data-on={done || undefined}>
          <BrandLogo brand="webhook" size={14} />
          {done ? (
            <span key={n}>
              <b>Livoform-Signature</b> t=1761475328,v1=5f2c9a…
            </span>
          ) : (
            <span>Signed with your secret</span>
          )}
          {done && <em>142 ms</em>}
        </div>
      </div>
    </AppFrame>
  );
}

