"use client";

import { useEffect, useRef, useState } from "react";
import { LivoformAiMark, type AiMood } from "@/components/brand/LivoformAiMark";

/** When each mood shows in the product, and how long to hold it here. */
const MOODS: { mood: AiMood; label: string; when: string; hold: number }[] = [
  { mood: "typing", label: "Typing", when: "You are writing. It looks down at the box and blinks slowly.", hold: 3000 },
  { mood: "thinking", label: "Thinking", when: "Your question is out. The eyes turn once every 1.4 seconds.", hold: 2800 },
  { mood: "replied", label: "Replied", when: "An answer arrived. One soft bounce, 0.8 seconds.", hold: 1400 },
  { mood: "done", label: "Done", when: "Something is finished. A grin and a wink.", hold: 1400 },
  { mood: "error", label: "Error", when: "It did not work. The eyes drop and it shakes for 0.45 seconds.", hold: 1300 },
];

/** Livoform AI's own mark, with the moods its launcher uses. */
export function MarkMoods() {
  const [now, setNow] = useState<AiMood>("idle");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <div className="lf-bk-moods">
      <div className="lf-bk-moods-stage">
        <LivoformAiMark size={148} mood={now} />
      </div>
      <ul className="lf-bk-moods-list">
        {MOODS.map((m) => (
          <li key={m.mood} data-on={now === m.mood || undefined}>
            <button
              type="button"
              className="lf-pill lf-bk-soft"
              onClick={() => {
                window.clearTimeout(timer.current);
                setNow(m.mood);
                timer.current = window.setTimeout(() => setNow("idle"), m.hold);
              }}
            >
              {m.label}
            </button>
            <p>{m.when}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
