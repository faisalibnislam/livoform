"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { copyWithToast } from "@/lib/clipboard";
import { contrast, rgbOf, type Swatch } from "./palette";

/** Whichever reads best on it. One red sits between ink and white, and takes black. */
const inkOn = (hex: string) => ["#ffffff", "#21282E"].find((c) => contrast(hex, c) >= 4.5) ?? "#000000";

const FORMATS = [
  { id: "hex", label: "HEX" },
  { id: "rgb", label: "RGB" },
  { id: "token", label: "Token" },
] as const;

/** The full scales. Point at a step to read it, press it to copy it. */
export function Ramps({ ramps }: { ramps: { name: string; swatches: Swatch[] }[] }) {
  const toast = useToast();
  const [format, setFormat] = useState<(typeof FORMATS)[number]["id"]>("hex");
  const [over, setOver] = useState<string | null>(null);
  const write = (s: Swatch) => (format === "hex" ? s.hex : format === "rgb" ? rgbOf(s.hex) : s.token);
  return (
    <div>
      <div className="lf-bk-seg" role="group" aria-label="Copy values as">
        {FORMATS.map((f) => (
          <button key={f.id} type="button" aria-pressed={format === f.id} onClick={() => setFormat(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      {ramps.map((r) => {
        const read = r.swatches.find((s) => s.token === over);
        return (
          <div key={r.name} className="lf-bk-ramp" onPointerLeave={() => setOver(null)}>
            <div className="lf-bk-ramp-head">
              <h4>{r.name}</h4>
              <p>{read ? write(read) : `${r.swatches.length} steps`}</p>
            </div>
            <ul>
              {r.swatches.map((s) => {
                const step = s.token.split("-").at(-1);
                return (
                  <li key={s.token}>
                    <button
                      type="button"
                      aria-label={`Copy ${r.name} ${step}, ${write(s)}`}
                      style={{ background: s.hex, color: inkOn(s.hex) }}
                      onPointerEnter={() => setOver(s.token)}
                      onFocus={() => setOver(s.token)}
                      onBlur={() => setOver(null)}
                      onClick={() => void copyWithToast(write(s), `${write(s)} copied`, toast)}
                    >
                      {step}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
