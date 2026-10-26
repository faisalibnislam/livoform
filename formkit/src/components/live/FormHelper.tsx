"use client";

import { useState, type KeyboardEvent } from "react";
import { useAction } from "convex/react";
import { ArrowUp } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { IconButton, Textarea } from "@/components/ui";
import { AskPopover } from "@/components/app/ai/AskPopover";
import { FormkitAiMark, useAiMood } from "@/components/brand/FormkitAiMark";

type Message = { from: "user" | "fk"; text: string };

/**
 * Pro: Formkit AI on a live form, for the people answering it. It explains
 * the form and never answers for them (convex/formHelper.ts). Shown only
 * when the owner has switched it on; the conversation lasts as long as the
 * page does.
 */
export function FormHelper({ formId, deviceId }: { formId: Id<"forms">; deviceId: () => string | undefined }) {
  const ask = useAction(api.formHelper.ask);
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const face = useAiMood();

  async function send() {
    const question = text.trim();
    if (!question || busy) return;
    const history = thread.slice(-8);
    setThread((t) => [...t, { from: "user", text: question }]);
    setText("");
    setBusy(true);
    face.thinking();
    try {
      const reply = await ask({ formId, question, history, deviceId: deviceId() });
      setThread((t) => [...t, { from: "fk", text: reply }]);
      face.replied();
    } catch {
      setThread((t) => [...t, { from: "fk", text: "That did not go through. The form itself works as usual." }]);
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
        className="fk-ask-launch"
        aria-label="Formkit AI Ask about this form"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="fk-ask-launch-mark" aria-hidden>
          <FormkitAiMark size={36} mood={face.mood} lively />
        </span>
        <span className="fk-ask-launch-label">
          <strong>Formkit AI</strong>
{" "}
          <span>Ask about this form</span>
        </span>
      </button>
      {open && (
        <AskPopover
          title="Formkit AI"
          onClose={() => setOpen(false)}
          footer={
            <div className="fk-ask-composer">
              <Textarea
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  face.typing();
                }}
                onKeyDown={onKey}
                placeholder="What would you like to know?"
                aria-label="Ask Formkit AI about this form"
                rows={2}
                autoFocus
              />
              <IconButton label="Send" onClick={() => void send()} disabled={busy || !text.trim()}>
                <ArrowUp size={18} strokeWidth={1.8} aria-hidden />
              </IconButton>
            </div>
          }
        >
          <div className="fk-ask-drawer">
            <p className="fk-ask-quiet" style={{ margin: 0 }}>
              Ask what a question means or what happens after you send it. Your answers are always your own: I never fill
              anything in.
            </p>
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
