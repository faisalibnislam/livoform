import { AlignLeft, AtSign, Link2, Star } from "lucide-react";
import type { CSSProperties } from "react";
import { NightSky } from "@/components/brand/NightSky";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

/** What Livoform is for, as four small scenes on a loop. The motion is all CSS. */
export function Journey() {
  return (
    <ol className="lf-bk-journey">
      <li>
        <div className="lf-bk-scene" data-scene="build" aria-hidden>
          {[AlignLeft, AtSign, Star].map((Icon, i) => (
            <span key={i} style={step(i)}>
              <Icon size={16} strokeWidth={1.8} />
              <i style={{ width: `${[58, 72, 44][i]}%` }} />
            </span>
          ))}
        </div>
        <h3>Build</h3>
        <p>Drag, or just describe it.</p>
      </li>
      <li>
        <div className="lf-bk-scene" data-scene="publish" aria-hidden>
          <NightSky />
          <span className="lf-bk-switch">
            <i />
          </span>
          <span className="lf-bk-scene-link">
            <Link2 size={16} strokeWidth={1.8} /> Your form is live
          </span>
        </div>
        <h3>Publish</h3>
        <p>A link, an embed or your domain.</p>
      </li>
      <li>
        <div className="lf-bk-scene" data-scene="read" aria-hidden>
          {["M", "J", "A"].map((n, i) => (
            <span key={n} style={step(i)}>
              <b>{n}</b>
              <i style={{ width: `${[64, 48, 58][i]}%` }} />
            </span>
          ))}
        </div>
        <h3>Read</h3>
        <p>Every answer in one inbox.</p>
      </li>
      <li>
        <div className="lf-bk-scene" data-scene="act" aria-hidden>
          {["Google Sheets", "Notion", "HubSpot"].map((n, i) => (
            <span key={n} style={step(i)}>
              {n}
            </span>
          ))}
        </div>
        <h3>Act</h3>
        <p>Reply, or send it on.</p>
      </li>
    </ol>
  );
}
