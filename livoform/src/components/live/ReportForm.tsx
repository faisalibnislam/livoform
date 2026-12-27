"use client";

import { DialogBox } from "@/components/ui/DialogBox";
import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { Flag, X } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { who } from "./visitor";
import { tr, type Key, type Lang } from "./i18n";
import { solve } from "./puzzle";

/**
 * "Report this form": a quiet link in the corner of every live form, for
 * anyone who thinks it is phishing, a scam or harmful. The report goes to
 * Livoform's staff (publicForm.report, the console's moderation queue), not to
 * the form's owner. It passes the same small puzzle as a submission.
 */

const REASONS = [
  { value: "phishing", key: "reportPhishing" },
  { value: "scam", key: "reportScam" },
  { value: "harmful", key: "reportHarmful" },
  { value: "other", key: "reportOther" },
] as const;
type Reason = (typeof REASONS)[number]["value"];

/** In the form's own language (live/i18n.ts). */
export function ReportForm({ formId, lang }: { formId: Id<"forms">; lang: Lang }) {
  const t = (key: Key) => tr(lang, key);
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
      const p = await getPuzzle({ formId, ...who() });
      if (!(await solvePuzzle({ id: p.id, nonce: await solve(p.challenge, p.bits) }))) throw new Error("puzzle");
      setState(await report({ formId, reason, detail: detail || undefined, contact: contact || undefined, pass: p.id, ...who() }));
    } catch {
      setState("error");
    }
  };

  return (
    <>
      <button type="button" className="lf-live-report" onClick={() => setOpen(true)}>
        <Flag size={12} strokeWidth={2} aria-hidden />
        {t("reportLink")}
      </button>
      {open && (
        <div className="lf-live-report-scrim" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <DialogBox className="lf-live-report-box" aria-labelledby="lf-report-title">
            <div className="lf-live-report-head">
              <h2 id="lf-report-title">{t("reportTitle")}</h2>
              <button type="button" aria-label={t("close")} onClick={() => setOpen(false)}>
                <X size={18} strokeWidth={1.8} aria-hidden />
              </button>
            </div>
            {state === "sent" ? (
              <p>{t("reportSent")}</p>
            ) : state === "slow" ? (
              <p>{t("reportAlready")}</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send();
                }}
              >
                <fieldset>
                  <legend>{t("reportWhat")}</legend>
                  {REASONS.map((r) => (
                    <label key={r.value}>
                      <input type="radio" id={`lf-report-${r.value}`} name="lf-report-reason" checked={reason === r.value} onChange={() => setReason(r.value)} />
                      {t(r.key)}
                    </label>
                  ))}
                </fieldset>
                <label htmlFor="lf-report-detail">{t("reportDetail")}</label>
                <textarea id="lf-report-detail" maxLength={1000} rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} />
                <label htmlFor="lf-report-contact">{t("reportContact")}</label>
                <input id="lf-report-contact" type="email" autoComplete="email" value={contact} onChange={(e) => setContact(e.target.value)} />
                {state === "error" && <p role="alert">{t("reportFailed")}</p>}
                <button type="submit" disabled={!reason || state === "sending"}>
                  {state === "sending" ? t("sending") : t("reportSend")}
                </button>
              </form>
            )}
          </DialogBox>
        </div>
      )}
    </>
  );
}
