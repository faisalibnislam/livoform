"use client";

import { useRef, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { useCycle } from "./loops";

const SITE = [
  ["What will your next form do?", "Home page"],
  ["Logic that reads like a sentence, and AI that reads the answer.", "Logic page"],
  ["What will you ask first?", "Footer"],
] as const;
const PRODUCT = [
  ["Your form is live", "After publishing"],
  ["No forms yet. Your first form is waiting to be created.", "An empty list"],
  ["The link is off. Every response is kept.", "After unpublishing"],
  ["A link needs at least three characters.", "A name that is too short"],
] as const;

function Lines({ kind, title, lines, ms }: { kind: "site" | "product"; title: string; lines: readonly (readonly [string, string])[]; ms: number }) {
  const root = useRef<HTMLDivElement | null>(null);
  const { index, pick, hold } = useCycle(root, lines.length, ms);
  const [words, where] = lines[index]!;
  return (
    <div ref={root} className="lf-bk-say" data-kind={kind} {...hold}>
      {kind === "site" && <NightSky />}
      <h3>{title}</h3>
      <p key={index} className="lf-bk-say-words">
        {kind === "product" && (
          <i aria-hidden>
            <Check size={18} strokeWidth={2.4} />
          </i>
        )}
        <span>
          {words.split(" ").map((w, i) => (
            <span key={i} style={{ "--i": i } as CSSProperties}>
              {w}{" "}
            </span>
          ))}
        </span>
      </p>
      <div className="lf-bk-say-foot">
        <span>{where}</span>
        <Dots count={lines.length} on={index} pick={pick} label={(i) => lines[i]![0]} />
      </div>
    </div>
  );
}

/** One dot per step; the open one stretches into the logo's line. */
export function Dots({ count, on, pick, label }: { count: number; on: number; pick: (i: number) => void; label: (i: number) => string }) {
  return (
    <span className="lf-bk-dots">
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" aria-label={`Show: ${label(i)}`} aria-pressed={i === on} onClick={() => pick(i)} />
      ))}
    </span>
  );
}

export function Voices() {
  return (
    <div className="lf-bk-says">
      <Lines kind="site" title="On the website" lines={SITE} ms={4200} />
      <Lines kind="product" title="In the product" lines={PRODUCT} ms={3400} />
    </div>
  );
}
