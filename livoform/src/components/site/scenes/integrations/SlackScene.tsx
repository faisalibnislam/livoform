"use client";

import { useRef } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SceneProps } from "../shared";
import { AppFrame, Avatar, LivoformAvatar, useArrivals } from "./shared";

/** A Slack channel where Livoform posts each response, its answers as fields. */

const CHANNELS = ["general", "new-leads", "design"];

export function SlackScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { n, s, busy, who, send } = useArrivals(ref, compact, { steps: 2 });

  return (
    <AppFrame
      innerRef={ref}
      compact={compact}
      title="Slack"
      label="Livoform posts a new response in the #new-leads Slack channel, with the answers as fields and a View response button."
      busy={busy}
      onSend={send}
    >
      <div className="lf-igs lf-igs-sl">
        <aside className="lf-igs-sl-side" aria-hidden>
          <b>Northstar</b>
          {CHANNELS.map((c) => (
            <span key={c} data-on={c === "new-leads" || undefined}>
              # {c}
            </span>
          ))}
        </aside>
        <div className="lf-igs-sl-main">
          <div className="lf-igs-sl-head">
            <BrandLogo brand="slack" size={14} />
            <b># new-leads</b>
          </div>
          <div className="lf-igs-sl-feed">
            <div className="lf-igs-sl-msg">
              <Avatar name="Ravi Menon" size={30} />
              <div>
                <p className="lf-igs-sl-meta">
                  <b>Ravi Menon</b> <time>10:12</time>
                </p>
                <p>Two calls booked for today.</p>
              </div>
            </div>
            {n > 0 && (
              <div className="lf-igs-sl-msg lf-igs-sl-new" key={n}>
                <LivoformAvatar size={30} radius={7} />
                <div>
                  <p className="lf-igs-sl-meta">
                    <b>Livoform</b> <i className="lf-igs-sl-app">APP</i> <time>10:42</time>
                  </p>
                  <p>
                    New response to <b>Project enquiry</b>
                  </p>
                  {s >= 1 && (
                    <dl className="lf-igs-sl-fields">
                      <div>
                        <dt>Name</dt>
                        <dd>{who.name}</dd>
                      </div>
                      <div>
                        <dt>Budget</dt>
                        <dd>{who.budget}</dd>
                      </div>
                      <div>
                        <dt>Project</dt>
                        <dd>{who.project}</dd>
                      </div>
                      <div>
                        <dt>Start</dt>
                        <dd>{who.when}</dd>
                      </div>
                    </dl>
                  )}
                  {s >= 2 && <span className="lf-igs-sl-btn">View response</span>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppFrame>
  );
}
