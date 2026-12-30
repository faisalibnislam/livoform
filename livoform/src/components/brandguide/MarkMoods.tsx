"use client";

import { useRef, type CSSProperties } from "react";
import { ArrowUp } from "lucide-react";
import { LivoformAiMark, type AiMood } from "@/components/brand/LivoformAiMark";
import { useCycle } from "./loops";

/** One short chat, as the mark sees it: what it does at each step, and for how long. */
const STEPS: { mood: AiMood; label: string; when: string; hold: number }[] = [
  { mood: "typing", label: "Typing", when: "It looks down at what you write.", hold: 3000 },
  { mood: "thinking", label: "Thinking", when: "Its eyes spin.", hold: 2800 },
  { mood: "replied", label: "Replied", when: "One soft bounce.", hold: 2200 },
  { mood: "done", label: "Done", when: "A grin and a wink.", hold: 2200 },
  { mood: "error", label: "Error", when: "Its eyes drop, and it shakes.", hold: 2200 },
  { mood: "idle", label: "Idle", when: "A blink or a glance, now and then.", hold: 2600 },
];
const ASK = "Add a question about budget";

/** Livoform AI's own mark, going through its moods with the chat that causes them. */
export function MarkMoods() {
  const root = useRef<HTMLDivElement | null>(null);
  const { index, pick, hold } = useCycle(root, STEPS.length, STEPS.map((s) => s.hold));
  const { mood, when } = STEPS[index]!;
  const sent = mood !== "typing" && mood !== "idle";
  return (
    <div ref={root} className="lf-bk-moods" {...hold}>
      <div className="lf-bk-moods-stage">
        <div className="lf-bk-moods-face">
          <LivoformAiMark size={220} mood={mood} lively />
          <p key={mood}>{when}</p>
        </div>
        <div className="lf-bk-chat" aria-hidden>
          <div className="lf-bk-chat-log">
            {sent && <p data-from="you">{ASK}</p>}
            {mood === "thinking" && (
              <p data-from="ai" data-wait>
                <i />
                <i />
                <i />
              </p>
            )}
            {(mood === "replied" || mood === "done") && <p data-from="ai">Added, right after the project type.</p>}
            {mood === "done" && <p data-from="ai">Your form is live.</p>}
            {mood === "error" && (
              <p data-from="ai" data-error>
                That did not go through. Try again.
              </p>
            )}
          </div>
          <div className="lf-bk-chat-box">
            {mood === "typing" ? (
              <span className="lf-bk-chat-typed">
                {ASK.split("").map((c, i) => (
                  <span key={i} style={{ "--i": i } as CSSProperties}>
                    {c}
                  </span>
                ))}
              </span>
            ) : (
              <span>Ask Livoform AI</span>
            )}
            <i>
              <ArrowUp size={16} strokeWidth={2.2} />
            </i>
          </div>
        </div>
      </div>
      <div className="lf-bk-chips" role="group" aria-label="Livoform AI moods">
        {STEPS.map((s, i) => (
          <button key={s.mood} type="button" aria-pressed={i === index} onClick={() => pick(i)}>
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
