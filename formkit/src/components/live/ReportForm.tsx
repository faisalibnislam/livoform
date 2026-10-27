"use client";

import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { Flag, X } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { solve } from "./puzzle";

/**
 * "Report this form": a quiet link in the corner of every live form, for
 * anyone who thinks it is phishing, a scam or harmful. The report goes to
 * Formkit's staff (publicForm.report, the console's moderation queue), not to
 * the form's owner. It passes the same small puzzle as a submission.
 */

const REASONS = [
  { value: "phishing", label: "It's phishing, or asks for passwords or card details" },
  { value: "scam", label: "It's spam or a scam" },
  { value: "harmful", label: "It's illegal or harmful" },
  { value: "other", label: "Something else" },
] as const;
type Reason = (typeof REASONS)[number]["value"];

export function ReportForm({ formId, deviceId }: { formId: Id<"forms">; deviceId: () => string | undefined }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | null>(null);
  const [detail, setDetail] = useState("");
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "slow" | "error">("idle");
  const getPuzzle = useMutation(api.publicForm.puzzle);
  const solvePuzzle = useMutation(api.publicForm.solvePuzzle);
  const report = useMutation(api.publicForm.report);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const send = async () => {
    if (!reason) return;
    setState("sending");
    try {
      const p = await getPuzzle({ formId, deviceId: deviceId() });
      if (!(await solvePuzzle({ id: p.id, nonce: await solve(p.challenge, p.bits) }))) throw new Error("puzzle");
      setState(await report({ formId, reason, detail: detail || undefined, contact: contact || undefined, pass: p.id, deviceId: deviceId() }));
    } catch {
      setState("error");
    }
  };

  return (
    <>
      <button type="button" className="fk-live-report" onClick={() => setOpen(true)}>
        <Flag size={12} strokeWidth={2} aria-hidden />
        Report this form
      </button>
      {open && (
        <div className="fk-live-report-scrim" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="fk-live-report-box" role="dialog" aria-modal="true" aria-labelledby="fk-report-title">
            <div className="fk-live-report-head">
              <h2 id="fk-report-title">Report this form to Formkit</h2>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)}>
                <X size={18} strokeWidth={1.8} aria-hidden />
              </button>
            </div>
            {state === "sent" ? (
              <p>Thank you. Formkit&rsquo;s team will look at this form. The person who made it isn&rsquo;t told who reported it.</p>
            ) : state === "slow" ? (
              <p>Thanks, Formkit already has reports about this form, so there&rsquo;s nothing more to send for now.</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send();
                }}
              >
                <fieldset>
                  <legend>What&rsquo;s wrong with it?</legend>
                  {REASONS.map((r) => (
                    <label key={r.value}>
                      <input type="radio" id={`fk-report-${r.value}`} name="fk-report-reason" checked={reason === r.value} onChange={() => setReason(r.value)} />
                      {r.label}
                    </label>
                  ))}
                </fieldset>
                <label htmlFor="fk-report-detail">Anything else we should know (optional)</label>
                <textarea id="fk-report-detail" maxLength={1000} rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} />
                <label htmlFor="fk-report-contact">Your email, if we may follow up (optional)</label>
                <input id="fk-report-contact" type="email" autoComplete="email" value={contact} onChange={(e) => setContact(e.target.value)} />
                {state === "error" && <p role="alert">That didn&rsquo;t send. Check your connection and try again.</p>}
                <button type="submit" disabled={!reason || state === "sending"}>
                  {state === "sending" ? "Sending…" : "Send report"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
