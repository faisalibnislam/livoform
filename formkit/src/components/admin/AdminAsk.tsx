"use client";

import { useState, type KeyboardEvent } from "react";
import { useAction } from "convex/react";
import { ArrowUp } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { IconButton, Textarea } from "@/components/ui";
import { AskPopover } from "@/components/app/ai/AskPopover";
import { LivoformAiMark, useAiMood } from "@/components/brand/LivoformAiMark";

type Message = { from: "user" | "fk"; text: string };

/**
 * Livoform AI in the admin console: the same launcher as the app, reading the
 * section that is open. Staff only, read-only, and every question audited
 * (convex/adminAsk.ts). The conversation lasts as long as the page does.
 */
export function AdminAsk({ section }: { section: string }) {
  const ask = useAction(api.adminAsk.ask);
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const face = useAiMood();

  async function send() {
    const question = text.trim();
    if (!question || busy) return;
    const page = (document.querySelector(".lf-admin-main") as HTMLElement | null)?.innerText ?? "";
    const history = thread.slice(-12);
    setThread((t) => [...t, { from: "user", text: question }]);
    setText("");
    setBusy(true);
    face.thinking();
    try {
      const reply = await ask({ text: question, section, page, history });
      setThread((t) => [...t, { from: "fk", text: reply }]);
      face.replied();
    } catch (e) {
      const message = e instanceof Error ? e.message.replace(/^[\s\S]*Uncaught Error:\s*/, "").split("\n")[0] : "";
      setThread((t) => [...t, { from: "fk", text: message || "That did not go through. Try again in a moment." }]);
      face.failed();
    } finally {
      setBusy(false);
    }
  }

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  return (
    <>
      <button
        type="button"
        className="lf-ask-launch"
        aria-label="Livoform AI Ask about this page"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="lf-ask-launch-mark" aria-hidden>
          <LivoformAiMark size={36} mood={face.mood} lively />
        </span>
        <span className="lf-ask-launch-label">
          <strong>Livoform AI</strong>
{" "}
          <span>Ask about this page</span>
        </span>
      </button>
      {open && (
        <AskPopover
          title="Livoform AI"
          onClose={() => setOpen(false)}
          footer={
            <div className="lf-ask-composer">
              <Textarea
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  face.typing();
                }}
                onKeyDown={onKey}
                placeholder="Ask about this page"
                aria-label="Ask Livoform AI about this page"
                rows={2}
                autoFocus
              />
              <IconButton label="Send" onClick={() => void send()} disabled={busy || !text.trim()}>
                <ArrowUp size={18} strokeWidth={1.8} aria-hidden />
              </IconButton>
            </div>
          }
        >
          <div className="lf-ask-drawer">
            <p className="lf-ask-quiet" style={{ margin: 0 }}>
              I can read this page and answer about it. I change nothing, and your questions are kept in the audit log.
            </p>
            <div className="lf-ask-thread" aria-live="polite">
              {thread.map((m, i) => (
                <div key={i} className="lf-ask-msg" data-from={m.from}>
                  {m.from === "fk" && (
                    <span className="lf-ask-mark" aria-hidden>
                      <LivoformAiMark size={26} />
                    </span>
                  )}
                  <div>
                    <p>{m.text}</p>
                  </div>
                </div>
              ))}
              {busy && (
                <div className="lf-ask-msg" data-from="fk">
                  <span className="lf-ask-mark" aria-hidden>
                    <LivoformAiMark size={26} />
                  </span>
                  <div>
                    <p className="lf-ask-typing" aria-label="Livoform AI is writing">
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
