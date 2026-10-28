"use client";

import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";
import { LivoformAiMark } from "./LivoformAiMark";

/**
 * The Livoform AI mark wherever an AI feature is shown, as a drop-in for an
 * icon (it takes and ignores an icon's stroke props). `lively` lets it blink
 * and glance now and then, for the demo screens on the marketing site.
 */
export function AiIcon({
  size = 16,
  lively = false,
  style,
  className,
}: {
  size?: number | string;
  lively?: boolean;
  strokeWidth?: number | string;
  style?: CSSProperties;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}) {
  const px = typeof size === "number" ? size : parseFloat(size) || 16;
  return (
    <span className={className} aria-hidden style={{ display: "inline-flex", verticalAlign: "-0.2em", ...style }}>
      <LivoformAiMark size={px} lively={lively} />
    </span>
  );
}

/** AiIcon where a table of lucide icons expects one (it renders with the same size prop). */
export const AiGlyph = AiIcon as unknown as LucideIcon;
