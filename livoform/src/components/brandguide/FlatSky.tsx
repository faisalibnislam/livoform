import type { CSSProperties } from "react";
import type { SkyPeriod } from "@/components/brand/AppSky";

/** Left, top and size of each star, in percent and pixels. */
const STARS = [
  [7, 34, 2], [14, 78, 3], [21, 9, 2], [29, 52, 2], [36, 88, 2], [43, 24, 3], [49, 66, 2], [55, 7, 2], [61, 41, 2],
  [66, 82, 3], [72, 17, 2], [77, 58, 2], [83, 32, 3], [88, 74, 2], [92, 11, 2], [95, 48, 2],
] as const;

/** A sky in one flat color, with its own stars, sun or clouds, and comets crossing it. */
export function FlatSky({ hour, seed = 0 }: { hour: SkyPeriod; seed?: number }) {
  const at = (i: number) => ({ "--i": i }) as CSSProperties;
  return (
    <div className="lf-bk-flat" data-hour={hour} aria-hidden>
      {hour === "morning" && <i className="lf-bk-sun" />}
      {hour === "afternoon"
        ? [0, 1, 2].map((i) => <i key={i} className="lf-bk-cloud" style={at(i)} />)
        : STARS.slice(hour === "morning" ? 9 : 0).map(([x, y, s], i) => (
            <i key={x} className="lf-bk-star" style={{ left: `${x}%`, top: `${hour === "morning" ? y / 2 : y}%`, width: s, height: s, ...at(i) }} />
          ))}
      <i className="lf-bk-comet" style={at(seed)} />
      <i className="lf-bk-comet" style={at(seed + 4.5)} />
    </div>
  );
}
