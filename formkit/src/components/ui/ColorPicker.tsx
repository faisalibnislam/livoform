"use client";

import { useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Portal } from "./Portal";
import { useAnchoredPosition, useOutsidePress } from "./popover";
import { useEscape } from "./useEscape";

/**
 * Any colour, without the operating system's picker: a square for saturation
 * (across) and brightness (up), a hue slider, the hex code and a few swatches.
 * Both sliders work with the keyboard - arrows move by 1, with Shift by 10 -
 * and Escape closes it and hands focus back.
 */

type Hsv = { h: number; s: number; v: number };

const HEX = /^#?[0-9a-f]{6}$/i;

export function hexToHsv(hex: string): Hsv {
  const h6 = hex.replace("#", "");
  if (!HEX.test(h6)) return { h: 0, s: 0, v: 0 };
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h6.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  return { h, s: max ? Math.round((d / max) * 100) : 0, v: Math.round(max * 100) };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const S = s / 100;
  const V = v / 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return V - V * S * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return `#${[f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("")}`;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** A few colours always on offer, besides the ones the field suggests. */
const EXTRA = ["#21282e", "#ffffff", "#c4614f", "#e2a33b", "#4b9d6e", "#2e78bb", "#7a5bc7"];

export function ColorPicker({
  value,
  onChange,
  presets,
  label,
  anchor,
  onClose,
}: {
  value: string;
  onChange: (hex: string) => void;
  presets: string[];
  label: string;
  anchor: React.RefObject<HTMLElement | null>;
  onClose: (refocus: boolean) => void;
}) {
  const pop = useRef<HTMLDivElement | null>(null);
  // Kept here, not derived from the hex alone, so the hue survives a trip through grey.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [exact, setExact] = useState<string | null>(() => (HEX.test(value) ? value.toLowerCase() : null));
  const style = useAnchoredPosition(true, anchor, pop);
  useOutsidePress(true, [pop, anchor], () => onClose(false));
  // Escape closes it wherever focus is: in it, or still on the eyedropper that opened it.
  useEscape(true, () => onClose(true));

  /** A new colour; a swatch or typed code is sent exactly, not rounded through HSV. */
  const set = (next: Hsv, exact?: string) => {
    setHsv(next);
    setHexDraft(null);
    setExact(exact ?? null);
    onChange(exact ?? hsvToHex(next));
  };

  /** Follows the pointer across a slider while it is held down. */
  const drag = (at: (x: number, y: number) => void) => (e: ReactPointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    e.preventDefault();
    el.focus();
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent | ReactPointerEvent) => {
      const r = el.getBoundingClientRect();
      at(clamp((ev.clientX - r.left) / r.width, 0, 1), clamp((ev.clientY - r.top) / r.height, 0, 1));
    };
    move(e);
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  const areaKeys = (e: ReactKeyboardEvent) => {
    const by = e.shiftKey ? 10 : 1;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-by, 0],
      ArrowRight: [by, 0],
      ArrowUp: [0, by],
      ArrowDown: [0, -by],
    };
    if (!d[e.key]) return;
    e.preventDefault();
    set({ ...hsv, s: clamp(hsv.s + d[e.key]![0], 0, 100), v: clamp(hsv.v + d[e.key]![1], 0, 100) });
  };
  const hueKeys = (e: ReactKeyboardEvent) => {
    const by = e.shiftKey ? 10 : 1;
    const d: Record<string, number> = { ArrowLeft: -by, ArrowDown: -by, ArrowRight: by, ArrowUp: by, Home: -360, End: 360 };
    if (d[e.key] === undefined) return;
    e.preventDefault();
    set({ ...hsv, h: clamp(hsv.h + d[e.key]!, 0, 359) });
  };

  const hex = exact ?? hsvToHex(hsv);
  const shownHex = hexDraft ?? hex.slice(1);
  const badHex = hexDraft !== null && hexDraft.length > 0 && !HEX.test(hexDraft);
  const swatches = [...new Set([...presets, ...EXTRA].map((c) => c.toLowerCase()))].slice(0, 14);

  return (
    <Portal>
      <div
        ref={pop}
        role="dialog"
        aria-modal="false"
        aria-label={`${label}: pick any colour`}
        className="ui-pop ui-picker"
        style={style}
      >
        <div
          className="ui-picker-area"
          role="slider"
          tabIndex={0}
          aria-label="Saturation and brightness"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={hsv.s}
          aria-valuetext={`Saturation ${hsv.s}%, brightness ${hsv.v}%`}
          style={{ background: `hsl(${hsv.h} 100% 50%)` }}
          onPointerDown={drag((x, y) => set({ ...hsv, s: Math.round(x * 100), v: Math.round((1 - y) * 100) }))}
          onKeyDown={areaKeys}
        >
          <span className="ui-picker-thumb" style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%`, background: hex }} />
        </div>
        <div
          className="ui-picker-hue"
          role="slider"
          tabIndex={0}
          aria-label="Hue"
          aria-valuemin={0}
          aria-valuemax={359}
          aria-valuenow={hsv.h}
          onPointerDown={drag((x) => set({ ...hsv, h: Math.round(x * 359) }))}
          onKeyDown={hueKeys}
        >
          <span className="ui-picker-thumb" style={{ left: `${(hsv.h / 359) * 100}%`, top: "50%", background: `hsl(${hsv.h} 100% 50%)` }} />
        </div>
        <div className="ui-picker-row">
          <span className="ui-picker-preview" style={{ background: hex }} aria-hidden />
          <span className="ui-color-hex" data-invalid={badHex ? "true" : undefined}>
            <span style={{ color: "var(--color-text-tertiary)" }}>#</span>
            <input
              value={shownHex}
              spellCheck={false}
              maxLength={7}
              aria-label={`${label} hex code`}
              aria-invalid={badHex}
              onChange={(e) => {
                const v = e.target.value.replace("#", "").trim().slice(0, 6);
                setHexDraft(v);
                if (HEX.test(v)) {
                  setHsv(hexToHsv(v));
                  setExact(`#${v.toLowerCase()}`);
                  onChange(`#${v.toLowerCase()}`);
                }
              }}
              onBlur={() => setHexDraft(null)}
            />
          </span>
        </div>
        <div className="ui-picker-swatches" role="group" aria-label="Suggested colours">
          {swatches.map((c) => (
            <button
              key={c}
              type="button"
              className="ui-color-swatch"
              data-size="sm"
              aria-label={c}
              title={c}
              aria-pressed={c === hex}
              style={{ background: c }}
              onClick={() => set(hexToHsv(c), c)}
            />
          ))}
        </div>
      </div>
    </Portal>
  );
}
