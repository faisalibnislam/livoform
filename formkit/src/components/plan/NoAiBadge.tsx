import { ShieldCheck } from "lucide-react";

/** Worn proudly beside Core's name, wherever the plan is shown: it has no AI at all. */
export function NoAiBadge() {
  return (
    <span className="fk-noai" title="Core has no AI: nothing your company collects is sent to an AI model">
      <ShieldCheck size={12} strokeWidth={2.4} aria-hidden /> No AI
    </span>
  );
}
