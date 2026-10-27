"use client";

import { useCallback, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, ArrowUp } from "lucide-react";
import { AskPopover } from "@/components/app/ai/AskPopover";
import { FormkitAiMark, useAiMood } from "@/components/brand/FormkitAiMark";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/live/Turnstile";
import { keepImport } from "@/lib/pendingImport";
import { keepStart } from "@/lib/pendingStart";
import { callSiteAi, useSiteAiToken, type SiteDraft } from "@/lib/siteAi";

/**
 * Formkit AI on the marketing site and help centre, for visitors: questions
 * about Formkit, a plan to pick, how it compares, a template to start from,
 * and a form drafted to preview, each ending in sign-up with what they asked
 * for kept (pendingStart, pendingImport). The work and every limit live in
 * convex/siteAssistant.ts, reached through /api/assistant.
 */

type Action =
  | { kind: "signup"; label: string }
  | { kind: "template"; label: string; slug: string }
  | { kind: "build"; label: string; prompt: string }
  | { kind: "import"; label: string; url: string };
type Message =
  | { from: "user"; text: string }
  | { from: "fk"; text: string; links?: { label: string; href: string }[]; actions?: Action[]; draft?: SiteDraft; prompt?: string };

/** What to suggest, and the launcher's hint, for the page the visitor is on. */
function forPage(path: string): { hint: string; chips: string[] } {
  if (path.startsWith("/pricing")) return { hint: "Which plan fits me?", chips: ["Which plan fits a team of five?", "What's free forever?", "How do AI credits work?"] };
  if (path.startsWith("/compare/")) return { hint: "How is Formkit different?", chips: ["How is Formkit different?", "Can I bring my forms over?", "What does Formkit cost?"] };
  if (path.startsWith("/templates")) return { hint: "Find a template", chips: ["I need a job application form", "Something for event sign-ups", "A client intake form"] };
  if (path.startsWith("/features/") || path.startsWith("/integrations/")) return { hint: "Ask about this", chips: ["Which plan has this?", "How do I set this up?", "What else connects?"] };
  if (path.startsWith("/help")) return { hint: "Ask how to do something", chips: ["How do I take payments?", "How do I send responses to Google Sheets?", "How do I embed a form?"] };
  if (path.startsWith("/security") || path.startsWith("/privacy")) return { hint: "Ask about your data", chips: ["Where is my data stored?", "Do you train AI on my responses?", "How is spam stopped?"] };
  return { hint: "Ask about Formkit", chips: ["What can Formkit do?", "Which plan fits me?", "Draft a form for client onboarding"] };
}

