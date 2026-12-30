"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Star } from "lucide-react";
import type { SkyPeriod } from "@/components/brand/AppSky";
import { LivoformAiMark } from "@/components/brand/LivoformAiMark";
import { Logo } from "@/components/brand/Logo";
import { FlatSky } from "./FlatSky";
import { useCycle } from "./loops";

const HOURS = ["morning", "afternoon", "evening"] as const satisfies readonly SkyPeriod[];
const at = (i: number) => ({ "--i": i }) as CSSProperties;

/** A flat sky for the time of day, fading into the next. Only the one that shows and the one it covers are on the page. */
function LiveSky({ hour }: { hour: number }) {
  const [shown, setShown] = useState({ on: hour, was: -1 });
  if (shown.on !== hour) setShown({ on: hour, was: shown.on });
  return (
    <div className="lf-bk-live" data-hour={HOURS[hour]} aria-hidden>
      {HOURS.map((h, i) =>
        i === shown.on || i === shown.was ? (
          <div key={h} className="lf-bk-layer" data-state={i === shown.on ? "on" : "was"}>
            <FlatSky hour={h} seed={3} />
          </div>
        ) : null,
      )}
    </div>
  );
}

/** `ink` is for the light grounds. Each post has its own ground in the stylesheet; `sky` goes behind the words. */
function Post({ id, label, ink, sky, children }: { id: string; label: string; ink?: boolean; sky?: ReactNode; children?: ReactNode }) {
  return (
    <li className="lf-bk-post" data-post={id}>
      {sky}
      <span className="sr-only">{label}</span>
      <div aria-hidden>
        <span className="lf-bk-post-sign">
          <Logo size={20} tone={ink ? undefined : "inverse"} style={{ width: "100%", height: "auto" }} />
        </span>
        {children}
      </div>
    </li>
  );
}

const STEPS = ["Build.", "Publish.", "Read.", "Act."];

/** Six square posts and a story, no two alike. The question, the stars and the shirt stay still. */
export function SocialPosts() {
  const root = useRef<HTMLUListElement | null>(null);
  const step = useCycle(root, STEPS.length, 1300);
  const day = useCycle(root, HOURS.length, 4200);
  const hour = HOURS[day.index]!;
  return (
    <ul ref={root} className="lf-bk-posts">
      <Post id="question" ink label="Post: What will you ask first?">
        <p>What will you ask first?</p>
        <span className="lf-bk-post-field" />
      </Post>
      <Post id="ai" label="Post: Describe it. Livoform AI builds it.">
        <p>Describe it. Livoform AI builds it.</p>
        <span className="lf-bk-post-face">
          <LivoformAiMark size={150} lively mood={step.index === 3 ? "done" : "idle"} />
        </span>
      </Post>
      <Post id="shirt" ink label="Post: a T-shirt reading Forms people actually finish." />
      <Post id="sky" label="Post: Good morning, good afternoon, good evening." sky={<LiveSky hour={day.index} />}>
        <p key={hour}>Good {hour}.</p>
      </Post>
      <Post id="stars" ink label="Post: Ask one good question.">
        <span className="lf-bk-post-stars">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} strokeWidth={1.6} />
          ))}
        </span>
        <p>Ask one good question.</p>
      </Post>
      <Post id="steps" label="Post: Build. Publish. Read. Act.">
        <p>
          {STEPS.map((s, i) => (
            <span key={s} data-on={i === step.index || undefined}>
              {s}
            </span>
          ))}
        </p>
      </Post>
      <Post id="story" label="Story: What will your next form do? Build a form." sky={<FlatSky hour="evening" seed={4} />}>
        <p>What will your next form do?</p>
        {["Name", "Email", "Rating"].map((f, i) => (
          <span key={f} className="lf-bk-post-row" style={at(i)}>
            {f}
          </span>
        ))}
        <span className="lf-bk-post-cta">
          Build a form <ArrowRight strokeWidth={2} />
        </span>
      </Post>
    </ul>
  );
}
