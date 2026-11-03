import { Check } from "lucide-react";
import type { TemplateAdvice } from "@/content/templateAdvice";

/**
 * Advice on using a template's answers: numbered steps when the order
 * matters, a checklist of cards when it does not.
 */
export function TemplateAdviceSection({ advice, id }: { advice: TemplateAdvice; id: string }) {
  const List = advice.ordered ? "ol" : "ul";
  return (
    <section className="lf-tpd-sec" data-rise aria-labelledby={id}>
      <span className="lf-more-kicker">{advice.kicker}</span>
      <h2 id={id} className="lf-tpd-h2">
        {advice.title}
      </h2>
      <p className="lf-tpd-lede">{advice.lede}</p>
      <List className={advice.ordered ? "lf-adv lf-adv-steps" : "lf-adv"}>
        {advice.items.map((item) => (
          <li key={item.title} className="lf-adv-item">
            <h3>{item.title}</h3>
            {item.body && <p>{item.body}</p>}
            {item.points && (
              <ul className="lf-tpd-checks">
                {item.points.map((p) => (
                  <li key={p}>
                    <Check size={15} strokeWidth={2.4} aria-hidden /> {p}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </List>
    </section>
  );
}
