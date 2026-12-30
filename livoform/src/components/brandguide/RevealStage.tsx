"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { NightSky } from "@/components/brand/NightSky";
import { LogoReveal, type LogoRevealHandle } from "./LogoReveal";
import { setStill, useLoop, useReducedMotion, useStill } from "./loops";
import { REVEALS, type RevealKind } from "./revealTimeline";

const GROUNDS = [
  { id: "white", label: "White" },
  { id: "ink", label: "Ink" },
  { id: "sky", label: "Night Sky" },
] as const;

/** How long the finished logo stays before the next go. */
const REST_MS = 1700;

/**
 * One reveal on a stage, with a chart of what moves when. It loops while it
 * is on screen, on a new ground each time, until somebody takes over.
 */
export function RevealStage({ kind, name }: { kind: RevealKind; name: string }) {
  const { duration, tracks } = REVEALS[kind];
  const logo = useRef<LogoRevealHandle | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const slider = useRef<HTMLInputElement | null>(null);
  const clock = useRef<HTMLSpanElement | null>(null);
  const [playing, setPlaying] = useState(false);
  // Their own Pause, slider or ground wins over the loop.
  const [held, setHeld] = useState(false);
  const [picked, setPicked] = useState(false);
  const [on, setOn] = useState(0);
  const ground = GROUNDS[on]!.id;
  const still = useStill();
  const reduced = useReducedMotion();
  const looping = useLoop(root) && !held;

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

  useEffect(() => {
    const handle = logo.current;
    if (!looping || !handle) return;
    if (playing) {
      handle.play();
      return () => handle.pause();
    }
    const t = window.setTimeout(() => {
      if (!picked) setOn((n) => (n + 1) % GROUNDS.length);
      setPlaying(true);
    }, REST_MS);
    return () => window.clearTimeout(t);
  }, [looping, playing, picked]);

  const running = looping || (reduced && playing);
  const toggle = () => {
    if (running) {
      setHeld(true);
      setPlaying(false);
      logo.current?.pause();
      return;
    }
    if (still) setStill(false);
    setHeld(false);
    setPlaying(true);
    // Asked for, so it plays once even with reduced motion on.
    logo.current?.play();
  };

  return (
    <div ref={root} className="lf-bk-reveal" data-kind={kind}>
      <div className="lf-bk-reveal-stage" data-ground={ground}>
        {ground === "sky" && <NightSky />}
        <LogoReveal ref={logo} kind={kind} className="lf-bk-reveal-logo" onFrame={onFrame} onEnd={() => setPlaying(false)} />
      </div>

      <div className="lf-bk-reveal-bar">
        <button type="button" className="lf-pill lf-pill-dark lf-pill-md" onClick={toggle}>
          {running ? <Pause size={16} strokeWidth={1.8} aria-hidden /> : <Play size={16} strokeWidth={1.8} aria-hidden />}
          {running ? "Pause" : "Play"}
          <span className="sr-only"> {name.toLowerCase()}</span>
        </button>
        <div className="lf-bk-seg" role="group" aria-label={`${name} background`}>
          {GROUNDS.map((g, i) => (
            <button key={g.id} type="button" aria-pressed={ground === g.id} onClick={() => {
                setPicked(true);
                setOn(i);
              }}>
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
              setHeld(true);
              setPlaying(false);
              logo.current?.seek(Number(e.currentTarget.value));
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
