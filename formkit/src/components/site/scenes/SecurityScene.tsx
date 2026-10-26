"use client";

import { useRef, useState } from "react";
import { Check, FileX, Gauge, Play, ShieldCheck, ShieldX } from "lucide-react";
import { SceneFrame, useInView, useReducedMotion, useStep, type SceneProps } from "./shared";

/** Submissions arriving at a form: real people kept, spam and floods stopped. */

const ARRIVALS = [
  { who: "Priya Shah", what: "Contact form", kept: true, why: "Passed the spam check, unseen", Icon: ShieldCheck },
  { who: "No name", what: "Sent with no spam pass", kept: false, why: "Failed the spam check", Icon: ShieldX },
  { who: "Same device", what: "Again within the minute", kept: false, why: "Rate limit: one a minute", Icon: Gauge },
  { who: "Leo Kim", what: "Booking request", kept: true, why: "Passed the spam check, unseen", Icon: ShieldCheck },
  { who: "Upload", what: "invoice.html", kept: false, why: "Web pages can't be uploaded", Icon: FileX },
] as const;

export function SecurityScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const seen = useInView(ref);
  const still = useReducedMotion();
  const [count, setCount] = useState(0);
  const [run, setRun] = useState(0);
  const live = seen && !still;
  const n = ARRIVALS.length;

  useStep(live && count < n, count === 0 ? 700 : 900, () => setCount(count + 1), [count, run]);
  // On the index it plays again by itself.
  useStep(live && compact === true && count === n, 3000, () => again(), [count]);

  function again() {
    setCount(0);
    setRun(run + 1);
  }

  const shown = still ? n : count;
  const list = ARRIVALS.slice(0, shown);
  const kept = list.filter((a) => a.kept).length;

  return (
    <SceneFrame
      innerRef={ref}
      compact={compact}
      title="Security · Contact form"
      label="Submissions arrive at a form: two real people are kept, and a spam submission, a flood from one device and a web page uploaded as a file are stopped."
      right={
        !compact && (
          <button type="button" className="fk-sc-btn" onClick={again} disabled={live && count < n}>
            <Play size={13} strokeWidth={2} aria-hidden /> Run again
          </button>
        )
      }
    >
      <div className="fk-sg">
        <div className="fk-sg-tally" aria-hidden>
          <span data-kind="kept">
            <b>{kept}</b> kept
          </span>
          <span data-kind="stopped">
            <b>{shown - kept}</b> stopped
          </span>
        </div>
        <ul className="fk-sg-feed">
          {list
            .map((a) => (
              <li key={`${run}-${a.who}-${a.what}`} data-kept={a.kept || undefined}>
                <span className="fk-sg-icon">
                  <a.Icon size={15} strokeWidth={2} aria-hidden />
                </span>
                <span className="fk-sg-text">
                  <b>{a.who}</b>
                  <span>{a.what}</span>
                </span>
                <span className="fk-sg-verdict">
                  {a.kept ? <Check size={12} strokeWidth={2.6} aria-hidden /> : null}
                  {a.kept ? "Kept" : a.why}
                </span>
              </li>
            ))
            .reverse()}
        </ul>
      </div>
    </SceneFrame>
  );
}
