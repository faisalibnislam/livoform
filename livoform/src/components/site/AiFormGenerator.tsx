"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, ChevronDown, Paperclip, Star, Upload } from "lucide-react";
import { LivoformAiMark, useAiMood } from "@/components/brand/LivoformAiMark";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/live/Turnstile";
import { keepStart } from "@/lib/pendingStart";
import { callSiteAi, useSiteAiToken, type SiteDraft } from "@/lib/siteAi";

/**
 * The free AI form generator (/ai-form-generator): a visitor describes a form,
 * Livoform AI for visitors drafts it (convex/siteAssistant.ts, the same "draft"
 * the site assistant makes, under the same limits), and the draft is shown as
 * the form would look. Building it for real is one sign-up away, with the
 * description kept through sign-up (pendingStart).
 */

const EXAMPLES = [
  "A registration form for a weekend coding workshop",
  "Customer feedback after a haircut",
  "A quote request for a house painting business",
  "Job application for a barista",
];

function Field({ q }: { q: SiteDraft["questions"][number] }) {
  switch (q.type) {
    case "long-text":
      return <span className="lf-gen-input" data-tall />;
    case "single-choice":
    case "multi-choice":
      return (
        <span className="lf-gen-options">
          {(q.options ?? ["Option 1", "Option 2"]).map((o) => (
            <span key={o} className="lf-gen-option" data-multi={q.type === "multi-choice" || undefined}>
              <i aria-hidden />
              {o}
            </span>
          ))}
        </span>
      );
    case "dropdown":
      return (
        <span className="lf-gen-input" data-icon>
          {q.options?.[0] ?? "Choose one"}
          <ChevronDown size={16} aria-hidden />
        </span>
      );
    case "rating":
      return (
        <span className="lf-gen-stars" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} size={20} strokeWidth={1.6} />
          ))}
        </span>
      );
    case "yes-no":
      return (
        <span className="lf-gen-options" data-row>
          <span className="lf-gen-option">
            <i aria-hidden />
            Yes
          </span>
          <span className="lf-gen-option">
            <i aria-hidden />
            No
          </span>
        </span>
      );
    case "date":
      return (
        <span className="lf-gen-input" data-icon>
          DD / MM / YYYY
          <Calendar size={16} aria-hidden />
        </span>
      );
    case "file":
      return (
        <span className="lf-gen-input" data-icon data-drop>
          <Upload size={16} aria-hidden />
          Drop a file or browse
          <Paperclip size={16} aria-hidden />
        </span>
      );
    default:
      return <span className="lf-gen-input" />;
  }
}

export function AiFormGenerator() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<{ form: SiteDraft; prompt: string } | null>(null);
  const [notice, setNotice] = useState("");
  const face = useAiMood();
  const { token, forget, captcha, resetCaptcha } = useSiteAiToken();

  const generate = async (described: string) => {
    const q = described.trim().slice(0, 500);
    if (!q || busy) return;
    setText(q);
    setBusy(true);
    setNotice("");
    face.thinking();
    try {
      const out = await callSiteAi({ op: "draft", token: await token(), text: q });
      if (out.refused === "expired") forget();
      if (out.draft) {
        setDraft({ form: out.draft as SiteDraft, prompt: q });
        face.replied();
      } else {
        setNotice(typeof out.message === "string" ? out.message : "That didn't go through. Try again in a moment.");
        face.failed();
      }
    } catch (e) {
      setNotice(e instanceof Error && e.message ? e.message : "That didn't go through. Try again in a moment.");
      face.failed();
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void generate(text);
  };

  const buildHref = draft ? `/signup?q=${encodeURIComponent(draft.prompt)}` : "/signup";

  return (
    <div className="lf-gen">
      {TURNSTILE_SITE_KEY && <Turnstile tokenRef={captcha} resetRef={resetCaptcha} />}
      <form className="lf-gen-ask" onSubmit={onSubmit}>
        <span className="lf-gen-mark" aria-hidden>
          <LivoformAiMark size={34} mood={face.mood} lively />
        </span>
        <label htmlFor="lf-gen-text" className="sr-only">
          Describe the form you need
        </label>
        <textarea
          id="lf-gen-text"
          value={text}
          maxLength={500}
          rows={3}
          placeholder="Describe the form you need: who fills it in, and what you want to know."
          onChange={(e) => {
            setText(e.target.value);
            face.typing();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void generate(text);
            }
          }}
        />
        <button type="submit" className="lf-pill lf-pill-dark lf-pill-md" disabled={busy || !text.trim()}>
          {busy ? "Drafting…" : "Generate form"}
          {!busy && <ArrowRight size={16} strokeWidth={1.8} aria-hidden />}
        </button>
      </form>

      {!draft && (
        <div className="lf-gen-examples">
          <span>Try one:</span>
          {EXAMPLES.map((x) => (
            <button key={x} type="button" disabled={busy} onClick={() => void generate(x)}>
              {x}
            </button>
          ))}
        </div>
      )}

      <div aria-live="polite">
        {notice && <p className="lf-gen-notice">{notice}</p>}
        {draft && (
          <div className="lf-gen-result">
            <div className="lf-gen-form">
              <h3>{draft.form.title}</h3>
              <ol>
                {draft.form.questions.map((q, i) => (
                  <li key={i}>
                    <span className="lf-gen-q">{q.title}</span>
                    <Field q={q} />
                  </li>
                ))}
              </ol>
              <span className="lf-gen-submit" aria-hidden>
                Submit
              </span>
            </div>
            <div className="lf-gen-next">
              <p>
                <b>That&rsquo;s a first draft.</b> Sign up free and your description comes with you: Livoform AI
                builds it again in your account, using one of your free monthly builds, with every question editable,
                logic, your colours and your own link. Nothing goes live until you publish.
              </p>
              <Link
                href={buildHref}
                className="lf-pill lf-pill-dark lf-pill-md"
                onClick={() => keepStart({ prompt: draft.prompt })}
              >
                Build this form free <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
              </Link>
              <button type="button" className="lf-gen-again" onClick={() => setDraft(null)}>
                Describe a different form
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
