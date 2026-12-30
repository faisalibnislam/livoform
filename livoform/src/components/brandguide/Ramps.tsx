"use client";

import { useState } from "react";
import { CopyValue } from "./Copy";
import { rgbOf, type Swatch } from "./palette";

const FORMATS = [
  { id: "hex", label: "HEX" },
  { id: "rgb", label: "RGB" },
  { id: "token", label: "Token" },
] as const;

/** The full scales, with one switch for how every value is written. */
export function Ramps({ ramps }: { ramps: { name: string; note: string; swatches: Swatch[] }[] }) {
  const [format, setFormat] = useState<(typeof FORMATS)[number]["id"]>("hex");
  return (
    <div className="lf-bk-ramps">
      <div className="lf-bk-seg" role="group" aria-label="Show values as">
        {FORMATS.map((f) => (
          <button key={f.id} type="button" aria-pressed={format === f.id} onClick={() => setFormat(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      {ramps.map((r) => (
        <div key={r.name} className="lf-bk-ramp">
          <div className="lf-bk-ramp-head">
            <h4>{r.name}</h4>
            <p>{r.note}</p>
          </div>
          <ul>
            {r.swatches.map((s) => (
              <li key={s.token}>
                <span className="lf-bk-ramp-chip" style={{ background: s.hex }} />
                <CopyValue
                  what={`${r.name} ${s.token.split("-").at(-1)}`}
                  value={format === "hex" ? s.hex : format === "rgb" ? rgbOf(s.hex) : s.token}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
