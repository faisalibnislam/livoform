"use client";

import { useRef } from "react";
import { FileText } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SceneProps } from "../shared";
import { AppFrame, Avatar, useArrivals } from "./shared";

/** A HubSpot contact made from a response: the person, a Lead, and the answers in the timeline. */

export function HubSpotScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { n, s, busy, who, send } = useArrivals(ref, compact, { steps: 3, tick: 550 });

  return (
    <AppFrame
      innerRef={ref}
      compact={compact}
      title="HubSpot"
      label="A Formkit response creates a HubSpot contact with lifecycle stage Lead, and the answers appear in its activity timeline."
      busy={busy}
      onSend={send}
    >
      <div className="fk-igs fk-igs-hs">
        <div className="fk-igs-hs-nav">
          <BrandLogo brand="hubspot" size={16} />
          <span>Contacts</span>
          {n > 0 && (
            <i className="fk-igs-hs-toast" key={n}>
              Contact created
            </i>
          )}
        </div>
        {n === 0 ? (
          <div className="fk-igs-hs-empty">Waiting for a response</div>
        ) : (
          <div className="fk-igs-hs-body" key={n}>
            <div className="fk-igs-hs-card">
              <Avatar name={who.name} size={40} />
              <div className="fk-igs-hs-who">
                <b>{who.name}</b>
                <span>{who.email}</span>
              </div>
              <dl className="fk-igs-hs-props">
                <div>
                  <dt>Lifecycle stage</dt>
                  <dd>{s >= 1 ? <i className="fk-igs-hs-stage">Lead</i> : <span className="fk-igs-hs-dash">-</span>}</dd>
                </div>
                <div data-wide>
                  <dt>Owner</dt>
                  <dd>Sam Lee</dd>
                </div>
              </dl>
            </div>
            <div className="fk-igs-hs-tl">
              <div className="fk-igs-hs-tabs">
                <span data-on>Activity</span>
                <span>Notes</span>
                <span>Emails</span>
              </div>
              {s >= 2 && (
                <div className="fk-igs-hs-event">
                  <span className="fk-igs-hs-ico">
                    <FileText size={13} strokeWidth={2} aria-hidden />
                  </span>
                  <div>
                    <b>Form submission</b>
                    <span className="fk-igs-hs-sub">Project enquiry on Formkit</span>
                    <dl className="fk-igs-hs-ans">
                      <div>
                        <dt>Project</dt>
                        <dd>{who.project}</dd>
                      </div>
                      <div>
                        <dt>Budget</dt>
                        <dd>{who.budget}</dd>
                      </div>
                      <div>
                        <dt>Start</dt>
                        <dd>{who.when}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppFrame>
  );
}
