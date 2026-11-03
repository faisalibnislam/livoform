import Link from "next/link";
import { ArrowRight, Check, Minus, X } from "lucide-react";
import { keyDifference, type Cell, type Rival } from "@/content/compare";
import { withPlans } from "@/lib/planCopy";

/**
 * One comparison, as a card: the other product by its initials (no logos or
 * brand colours), what it is good at, and the first row where the two differ.
 */

const ICON = { yes: Check, part: Minus, no: X } as const;

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);
}

function Side({ name, cell, ours }: { name: string; cell: Cell; ours?: boolean }) {
  const Icon = ICON[cell.kind];
  return (
    <span className="lf-rc-side" data-kind={cell.kind} data-ours={ours || undefined}>
      <small>{name}</small>
      <span>
        <i aria-hidden>
          <Icon size={11} strokeWidth={2.8} />
        </i>
        {cell.note}
      </span>
    </span>
  );
}

/** `core` is whether Core is on sale, for Livoform's plan names. */
export function RivalCard({ r: raw, core }: { r: Rival; core: boolean }) {
  const r = withPlans(raw, core);
  const diff = withPlans(keyDifference(raw), core);
  return (
    <Link href={`/compare/${r.slug}`} className="lf-rc">
      <span className="lf-rc-head">
        <span className="lf-rc-mono" aria-hidden>
          {initials(r.name)}
        </span>
        <span className="lf-rc-vs">
          <small>Livoform vs</small>
          <b>{r.name}</b>
        </span>
      </span>
      <span className="lf-rc-line">{r.line}</span>
      {diff && (
        <span className="lf-rc-diff">
          <span className="lf-rc-label">{diff.label}</span>
          <Side name={r.name} cell={diff.them} />
          <Side name="Livoform" cell={diff.us} ours />
        </span>
      )}
      <span className="lf-rc-go">
        Read the comparison <ArrowRight size={15} strokeWidth={2} aria-hidden />
      </span>
    </Link>
  );
}
