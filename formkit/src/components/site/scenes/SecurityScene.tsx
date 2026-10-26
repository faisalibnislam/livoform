"use client";

import { useRef, useState } from "react";
import { Check, Fingerprint, Gauge, KeyRound, Mail, MonitorSmartphone, Play, ShieldCheck, UploadCloud } from "lucide-react";
import { Chips, SceneFrame, useInView, useReducedMotion, useStep, type SceneProps } from "./shared";

/** A response, or a sign-in, passing Formkit's checks one by one. */

const FLOWS = {
  response: {
    who: ["New response", "Priya Shah", "Contact form"],
    checks: [
      { name: "Spam check", done: "Passed, unseen", Icon: ShieldCheck },
      { name: "Rate limit", done: "Within the limit", Icon: Gauge },
      { name: "Upload", done: "A PDF: accepted", Icon: UploadCloud },
      { name: "Confirmation email", done: "Sent to the address typed in", Icon: Mail },
    ],
  },
  signin: {
    who: ["Sign-in", "Maya Okafor", "Safari on a Mac"],
    checks: [
      { name: "Passkey", done: "Face ID confirmed", Icon: Fingerprint },
      { name: "Two-factor", done: "A passkey counts", Icon: KeyRound },
      { name: "This browser", done: "Seen before: no alert", Icon: MonitorSmartphone },
      { name: "Session", done: "Listed in Settings", Icon: ShieldCheck },
    ],
  },
} as const;
type Flow = keyof typeof FLOWS;

/** Rows are 60 units tall in a 240-unit column; the wires start mid-height. */
const ys = [30, 90, 150, 210];

export function SecurityScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const seen = useInView(ref);
  const still = useReducedMotion();
  const [flow, setFlow] = useState<Flow>("response");
  const [run, setRun] = useState(0);
  const [passed, setPassed] = useState(0);
  const live = seen && !still;
  const { who, checks } = FLOWS[flow];

  // Each check passes in turn; on the index the two flows take turns by themselves.
  useStep(live && passed < checks.length, passed === 0 ? 900 : 650, () => setPassed(passed + 1), [passed, run, flow]);
  useStep(live && compact === true && passed === checks.length, 2600, () => start(flow === "response" ? "signin" : "response"), [passed, flow]);

  function start(next: Flow) {
    setFlow(next);
    setPassed(0);
    setRun(run + 1);
  }

  const shown = still ? checks.length : passed;

  return (
    <SceneFrame
      innerRef={ref}
      compact={compact}
      title="Security"
      label="A new response passes the spam check, the rate limit, the upload check and the email limit; a sign-in passes the passkey and two-factor checks."
      right={
        !compact && (
          <button type="button" className="fk-sc-btn" onClick={() => start(flow)} disabled={live && passed < checks.length}>
            <Play size={13} strokeWidth={2} aria-hidden /> Run again
          </button>
        )
      }
    >
      {!compact && (
        <Chips
          label="What to check"
          value={flow}
          onChange={start}
          options={[
            { value: "response", label: "A response" },
            { value: "signin", label: "A sign-in" },
          ]}
        />
      )}
      <div className="fk-cn">
        <div className="fk-cn-src" key={`${flow}-${run}`}>
          <span className="fk-cn-new">{who[0]}</span>
          <b>{who[1]}</b>
          <span>{who[2]}</span>
        </div>

        <svg className="fk-cn-wires" viewBox="0 0 90 240" preserveAspectRatio="none" aria-hidden>
          {checks.map((c, i) => (
            <g key={c.name} data-on={i < shown || undefined}>
              <path d={`M0 120 C45 120 45 ${ys[i]} 90 ${ys[i]}`} className="fk-cn-wire" />
            </g>
          ))}
        </svg>

        <ul className="fk-cn-dests">
          {checks.map((c, i) => (
            <li key={c.name} data-on data-hit={i < shown || undefined}>
              <span className="fk-cn-row">
                <span className="fk-cn-icon">
                  <c.Icon size={16} strokeWidth={2} aria-hidden />
                </span>
                <span className="fk-cn-name">
                  <b>{c.name}</b>
                  <span>{i < shown ? c.done : "Checking…"}</span>
                </span>
                <span className="fk-cn-state">{i < shown ? <Check size={13} strokeWidth={2.6} aria-hidden /> : null}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </SceneFrame>
  );
}
