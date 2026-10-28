"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

/** What Livoform AI is doing, as its launcher shows it (styles in app.css, .lf-mark). */
export type AiMood = "idle" | "typing" | "thinking" | "replied" | "done" | "error";

/**
 * A launcher's mood for a simple chat: `typing()` as the box is written in,
 * `thinking()` while a question is out, then `replied()` or `failed()`,
 * each held a moment before it is idle again.
 */
export function useAiMood() {
  const [mood, setMood] = useState<AiMood>("idle");
  const timer = useRef<number | null>(null);
  const busy = useRef(false);
  const set = useCallback((m: AiMood, holdMs = 0) => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = holdMs ? window.setTimeout(() => setMood("idle"), holdMs) : null;
    setMood(m);
  }, []);
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);
  return {
    mood,
    typing: useCallback(() => {
      if (!busy.current) set("typing", 1500);
    }, [set]),
    thinking: useCallback(() => {
      busy.current = true;
      set("thinking");
    }, [set]),
    replied: useCallback(() => {
      busy.current = false;
      set("replied", 1400);
    }, [set]),
    failed: useCallback(() => {
      busy.current = false;
      set("error", 1300);
    }, [set]),
  };
}

/** Little things it does now and then while idle. */
const IDLE = ["blink", "blink", "glance", "twinkle"] as const;

/**
 * Livoform AI's own mark: sparkle eyes and a smile in the green-to-blue circle.
 * Wherever the assistant itself appears; other AI features keep the plain
 * sparkle. Ids are made per use, so several on one page never share a
 * gradient, clip or filter.
 *
 * On the launcher it is alive: `mood` follows the conversation (it looks at
 * what you type, its eyes spin while it thinks, it bounces with an answer,
 * grins and winks when something is done, and drops its eyes at an error),
 * and `lively` lets it blink, glance and twinkle now and then while idle.
 */
export function LivoformAiMark({ size = 20, mood = "idle", lively = false }: { size?: number; mood?: AiMood; lively?: boolean }) {
  const id = useId().replace(/:/g, "");
  const [idle, setIdle] = useState<(typeof IDLE)[number] | null>(null);
  useEffect(() => {
    if (!lively || mood !== "idle") return;
    let t: number;
    const next = () => {
      t = window.setTimeout(() => {
        setIdle(IDLE[Math.floor(Math.random() * IDLE.length)]!);
        t = window.setTimeout(() => {
          setIdle(null);
          next();
        }, 1300);
      }, 3500 + Math.random() * 4500);
    };
    next();
    return () => {
      window.clearTimeout(t);
      setIdle(null);
    };
  }, [lively, mood]);
  const fill = `${id}-fill`;
  const clip = `${id}-clip`;
  const inner = `${id}-inner`;
  const glowRight = `${id}-glow-r`;
  const glowLeft = `${id}-glow-l`;
  const glowSmile = `${id}-glow-s`;
  const glow = (key: string, box: { x: number; y: number; width: number; height: number }, opacity: number) => (
    <filter id={key} {...box} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="43.6669" />
      <feColorMatrix type="matrix" values={`0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 ${opacity} 0`} />
      <feBlend mode="normal" in="SourceGraphic" />
    </filter>
  );
  return (
    <svg
      className="lf-mark"
      data-mood={mood === "idle" ? undefined : mood}
      data-idle={idle ?? undefined}
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden
      focusable="false"
      style={{ display: "block", flex: "0 0 auto", overflow: "visible" }}
    >
      <g className="lf-mark-whole" filter={`url(#${inner})`}>
        <g clipPath={`url(#${clip})`}>
          <rect width="512" height="512" rx="256" fill={`url(#${fill})`} />
          <g className="lf-mark-face">
            <g className="lf-mark-eye lf-mark-eye-r" filter={`url(#${glowRight})`}>
              <path
                fill="#fff"
                d="m353.931 119.999c1.502-5.602 10.902-5.602 12.404 0 10.913 40.69 28.255 58.032 68.944 68.944 5.602 1.503 5.602 10.902 0 12.405-40.689 10.912-58.031 28.254-68.944 68.944-1.502 5.602-10.902 5.602-12.404 0-10.913-40.69-28.255-58.032-68.944-68.944-5.602-1.503-5.602-10.902 0-12.405 40.689-10.912 58.031-28.254 68.944-68.944z"
              />
            </g>
            <g className="lf-mark-eye lf-mark-eye-l" filter={`url(#${glowLeft})`}>
              <path
                fill="#fff"
                d="m145.64 120.945c1.502-5.602 10.902-5.602 12.404 0 10.913 40.689 28.255 58.031 68.944 68.944 5.602 1.502 5.602 10.901 0 12.404-40.689 10.913-58.031 28.255-68.944 68.944-1.502 5.602-10.902 5.602-12.404 0-10.913-40.689-28.255-58.031-68.9443-68.944-5.602-1.503-5.602-10.902 0-12.404 40.6893-10.913 58.0313-28.255 68.9443-68.944z"
              />
            </g>
            <g className="lf-mark-mouth" filter={`url(#${glowSmile})`}>
              <path
                fill="#fff"
                d="m307.275 409.643c15.674-7.736 29.176-18.02 40.507-30.85 1.133-1.51 2.077-3.302 2.832-5.378.756-2.075 1.133-4.245 1.133-6.509 0-4.906-1.699-9.151-5.098-12.737-3.4-3.585-7.743-5.377-13.031-5.377-2.643 0-5.098.566-7.365 1.698-2.266 1.132-4.343 2.642-6.231 4.529-7.554 9.434-16.902 16.792-28.044 22.076-11.141 5.283-23.133 7.924-35.974 7.924-12.842 0-24.833-2.736-35.975-8.207-11.142-5.472-20.489-12.737-28.043-21.793-1.889-1.887-3.966-3.397-6.232-4.529s-4.721-1.698-7.365-1.698c-5.288 0-9.631 1.792-13.03 5.377-3.399 3.586-5.099 7.831-5.099 12.737 0 2.264.378 4.434 1.133 6.509.755 2.076 1.7 3.868 2.833 5.378 11.33 12.83 24.833 23.114 40.507 30.85s32.764 11.604 51.271 11.604c18.506 0 35.597-3.868 51.271-11.604z"
              />
            </g>
          </g>
        </g>
      </g>
      <defs>
        <filter id={inner} x="0" y="0" width="512" height="516" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="4" />
          <feGaussianBlur stdDeviation="20" />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.790565 0 0 0 0 0.904522 0 0 0 0 1 0 0 0 1 0" />
          <feBlend mode="normal" in2="shape" />
        </filter>
        {glow(glowRight, { x: 193.451, y: 28.4638, width: 333.363, height: 333.363 }, 1)}
        {glow(glowLeft, { x: -14.8396, y: 29.4092, width: 333.363, height: 333.363 }, 1)}
        {glow(glowSmile, { x: 72.9262, y: 261.458, width: 366.155, height: 247.122 }, 0.7)}
        <linearGradient id={fill} x1="256" y1="0" x2="256" y2="512" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7DC973" />
          <stop offset="1" stopColor="#11548E" />
        </linearGradient>
        <clipPath id={clip}>
          <rect width="512" height="512" rx="256" />
        </clipPath>
      </defs>
    </svg>
  );
}
