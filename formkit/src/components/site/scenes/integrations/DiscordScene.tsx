"use client";

import { useRef } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SceneProps } from "../shared";
import { AppFrame, Avatar, FormkitAvatar, useArrivals } from "./shared";

/** A Discord channel where Formkit's webhook posts each response as an embed. */

const CHANNELS = ["welcome", "new-leads", "general"];

export function DiscordScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { n, s, busy, who, send } = useArrivals(ref, compact, { steps: 2 });

  return (
    <AppFrame
      innerRef={ref}
      compact={compact}
      title="Discord"
      label="Formkit posts a new response in a Discord channel as an embed with the answers as fields."
      busy={busy}
      onSend={send}
    >
      <div className="fk-igs fk-igs-dc">
        <aside className="fk-igs-dc-side" aria-hidden>
          <b>Northstar</b>
          {CHANNELS.map((c) => (
            <span key={c} data-on={c === "new-leads" || undefined}>
              # {c}
            </span>
          ))}
        </aside>
        <div className="fk-igs-dc-main">
          <div className="fk-igs-dc-head">
            <BrandLogo brand="discord" size={15} />
            <b># new-leads</b>
          </div>
          <div className="fk-igs-dc-feed">
            <div className="fk-igs-dc-msg">
              <Avatar name="Leo Brandt" size={30} />
              <div>
                <p className="fk-igs-dc-meta">
                  <b>Leo Brandt</b> <time>Today at 10:12</time>
                </p>
                <p>Ping me when the next one lands.</p>
              </div>
            </div>
            {n > 0 && (
              <div className="fk-igs-dc-msg fk-igs-dc-new" key={n}>
                <FormkitAvatar size={30} radius={15} />
                <div>
                  <p className="fk-igs-dc-meta">
                    <b>Formkit</b> <i className="fk-igs-dc-app">APP</i> <time>Today at 10:42</time>
                  </p>
                  <div className="fk-igs-dc-embed">
                    <b>New response: Project enquiry</b>
                    {s >= 1 && (
                      <dl className="fk-igs-dc-fields">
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
                    {s >= 2 && <span className="fk-igs-dc-foot">Formkit · View in inbox</span>}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppFrame>
  );
}
