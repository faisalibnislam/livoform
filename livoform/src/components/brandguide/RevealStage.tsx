"use client";

import { useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { LogoReveal, type LogoRevealHandle } from "./LogoReveal";
import { REVEALS, type RevealKind } from "./revealTimeline";

const GROUNDS = [
  { id: "white", label: "White" },
  { id: "ink", label: "Ink" },
  { id: "sky", label: "Night Sky" },
] as const;

/** One reveal on a stage, with its controls and a chart of what moves when. */
export function RevealStage({ kind, name }: { kind: RevealKind; name: string }) {
  const { duration, tracks } = REVEALS[kind];
  const logo = useRef<LogoRevealHandle | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const slider = useRef<HTMLInputElement | null>(null);
  const clock = useRef<HTMLSpanElement | null>(null);
  const [state, setState] = useState<"rest" | "playing" | "paused">("rest");
  const [ground, setGround] = useState<(typeof GROUNDS)[number]["id"]>("white");

  // Written straight to the page: a React render per frame would be wasted work.
  const onFrame = (ms: number) => {
    const t = Math.round(ms);
    root.current?.style.setProperty("--at", String(ms / duration));
    if (slider.current) {
      slider.current.value = String(t);
      slider.current.setAttribute("aria-valuetext", `${t} of ${duration} milliseconds`);
    }
    if (clock.current) clock.current.textContent = `${(ms / 1000).toFixed(2)} s`;
  };

  const play = () => {
    setState("playing");
    logo.current?.play();
  };
  const pause = () => {
    setState("paused");
    logo.current?.pause();
  };
  const replay = () => {
    logo.current?.seek(0);
    play();
  };

  return (
    <div ref={root} className="lf-bk-reveal" data-kind={kind}>
      <div className="lf-bk-reveal-stage" data-ground={ground}>
        {ground === "sky" && <NightSky />}
        <LogoReveal ref={logo} kind={kind} className="lf-bk-reveal-logo" onFrame={onFrame} onEnd={() => setState("rest")} />
      </div>

      <div className="lf-bk-reveal-bar">
        <div className="lf-bk-reveal-buttons" role="group" aria-label={`${name} controls`}>
          {/* aria-disabled, not disabled: a button that vanishes from the tab order mid-press loses the keyboard's place. */}
          <button
            type="button"
            className="lf-pill lf-pill-dark lf-pill-md"
            aria-disabled={state === "playing"}
            onClick={() => state !== "playing" && play()}
          >
            <Play size={16} strokeWidth={1.8} aria-hidden /> Play
          </button>
          <button
            type="button"
            className="lf-pill lf-bk-soft lf-pill-md"
            aria-disabled={state !== "playing"}
            onClick={() => state === "playing" && pause()}
          >
            <Pause size={16} strokeWidth={1.8} aria-hidden /> Pause
          </button>
          <button type="button" className="lf-pill lf-bk-soft lf-pill-md" onClick={replay}>
            <RotateCcw size={16} strokeWidth={1.8} aria-hidden /> Replay
          </button>
        </div>
        <div className="lf-bk-seg" role="group" aria-label={`${name} background`}>
          {GROUNDS.map((g) => (
            <button key={g.id} type="button" aria-pressed={ground === g.id} onClick={() => setGround(g.id)}>
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div className="lf-bk-tracks">
        <div className="lf-bk-track">
          <span ref={clock}>{(duration / 1000).toFixed(2)} s</span>
          <input
            ref={slider}
            type="range"
            min={0}
            max={duration}
            step={10}
            defaultValue={duration}
            aria-label={`${name}, position`}
            aria-valuetext={`${duration} of ${duration} milliseconds`}
            onChange={(e) => {
              const ms = Number(e.currentTarget.value);
              setState(ms >= duration ? "rest" : "paused");
              logo.current?.seek(ms);
            }}
          />
        </div>
        {tracks.map((t) => (
          <div key={t.part} className="lf-bk-track">
            <span>{t.label}</span>
            <span className="lf-bk-lane">
              <span
                className="lf-bk-lane-bar"
                style={{ left: `${(t.start / duration) * 100}%`, width: `${((t.end - t.start) / duration) * 100}%` }}
              />
              <span className="sr-only">
                {t.start} to {t.end} ms
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
