import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { KIT_PATH, KIT_STAGES } from "@/content/onboardingKit";

/** On each template in the client onboarding kit: where it sits in a project, and the way to the rest. */
export function KitCallout({ slug }: { slug?: string }) {
  const stage = slug ? KIT_STAGES.find((s) => s.slugs.includes(slug)) : undefined;
  if (slug && !stage) return null;
  return (
    <aside className="lf-kit-callout" data-rise aria-label="Client onboarding kit">
      <div>
        <span className="lf-more-kicker">Client onboarding kit</span>
        <p>
          {stage
            ? `This template is the ${stage.stage.toLowerCase()} stage of a free kit that takes a client project from the first inquiry to a signed handover, with when to send each form and what to do with the answers.`
            : "Free templates that take a client project from the first inquiry to a signed handover, with when to send each form and what to do with the answers."}
        </p>
      </div>
      <Link href={stage ? `${KIT_PATH}#${stage.id}` : KIT_PATH} className="lf-pill lf-pill-dark lf-pill-md">
        See the whole kit <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
      </Link>
    </aside>
  );
}
