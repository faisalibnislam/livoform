"use client";

import { useRef } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SceneProps } from "../shared";
import { AppFrame, FormkitAvatar, useArrivals } from "./shared";

/** A Microsoft Teams channel where Formkit posts each response as a card. */

export function TeamsScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { n, s, busy, who, send } = useArrivals(ref, compact, { steps: 2 });

  return (
    <AppFrame
      innerRef={ref}
      compact={compact}
      title="Microsoft Teams"
      label="Formkit posts a new response in a Microsoft Teams channel as a card with the answers and a View response button."
      busy={busy}
      onSend={send}
    >
      <div className="fk-igs fk-igs-tm">
        <aside className="fk-igs-tm-rail" aria-hidden>
          <i data-on />
          <i />
          <i />
          <i />
        </aside>
        <div className="fk-igs-tm-main">
          <div className="fk-igs-tm-head">
            <BrandLogo brand="teams" size={18} />
            <div>
              <b>New leads</b>
              <span className="fk-igs-tm-tabs" aria-hidden>
                <span data-on>Posts</span>
                <span>Files</span>
              </span>
            </div>
          </div>
          <div className="fk-igs-tm-feed">
            {n === 0 ? (
              <p className="fk-igs-tm-empty">No new posts</p>
            ) : (
              <div className="fk-igs-tm-post" key={n}>
                <div className="fk-igs-tm-meta">
                  <FormkitAvatar size={26} radius={13} />
                  <b>Formkit</b>
                  <time>10:42</time>
                </div>
                <div className="fk-igs-tm-card">
                  <b>New response</b>
                  <span className="fk-igs-tm-sub">Project enquiry</span>
                  {s >= 1 && (
                    <dl className="fk-igs-tm-facts">
                      <div>
                        <dt>Name</dt>
                        <dd>{who.name}</dd>
                      </div>
                      <div>
                        <dt>Project</dt>
                        <dd>{who.project}</dd>
                      </div>
                      <div>
                        <dt>Budget</dt>
                        <dd>{who.budget}</dd>
                      </div>
                    </dl>
                  )}
                  {s >= 2 && <span className="fk-igs-tm-btn">View response</span>}
                </div>
                <span className="fk-igs-tm-reply" aria-hidden>
                  Reply
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppFrame>
  );
}
