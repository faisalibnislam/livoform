"use client";

import { useState, type ReactNode, type RefObject } from "react";
import { Send } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Face as FaceImg } from "@/components/brand/Face";
import { SceneFrame, useInView, useReducedMotion, useStep } from "../shared";

/**
 * What the integration scenes share: the people whose responses arrive, and
 * a clock that brings a response in, plays it out step by step, then waits.
 *
 * On a card (compact) responses keep arriving by themselves. On a page's hero
 * the first one arrives by itself, then "Send a test" brings the next.
 */

export const PEOPLE = [
  { name: "Priya Shah", first: "Priya", email: "priya@bloombakery.co", project: "Website", budget: "$6k", when: "March", stage: "New" },
  { name: "Tom Becker", first: "Tom", email: "tom@becker.studio", project: "Rebrand", budget: "$20k", when: "Q3", stage: "New" },
  { name: "Maya Ortiz", first: "Maya", email: "maya@ortiz.design", project: "App design", budget: "$12k", when: "June", stage: "New" },
] as const;

export type Person = (typeof PEOPLE)[number];

export function useArrivals(
  ref: RefObject<HTMLDivElement | null>,
  compact: boolean | undefined,
  { steps, tick = 450, first = 800, hold = 3000 }: { steps: number; tick?: number; first?: number; hold?: number },
) {
  const seen = useInView(ref);
  const still = useReducedMotion();
  const live = seen && !still;
  const [st, setSt] = useState({ n: 0, s: 0 });
  const busy = st.n > 0 && st.s < steps;

  useStep(live && busy, tick, () => setSt({ n: st.n, s: st.s + 1 }), [st]);
  useStep(live && !busy && (!!compact || st.n < 1), st.n === 0 ? first : hold, () => setSt({ n: st.n + 1, s: 0 }), [st]);

  const send = () => setSt({ n: st.n + 1, s: 0 });
  // Under reduced motion, the first response has already arrived, in full.
  const n = still ? 1 : st.n;
  const s = still ? steps : st.s;
  const who = PEOPLE[(Math.max(n, 1) - 1) % PEOPLE.length]!;
  return { n, s, busy: !still && busy, who, send };
}

/** The window an integration scene sits in, with "Send a test" on the page's hero. */
export function AppFrame({
  innerRef,
  compact,
  title,
  label,
  busy,
  onSend,
  children,
}: {
  innerRef: RefObject<HTMLDivElement | null>;
  compact?: boolean;
  title: string;
  label: string;
  busy: boolean;
  onSend: () => void;
  children: ReactNode;
}) {
  return (
    <SceneFrame
      innerRef={innerRef}
      compact={compact}
      title={title}
      label={label}
      right={
        !compact && (
          <button type="button" className="lf-sc-btn" onClick={onSend} disabled={busy}>
            <Send size={13} strokeWidth={2} aria-hidden /> Send a test
          </button>
        )
      }
    >
      {children}
    </SceneFrame>
  );
}

/** Livoform's mark on a dark tile: the app's avatar in chat tools. */
export function LivoformAvatar({ size = 32, radius = 8 }: { size?: number; radius?: number }) {
  return (
    <span className="lf-igs-fk" style={{ width: size, height: size, borderRadius: radius }} aria-hidden>
      <Logo wordmark={false} tone="inverse" size={Math.round(size * 0.42)} />
    </span>
  );
}

/** A small round photo of a demo person. */
export function Avatar({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <span className="lf-igs-av" style={{ width: size, height: size }}>
      <FaceImg name={name} />
    </span>
  );
}
