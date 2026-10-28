"use client";

import { useState } from "react";
import { BadgeCheck, Check, Undo2 } from "lucide-react";
import { Face } from "@/components/brand/Face";

/** Business: someone asks to publish, an admin approves. Try both buttons. */
const TEAM = [
  ["MO", "Maya Ortiz", "Admin", "#2e78bb"],
  ["RM", "Ravi Menon", "Editor", "#4b9d6e"],
  ["PS", "Priya Shah", "Editor", "#c98a1e"],
  ["LK", "Leo Kim", "Viewer", "#7a5480"],
] as const;

export function ApproveDemo() {
  const [state, setState] = useState<"waiting" | "approved" | "sent-back">("waiting");
  return (
    <div className="lf-price-biz-art">
      <div className="lf-biz-card">
        <div className="lf-biz-head">
          <b>Team</b>
          <span>{TEAM.length} seats</span>
        </div>
        {TEAM.map(([, n, r, c]) => (
          <div key={n} className="lf-biz-row">
            <span className="lf-biz-face" style={{ background: c }}>
              <Face name={n} />
            </span>
            <span className="lf-biz-name">{n}</span>
            <span className="lf-biz-role">{r}</span>
          </div>
        ))}
      </div>
      <div className="lf-biz-approve" data-state={state} aria-live="polite">
        {state === "waiting" ? (
          <>
            <BadgeCheck size={16} strokeWidth={2} aria-hidden />
            <span>
              <b>Priya asked to publish Event RSVP</b>
              <span className="lf-biz-actions">
                <button type="button" onClick={() => setState("approved")}>
                  Approve and publish
                </button>
                <button type="button" data-quiet onClick={() => setState("sent-back")}>
                  Send back
                </button>
              </span>
            </span>
          </>
        ) : (
          <>
            {state === "approved" ? <Check size={16} strokeWidth={2.4} aria-hidden /> : <Undo2 size={16} strokeWidth={2} aria-hidden />}
            <span>
              <b>{state === "approved" ? "Event RSVP is live" : "Sent back to Priya with a note"}</b>
              <em>{state === "approved" ? "Approved by Maya · in the audit log" : "Nothing was published · in the audit log"}</em>
              <button type="button" className="lf-biz-again" onClick={() => setState("waiting")}>
                Try again
              </button>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
