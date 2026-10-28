"use client";

import { useRef, useState } from "react";
import { Bell, Mail } from "lucide-react";
import { Face } from "@/components/brand/Face";
import { Chips, SceneFrame, useInView, useReducedMotion, useStep, type SceneProps } from "./shared";

/**
 * Notifications: responses arrive, and each one lands on your phone and in
 * your email as it comes in, or once a day as a summary.
 */

const RESPONSES = [
  { name: "Tom Becker", form: "Client intake", note: "Rebrand · $20k" },
  { name: "Ana Ruiz", form: "Quote request", note: "Website · next month" },
  { name: "Sam Osei", form: "Contact form", note: "Asking about pricing" },
] as const;

type Mode = "instant" | "daily";

export function NotifyScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const seen = useInView(ref);
  const still = useReducedMotion();
  const [mode, setMode] = useState<Mode>("instant");
  const [arrived, setArrived] = useState(0);
  const [run, setRun] = useState(0);
  const live = seen && !still;
  const n = RESPONSES.length;

  // Responses come in one at a time; once all are in, the daily summary goes out.
  useStep(live && arrived <= n, arrived === 0 ? 700 : 1300, () => setArrived(arrived + 1), [arrived, run, mode]);
  // On the index the scene shows both ways by itself.
  useStep(live && compact === true && arrived > n, 2400, () => pick(mode === "instant" ? "daily" : "instant"), [arrived, mode]);

  function pick(next: Mode) {
    setMode(next);
    setArrived(0);
    setRun(run + 1);
  }

  const shown = still ? n : Math.min(arrived, n);
  const summary = still || arrived > n;
  const latest = shown > 0 ? RESPONSES[shown - 1] : null;

  return (
    <SceneFrame
      innerRef={ref}
      compact={compact}
      title="Notifications"
      label="New responses arrive as a push notification on a phone and as an email, either one by one as they come in or as one daily summary."
    >
      {!compact && (
        <Chips
          label="When to hear"
          value={mode}
          onChange={pick}
          options={[
            { value: "instant", label: "As they come in" },
            { value: "daily", label: "Daily summary" },
          ]}
        />
      )}
      <div className="lf-nt" data-mode={mode}>
        <div className="lf-nt-phone" aria-hidden>
          <span className="lf-nt-clock">{mode === "daily" ? "8:00" : "9:41"}</span>
          <div className="lf-nt-stack">
            {mode === "instant" &&
              RESPONSES.slice(0, shown)
                .map((r) => (
                  <div key={`${run}-${r.name}`} className="lf-nt-push">
                    <span className="lf-nt-app">
                      <Bell size={11} strokeWidth={2.4} />
                    </span>
                    <span className="lf-nt-push-text">
                      <b>{r.form}</b>
                      <span>
                        {r.name}: {r.note}
                      </span>
                    </span>
                  </div>
                ))
                .reverse()}
            {mode === "daily" && summary && (
              <div key={`${run}-sum`} className="lf-nt-push">
                <span className="lf-nt-app">
                  <Bell size={11} strokeWidth={2.4} />
                </span>
                <span className="lf-nt-push-text">
                  <b>Your daily summary</b>
                  <span>{n} new responses yesterday</span>
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="lf-nt-mail">
          <div className="lf-nt-mail-head">
            <span className="lf-nt-mail-icon">
              <Mail size={14} strokeWidth={2} aria-hidden />
            </span>
            <span>
              <b>Livoform</b>
              <span>{mode === "daily" ? "8:00 every morning" : "Just now"}</span>
            </span>
          </div>
          {mode === "instant" &&
            (latest ? (
              <div key={`${run}-${latest.name}`} className="lf-nt-mail-body">
                <b className="lf-nt-subject">New response to {latest.form}</b>
                <div className="lf-nt-who">
                  <span className="lf-nt-av">
                    <Face name={latest.name} />
                  </span>
                  <span>
                    <b>{latest.name}</b>
                    <span>{latest.note}</span>
                  </span>
                </div>
                <span className="lf-nt-open">Open in the inbox</span>
              </div>
            ) : (
              <p className="lf-nt-wait">Waiting for a response…</p>
            ))}
          {mode === "daily" &&
            (summary ? (
              <div key={`${run}-sum`} className="lf-nt-mail-body">
                <b className="lf-nt-subject">{n} new responses yesterday</b>
                <ul className="lf-nt-list">
                  {RESPONSES.map((r) => (
                    <li key={r.name}>
                      <span className="lf-nt-av">
                        <Face name={r.name} />
                      </span>
                      <b>{r.name}</b>
                      <span>{r.form}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="lf-nt-wait">
                {shown} of {n} responses in, saved for the morning…
              </p>
            ))}
        </div>
      </div>
    </SceneFrame>
  );
}