export function SiteAssistant() {
  const path = usePathname() ?? "/";
  const router = useRouter();
  const page = forPage(path);
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const face = useAiMood();
  const { token, forget, captcha, resetCaptcha } = useSiteAiToken();

  const send = useCallback(
    async (question: string, op: "ask" | "draft" = "ask") => {
      const q = question.trim().slice(0, 500);
      if (!q || busy) return;
      const history = thread.slice(-6).map((m) => ({ from: m.from, text: m.text }));
      if (op === "ask") setThread((t) => [...t, { from: "user", text: q }]);
      setText("");
      setBusy(true);
      face.thinking();
      try {
        const t = await token();
        const out = await callSiteAi({ op, token: t, text: q, history, path });
        if (out.refused === "expired") forget();
        if (out.draft) {
          setThread((m) => [...m, { from: "fk", text: "Here's a first draft. Sign up free and Formkit AI builds it for real, ready to change.", draft: out.draft as SiteDraft, prompt: q }]);
        } else if (typeof out.reply === "string") {
          setThread((m) => [...m, { from: "fk", text: out.reply as string, links: out.links as { label: string; href: string }[], actions: out.actions as Action[] }]);
        } else {
          setThread((m) => [...m, { from: "fk", text: typeof out.message === "string" ? out.message : "That didn't go through. Try again in a moment." }]);
        }
        face.replied();
      } catch (e) {
        setThread((m) => [...m, { from: "fk", text: e instanceof Error && e.message ? e.message : "That didn't go through. Try again in a moment." }]);
        face.failed();
      } finally {
        setBusy(false);
      }
    },
    [busy, thread, token, forget, path, face],
  );

  const act = (a: Action) => {
    if (a.kind === "signup") router.push("/signup");
    else if (a.kind === "template") {
      keepStart({ template: a.slug });
      router.push(`/signup?template=${encodeURIComponent(a.slug)}`);
    } else if (a.kind === "import") {
      keepImport(a.url);
      router.push("/signup");
    } else void send(a.prompt, "draft");
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(text);
    }
  };

  return (
    <>
      <button type="button" className="fk-ask-launch" aria-label={`Formkit AI ${page.hint}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="fk-ask-launch-mark" aria-hidden>
          <FormkitAiMark size={36} mood={face.mood} lively />
        </span>
        <span className="fk-ask-launch-label">
          <strong>Formkit AI</strong>
{" "}
          <span>{page.hint}</span>
        </span>
      </button>
      {open && (
        <AskPopover
          title="Formkit AI"
          onClose={() => setOpen(false)}
          footer={
            <div className="fk-sa-composer">
              <textarea
                value={text}
                maxLength={500}
                rows={2}
                autoFocus
                placeholder="Ask about Formkit, or describe a form"
                aria-label="Ask Formkit AI"
                onChange={(e) => {
                  setText(e.target.value);
                  face.typing();
                }}
                onKeyDown={onKey}
              />
              <button type="button" className="fk-sa-send" aria-label="Send" disabled={busy || !text.trim()} onClick={() => void send(text)}>
                <ArrowUp size={18} strokeWidth={2} aria-hidden />
              </button>
            </div>
          }
        >
          <div className="fk-ask-drawer">
            {TURNSTILE_SITE_KEY && <Turnstile tokenRef={captcha} resetRef={resetCaptcha} />}
            <p className="fk-ask-quiet" style={{ margin: "0 0 10px" }}>
              Ask about features, plans and prices, how Formkit compares, or describe a form and I&rsquo;ll draft it.
            </p>
            {thread.length === 0 && (
              <div className="fk-ask-chips">
                {page.chips.map((c) => (
                  <button key={c} type="button" onClick={() => void send(c)}>
                    {c}
                  </button>
                ))}
              </div>
            )}
            <div className="fk-ask-thread" aria-live="polite">
              {thread.map((m, i) => (
                <div key={i} className="fk-ask-msg" data-from={m.from}>
                  {m.from === "fk" && (
                    <span className="fk-ask-mark" aria-hidden>
                      <FormkitAiMark size={26} />
                    </span>
                  )}
                  <div>
                    <p>{m.text}</p>
                    {m.from === "fk" && m.draft && (
                      <div className="fk-sa-draft">
                        <b>{m.draft.title}</b>
                        <ol>
                          {m.draft.questions.map((q, j) => (
                            <li key={j}>
                              {q.title}
                              {q.options?.length ? <small> · {q.options.join(", ")}</small> : null}
                            </li>
                          ))}
                        </ol>
                        <Link
                          className="fk-sa-action"
                          data-main="true"
                          href={`/signup?q=${encodeURIComponent(m.prompt ?? m.draft.title)}`}
                          onClick={() => keepStart({ prompt: m.prompt ?? m.draft!.title })}
                        >
                          Sign up to build it <ArrowRight size={14} strokeWidth={2} aria-hidden />
                        </Link>
                      </div>
                    )}
                    {m.from === "fk" && (m.links?.length || m.actions?.length) ? (
                      <div className="fk-sa-row">
                        {m.actions?.map((a, j) => (
                          <button key={`a${j}`} type="button" className="fk-sa-action" data-main={j === 0 || undefined} onClick={() => act(a)}>
                            {a.label}
                          </button>
                        ))}
                        {m.links?.map((l) => (
                          <Link key={l.href} className="fk-sa-link" href={l.href} onClick={() => setOpen(false)}>
                            {l.label}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="fk-ask-msg" data-from="fk">
                  <span className="fk-ask-mark" aria-hidden>
                    <FormkitAiMark size={26} />
                  </span>
                  <div>
                    <p className="fk-ask-typing" aria-label="Formkit AI is writing">
                      <span />
                      <span />
                      <span />
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </AskPopover>
      )}
    </>
  );
}
