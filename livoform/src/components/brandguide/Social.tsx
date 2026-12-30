"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Check, Shuffle, Star } from "lucide-react";
import { AppSky, type SkyPeriod } from "@/components/brand/AppSky";
import { LivoformAiMark } from "@/components/brand/LivoformAiMark";
import { Logo } from "@/components/brand/Logo";
import { useCycle, useShuffle } from "./loops";

const HOURS = ["morning", "afternoon", "evening"] as const satisfies readonly SkyPeriod[];
const at = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * One of the product's skies, with comets, fading into the next when it
 * changes. Only the sky that shows and the one it covers are on the page.
 */
function LiveSky({ hour, seed }: { hour: number; seed: number }) {
  const [shown, setShown] = useState({ on: hour, was: -1 });
  if (shown.on !== hour) setShown({ on: hour, was: shown.on });
  return (
    <div className="lf-bk-live" data-hour={HOURS[hour]} aria-hidden>
      {HOURS.map((h, i) =>
        i === shown.on || i === shown.was ? (
          <div key={h} className="lf-bk-layer" data-state={i === shown.on ? "on" : "was"}>
            <AppSky period={h} />
          </div>
        ) : null,
      )}
      <i className="lf-bk-live-shade" />
      <i className="lf-bk-comet" style={at(seed)} />
      <i className="lf-bk-comet" style={at(seed + 4.5)} />
    </div>
  );
}

/** Parts of a form, floating over the sky as they do on the home page. */
function Floaters({ show }: { show: readonly ("switch" | "stars" | "field" | "choice")[] }) {
  return show.map((f, i) => (
    <span key={f} className="lf-bk-floater" data-floater={f} style={at(i)} aria-hidden>
      {f === "switch" && <i />}
      {f === "stars" && [0, 1, 2].map((s) => <Star key={s} strokeWidth={1.8} style={at(s)} />)}
      {f === "field" && <i />}
      {f === "choice" && (
        <>
          <Check strokeWidth={3} />
          <i />
        </>
      )}
    </span>
  ));
}

function Post({ id, label, hour, seed, children }: { id: string; label: string; hour: number; seed: number; children: ReactNode }) {
  return (
    <li className="lf-bk-post" data-post={id}>
      <LiveSky hour={hour} seed={seed} />
      <span className="sr-only">{label}</span>
      <div aria-hidden>
        <span className="lf-bk-post-sign">
          <Logo size={20} tone="inverse" style={{ width: "100%", height: "auto" }} />
        </span>
        {children}
      </div>
    </li>
  );
}

const STEPS = ["Build.", "Publish.", "Read.", "Act."];

/** Six square posts and a story, drawn in code at any size, each under its own sky. */
export function SocialPosts() {
  const root = useRef<HTMLUListElement | null>(null);
  const { hours, running } = useShuffle(root, [2, 1, 0, 0, 1, 2, 2], HOURS.length, 3600);
  const step = useCycle(root, STEPS.length, 1300);
  return (
    <ul ref={root} className="lf-bk-posts" data-away={!running || undefined}>
      <Post id="question" hour={hours[0]!} seed={0} label="Post: What will you ask first?">
        <p>What will you ask first?</p>
        <span className="lf-bk-post-field" />
      </Post>
      <Post id="stars" hour={hours[1]!} seed={2} label="Post: Ask one good question.">
        <p>Ask one good question.</p>
        <span className="lf-bk-post-stars">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} strokeWidth={1.6} style={at(i)} />
          ))}
        </span>
      </Post>
      <Post id="ai" hour={hours[2]!} seed={5} label="Post: Describe it. Livoform AI builds it.">
        <p>Describe it. Livoform AI builds it.</p>
        <span className="lf-bk-post-face">
          <LivoformAiMark size={150} lively mood={step.index === 3 ? "done" : "idle"} />
        </span>
      </Post>
      <Post id="sky" hour={hours[3]!} seed={3} label="Post: Good morning, good afternoon, good evening.">
        <p key={hours[3]}>Good {HOURS[hours[3]!]}.</p>
      </Post>
      <Post id="steps" hour={hours[4]!} seed={1} label="Post: Build. Publish. Read. Act.">
        <p>
          {STEPS.map((s, i) => (
            <span key={s} data-on={i === step.index || undefined}>
              {s}
            </span>
          ))}
        </p>
      </Post>
      <Post id="line" hour={hours[5]!} seed={6} label="Post: Forms people actually finish.">
        <p>
          Forms people actually{" "}
          <span className="lf-bk-post-finish">
            <i>
              <Check strokeWidth={3} />
            </i>
            finish
          </span>
        </p>
      </Post>
      <Post id="story" hour={hours[6]!} seed={4} label="Story: What will your next form do? Build a form.">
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

const ADS = [
  { id: "leader", words: "Forms people actually finish", floaters: [] },
  { id: "rect", words: "What will you ask first?", floaters: ["switch"] },
  { id: "link", words: "Describe it and Livoform builds it.", floaters: ["field", "stars", "switch"] },
  { id: "half", words: "What will your next form do?", floaters: ["stars", "choice"] },
] as const;

/** Four standard ad sizes at their true proportions, each under a sky of its own. */
export function Ads() {
  const root = useRef<HTMLDivElement | null>(null);
  const { hours, running, set, shuffle, hold } = useShuffle(root, [2, 0, 1, 2], HOURS.length, 4200);
  return (
    <div ref={root} data-away={!running || undefined} {...hold}>
      <ul className="lf-bk-ads">
        {ADS.map((ad, i) => (
          <li key={ad.id} data-ad={ad.id}>
            <LiveSky hour={hours[i]!} seed={i * 2} />
            <Floaters show={ad.floaters} />
            <div className="lf-bk-ad">
              <Logo size={20} tone="inverse" />
              <p>{ad.words}</p>
              <span>
                Build a form <ArrowRight strokeWidth={2} aria-hidden />
              </span>
            </div>
          </li>
        ))}
      </ul>
      <div className="lf-bk-chips" role="group" aria-label="Sky behind the ads">
        <button type="button" onClick={shuffle}>
          <Shuffle size={15} strokeWidth={1.8} aria-hidden /> Shuffle
        </button>
        {HOURS.map((h, i) => (
          <button key={h} type="button" aria-pressed={hours.every((x) => x === i)} onClick={() => set(i)}>
            {h[0]!.toUpperCase() + h.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
}
