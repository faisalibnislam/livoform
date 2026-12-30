"use client";

import { useState, type ReactNode } from "react";

/**
 * Full-size layers, one showing. The new one comes in over the last one,
 * which stays solid underneath, so the ground never shows through between
 * them. The rest are hidden, and the browser does no work for them.
 */
export function Layers({ on, layers, wipe }: { on: number; layers: ReactNode[]; wipe?: boolean }) {
  const [shown, setShown] = useState({ on, was: -1 });
  if (shown.on !== on) setShown({ on, was: shown.on });
  return layers.map((layer, i) => (
    <div
      key={i}
      className="lf-bk-layer"
      data-wipe={wipe || undefined}
      data-state={i === shown.on ? "on" : i === shown.was ? "was" : "off"}
      aria-hidden={i !== shown.on}
    >
      {layer}
    </div>
  ));
}
