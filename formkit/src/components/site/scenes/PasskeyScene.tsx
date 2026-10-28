"use client";

import { useRef, useState } from "react";
import { Check, KeyRound, Lock, ScanFace } from "lucide-react";
import { Chips, SceneFrame, useInView, useReducedMotion, useStep, type SceneProps } from "./shared";

/**
 * Signing in to Livoform: with a passkey (Face ID, and that counts as
 * two-factor), or with a password and a six-digit code from an
 * authenticator app.
 */

const EMAIL = "maya@okafor.studio";
const CODE = "482917";

type Way = "passkey" | "code";

/**
 * The steps of each way in. Passkey: typing, the Face ID sheet, then signed in.
 * Code: typing, the password, the code, then signed in.
 */
const STEPS: Record<Way, number> = { passkey: 3, code: 4 };

export function PasskeyScene({ compact }: SceneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const seen = useInView(ref);
  const still = useReducedMotion();
  const [way, setWay] = useState<Way>("passkey");
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState(0);
  const [run, setRun] = useState(0);
  const live = seen && !still;
  const last = STEPS[way];

  // The email is typed a few letters at a time, then each step follows.
  useStep(live && step === 0 && typed < EMAIL.length, 45, () => setTyped(Math.min(EMAIL.length, typed + 2)), [typed, run]);
  useStep(live && step === 0 && typed >= EMAIL.length, 500, () => setStep(1), [typed, run]);
  useStep(live && step > 0 && step < last, step === 1 ? 1500 : 1400, () => setStep(step + 1), [step, run]);
  // On the index the two ways take turns.
  useStep(live && compact === true && step === last, 2600, () => pick(way === "passkey" ? "code" : "passkey"), [step, way]);

  function pick(next: Way) {
    setWay(next);
    setStep(0);
    setTyped(0);
    setRun(run + 1);
  }

  const at = still ? last : step;
  const email = still ? EMAIL : EMAIL.slice(0, typed);
  const done = at === last;

  return (
    <SceneFrame
      innerRef={ref}
      compact={compact}
      title="Sign in · Livoform"
      label="Signing in with a passkey: the email, then Face ID, then signed in, which counts as two-factor. Or with a password and a six-digit code from an authenticator app."
    >
      {!compact && (
        <Chips
          label="How to sign in"
          value={way}
          onChange={pick}
          options={[
            { value: "passkey", label: "Passkey" },
            { value: "code", label: "Password and code" },
          ]}
        />
      )}
      <div className="lf-pk" key={`${way}-${run}`}>
        <div className="lf-pk-card">
          <b className="lf-pk-title">{done ? "Welcome back, Maya" : "Sign in to Livoform"}</b>
          <span className="lf-pk-field" data-filled={email.length > 0 || undefined}>
            {email || "you@company.com"}
            {!still && at === 0 && <i className="lf-pk-caret" aria-hidden />}
          </span>

          {way === "passkey" && !done && (
            <span className="lf-pk-btn" data-on={at >= 1 || undefined}>
              <KeyRound size={14} strokeWidth={2} aria-hidden /> Continue with a passkey
            </span>
          )}

          {way === "code" && at >= 1 && !done && (
            <span className="lf-pk-field lf-pk-pass" data-filled>
              <Lock size={13} strokeWidth={2} aria-hidden /> ••••••••••
            </span>
          )}
          {way === "code" && at >= 2 && !done && (
            <span className="lf-pk-code" aria-hidden>
              {CODE.split("").map((d, i) => (
                <i key={i} style={{ animationDelay: `${i * 0.12}s` }}>
                  {at >= 3 || still ? d : ""}
                </i>
              ))}
            </span>
          )}

          {done && (
            <ul className="lf-pk-done">
              <li>
                <Check size={13} strokeWidth={2.6} aria-hidden />
                {way === "passkey" ? "Face ID confirmed" : "Password and code confirmed"}
              </li>
              <li>
                <Check size={13} strokeWidth={2.6} aria-hidden />
                {way === "passkey" ? "A passkey counts as two-factor" : "Two-factor on"}
              </li>
              <li>
                <Check size={13} strokeWidth={2.6} aria-hidden />
                Listed in Settings → Sessions
              </li>
            </ul>
          )}
        </div>

        {way === "passkey" && at === 2 && (
          <div className="lf-pk-sheet" aria-hidden>
            <span className="lf-pk-face">
              <ScanFace size={34} strokeWidth={1.6} />
            </span>
            <b>Face ID</b>
            <span>Sign in to livoform.com</span>
          </div>
        )}
      </div>
    </SceneFrame>
  );
}
