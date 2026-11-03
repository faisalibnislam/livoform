import Link from "next/link";
import { ArrowRight, Check, Minus } from "lucide-react";
import { LADDER_PRICES, type PlanLadder as Ladder } from "@/content/featurePlans";

/** Which plan includes what, for one feature: Free, Core while it is on sale, Pro and Business side by side. */
export function PlanLadder({ ladder }: { ladder: Ladder }) {
  const cols = [
    { id: "free" as const, items: ladder.free, lead: null },
    ...(ladder.core
      ? [{ id: "core" as const, items: ladder.core, lead: ladder.free.length ? "Everything in Free but its AI, and" : null }]
      : []),
    {
      id: "pro" as const,
      items: ladder.pro,
      lead: ladder.core
        ? "Everything in Core" + (ladder.pro.length ? ", and" : "")
        : ladder.free.length
          ? "Everything in Free, and"
          : null,
    },
    { id: "business" as const, items: ladder.business, lead: "Everything in Pro" + (ladder.business.length ? ", and" : "") },
  ];
  const first = LADDER_PRICES[ladder.core ? "core" : "pro"].name;
  return (
    <div className="lf-ladder" data-count={cols.length}>
      {cols.map((c) => {
        const p = LADDER_PRICES[c.id];
        return (
          <div key={c.id} className="lf-ladder-col" data-plan={c.id}>
            <span className="lf-ladder-name">{p.name}</span>
            <span className="lf-ladder-price">
              <b>{p.price}</b> {c.id === "free" ? "forever" : c.id === "business" ? "a seat a month" : "a month"}
            </span>
            {c.lead && <span className="lf-ladder-lead">{c.lead}</span>}
            {c.items.length ? (
              <ul>
                {c.items.map((x) => (
                  <li key={x}>
                    <Check size={14} strokeWidth={2.4} aria-hidden /> {x}
                  </li>
                ))}
              </ul>
            ) : (
              c.id === "free" && (
                <p className="lf-ladder-none">
                  <Minus size={14} strokeWidth={2.4} aria-hidden /> Not on the free plan. It starts on {first}.
                </p>
              )
            )}
          </div>
        );
      })}
      <Link href="/pricing" className="lf-ladder-more">
        Compare every plan <ArrowRight size={15} strokeWidth={2} aria-hidden />
      </Link>
    </div>
  );
}
