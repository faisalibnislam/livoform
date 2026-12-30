"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChartPie, CloudSun, FileText, Inbox, LayoutGrid, LocateFixed, Moon, Pause, Play, Sunrise } from "lucide-react";
import { AppSky, periodFor, type SkyPeriod } from "@/components/brand/AppSky";
import { CopySectionLink } from "./Copy";
import { Layers } from "./Layers";
import { setStill, useLoop, useStill } from "./loops";

/* The loop runs from 6 am to midnight, so each sky gets the same six hours. */
const START = 6 * 60;
const END = 24 * 60;
const MINUTES_PER_SECOND = 60;

const PERIODS = [
  { id: "morning", label: "Morning", from: START, Icon: Sunrise },
  { id: "afternoon", label: "Afternoon", from: 12 * 60, Icon: CloudSun },
  { id: "evening", label: "Evening", from: 18 * 60, Icon: Moon },
] as const satisfies readonly { id: SkyPeriod; label: string; from: number; Icon: unknown }[];

const TABS = [
  { Icon: LayoutGrid, name: "Dashboard" },
  { Icon: FileText, name: "Forms" },
  { Icon: Inbox, name: "Responses" },
  { Icon: ChartPie, name: "Analytics" },
];
const BARS = [38, 52, 66, 48, 72, 58, 80, 64, 90, 70, 84, 100];

const clockOf = (m: number) => {
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
};
const halfOf = (m: number) => (m % 1440 < 720 ? "am" : "pm");
const indexAt = (m: number) => PERIODS.findIndex((p) => p.id === periodFor(Math.floor(m / 60)));

/** The product's header through a whole day, on a loop, with the clock in your hand. */
export function DayCycle() {
  const root = useRef<HTMLDivElement | null>(null);
  const slider = useRef<HTMLInputElement | null>(null);
  const thumb = useRef<HTMLSpanElement | null>(null);
  const clock = useRef<HTMLSpanElement | null>(null);
  const half = useRef<HTMLElement | null>(null);
  const count = useRef<HTMLElement | null>(null);
  const at = useRef(9 * 60 + 41);
  const [now, setNow] = useState(0);
  const [held, setHeld] = useState(false);
  const still = useStill();
  const moving = useLoop(root) && !held;

  // Written straight to the page: a React render per frame would be wasted work.
  const show = (m: number) => {
    at.current = m;
    const text = clockOf(m);
    if (clock.current) clock.current.textContent = text;
    if (half.current) half.current.textContent = halfOf(m);
    if (count.current) count.current.textContent = (1117 + Math.floor((m - START) / 24)).toLocaleString("en-US");
    if (slider.current) {
      slider.current.value = String(Math.round(m));
      slider.current.setAttribute("aria-valuetext", `${text} ${halfOf(m)}`);
    }
    thumb.current?.style.setProperty("--at", String((m - START) / (END - START)));
    setNow(indexAt(m));
  };

  useEffect(() => {
    if (!moving) return;
    let last: number | null = null;
    let frame = requestAnimationFrame(function tick(t) {
      const step = last === null ? 0 : (Math.min(64, t - last) / 1000) * MINUTES_PER_SECOND;
      last = t;
      const next = at.current + step;
      show(next >= END ? START : next);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [moving]);

  const jump = (m: number) => {
    setHeld(true);
    show(m);
  };
  const period = PERIODS[now]!;

  return (
    <div ref={root} className="lf-bk-day" data-period={period.id}>
      <div className="lf-bk-day-sky">
        <Layers on={now} layers={PERIODS.map((p) => <AppSky key={p.id} period={p.id} />)} />
        <div className="lf-bk-day-inner lf-bk-measure">
          <div className="lf-bk-day-top">
            <div>
              <div className="lf-bk-head">
                <h2 id="sky" tabIndex={-1}>
                  A sky that keeps time
                </h2>
                <CopySectionLink id="sky" label="Sky" />
              </div>
              <p>Open the app at 9 am or 9 pm and you see a different sky.</p>
            </div>
            <p className="lf-bk-day-clock" aria-hidden>
              <span ref={clock}>9:41</span>
              <small ref={half}>am</small>
            </p>
          </div>

          <p key={period.id} className="lf-bk-day-hello">
            {`Good ${period.id},`.split(" ").map((w, i) => (
              <span key={w} style={{ "--i": i } as CSSProperties}>
                {w}{" "}
              </span>
            ))}
            <span style={{ "--i": 2 } as CSSProperties}>Maya</span>
          </p>

          <div className="lf-bk-day-bar" role="group" aria-label="Time of day">
            <button
              type="button"
              className="lf-bk-day-play"
              aria-label={moving ? "Pause the day" : "Play the day"}
              onClick={() => {
                if (still) setStill(false);
                setHeld(moving);
              }}
            >
              {moving ? <Pause size={18} strokeWidth={1.8} aria-hidden /> : <Play size={18} strokeWidth={1.8} aria-hidden />}
            </button>
            <div className="lf-bk-day-track">
              <span ref={thumb} className="lf-bk-day-thumb" style={{ "--at": 221 / 1080 } as CSSProperties} aria-hidden>
                <period.Icon size={20} strokeWidth={1.8} />
              </span>
              <input
                ref={slider}
                type="range"
                min={START}
                max={END - 1}
                step={1}
                defaultValue={9 * 60 + 41}
                aria-label="Time of day"
                aria-valuetext="9:41 am"
                onChange={(e) => jump(Number(e.currentTarget.value))}
              />
            </div>
            <div className="lf-bk-day-periods">
              {PERIODS.map((p, i) => (
                <button key={p.id} type="button" aria-pressed={i === now} onClick={() => jump(p.from + 3 * 60)}>
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                className="lf-bk-day-now"
                onClick={() => {
                  const d = new Date();
                  jump(Math.max(START, d.getHours() * 60 + d.getMinutes()));
                }}
              >
                <LocateFixed size={16} strokeWidth={1.8} aria-hidden /> Your time
              </button>
            </div>
          </div>

          <ul className="lf-bk-day-tabs" aria-hidden>
            {TABS.map(({ Icon, name }) => (
              <li key={name}>
                <i>
                  <Icon size={16} strokeWidth={1.8} />
                </i>
                {name}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="lf-bk-day-page" aria-hidden>
        <div className="lf-bk-measure">
          {[
            ["Total forms", "6"],
            ["Active forms", "4"],
            ["Total responses", "1,117"],
            ["Completion rate", "70.2%"],
          ].map(([name, n], card) => (
            <div key={name} className="lf-bk-day-card">
              <span>{name}</span>
              <b ref={card === 2 ? count : undefined}>{n}</b>
              <div>
                {BARS.map((_, i) => (
                  <i key={i} style={{ height: `${BARS[(i * 5 + card * 3) % 12]}%`, "--i": i } as CSSProperties} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
