import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { PLANS, perSeat, type Interval, type PlanId } from "../../../convex/model/plans";
import { NoAiBadge } from "./NoAiBadge";

/**
 * The plans side by side. Presentational only - no hooks - so the marketing
 * site renders it on the server and the app inside its sheets; the caller
 * supplies each card's button. Core shows only while it is on sale
 * (billing.onSale), or to a company already on it.
 */

const PLAN_POINTS: Record<PlanId, { lead?: string; points: string[] }> = {
  free: {
    points: [
      "Unlimited forms, responses and companies",
      "Unlimited members in every company",
      "Every question type, pages and logic",
      "Your own link, embedding and themes",
      "Notifications and confirmation emails",
      "Partial responses and drop-off by question",
      "CSV, JSON and PDF export, and analytics",
      "The API, and AI assistants like Claude and ChatGPT",
      `AI builds ${PLANS.free.ai.builds} forms and makes ${PLANS.free.ai.edits} edits a month`,
      `${PLANS.free.collaborators} guests on each form, ${PLANS.free.uploadMb} MB uploads`,
    ],
  },
  core: {
    // Free's whole form builder (but not its AI), and what Core adds.
    lead: "The whole form builder, and",
    points: [
      "Your own domain, like forms.acme.com",
      "No “Powered by Livoform”, emails from your domain",
      "Custom fonts and CSS",
      "Calculations, hidden fields, answer piping, redirects",
      "Several endings, hidden options and limited places",
      "Quizzes and exams with a timer, marking and results",
      "Webhooks, Slack, Discord, Teams, Sheets, Notion, Airtable and HubSpot",
      "Take payments with your own Stripe",
      "Excel export, where people come from, their devices",
      `Unlimited guests, ${PLANS.core.uploadMb} MB uploads`,
      "AI-free: Livoform AI is off, so nothing you collect is sent to an AI model",
    ],
  },
  pro: {
    lead: "Everything in Free, and",
    points: [
      "Your own domain, like forms.acme.com",
      "No “Powered by Livoform”, emails from your domain",
      "Custom fonts and CSS",
      "Calculations, hidden fields, answer piping, redirects",
      "Several endings, hidden options and limited places",
      "Quizzes and exams with a timer, marking and results",
      "Webhooks, Slack, Discord, Teams, Sheets, Notion, Airtable and HubSpot",
      "Take payments with your own Stripe",
      "Excel export, where people come from, their devices",
      `AI replies, AI logic and insights on ${PLANS.pro.ai.responses} responses a month`,
      "Livoform AI answers people’s questions on your live forms",
      `AI builds ${PLANS.pro.ai.builds} forms and makes ${PLANS.pro.ai.edits} edits a month`,
      `Unlimited guests, ${PLANS.pro.uploadMb} MB uploads`,
    ],
  },
  business: {
    lead: "Everything in Pro, and",
    points: [
      `AI on ${PLANS.business.ai.responses} responses and ${PLANS.business.ai.reports} insights reports a month`,
      `AI builds ${PLANS.business.ai.builds} forms and makes ${PLANS.business.ai.edits} edits a month`,
      "Templates shared with the company",
      "Approval before a form goes live",
      "Audit log and data retention rules",
      "Sign-in with your company’s Google Workspace",
      "Priority support and a DPA",
      `All version history, ${PLANS.business.uploadMb} MB uploads`,
    ],
  },
};

/** Pro's points next to Core: only what Core does not have. */
const PRO_OVER_CORE = {
  lead: "Everything in Core, and Livoform AI",
  points: [
    `AI builds ${PLANS.pro.ai.builds} forms and makes ${PLANS.pro.ai.edits} edits a month`,
    `AI replies, AI logic and insights on ${PLANS.pro.ai.responses} responses a month`,
    "Livoform AI answers people’s questions on your live forms",
    "Voice answers written out, searchable and in exports",
    "Forms translated into other languages by AI",
    "Forms built from a brief, a document or another form",
  ],
};

/** What a plan's card lists; Pro leans on Core when Core is shown beside it. */
export function planPoints(plan: PlanId, core: boolean) {
  return plan === "pro" && core ? PRO_OVER_CORE : PLAN_POINTS[plan];
}

/** The plans to show, Core only when it is on sale or the company is on it. */
export function shownPlans(core: boolean, current?: PlanId): PlanId[] {
  return (["free", "core", "pro", "business"] as const).filter((p) => p !== "core" || core || current === "core");
}

/** How the prices work, said once under the cards. */
export function priceNote(core: boolean) {
  return `${core ? "Core and Pro are" : "Pro is"} one price for the whole company, however many members it has. Business is per seat: every member is one, and each adds to the company’s AI allowance. Past it, AI credits keep things going, from $5 for 100.`;
}

/** "a month", or "a seat a month" on Business. */
export function perLine(plan: PlanId, interval: Interval) {
  return `${perSeat(plan) ? "a seat " : ""}a ${interval}`;
}

function priceLine(plan: PlanId, interval: Interval) {
  const p = PLANS[plan].price;
  if (plan === "free") return { amount: "$0", per: "forever" };
  return { amount: `$${p[interval]}`, per: perLine(plan, interval) };
}

/** "Save $21" against paying monthly for a year, or null when it is not a saving. */
function yearlySaving(plan: PlanId) {
  const p = PLANS[plan].price;
  const saved = p.month * 12 - p.year;
  return saved > 0 ? saved : null;
}

export function bestSavingPercent() {
  return Math.max(
    ...(["core", "pro", "business"] as const).map((p) => {
      const price = PLANS[p].price;
      return Math.round(((price.month * 12 - price.year) / (price.month * 12)) * 100);
    }),
  );
}

export function PlanCards({
  interval,
  current,
  highlight,
  cta,
  compact = false,
  core = false,
}: {
  interval: Interval;
  current?: PlanId;
  highlight?: PlanId;
  cta: (plan: PlanId) => ReactNode;
  compact?: boolean;
  /** Core is on sale. */
  core?: boolean;
}) {
  const plans = shownPlans(core, current).filter((p) => !compact || p !== "free");
  return (
    <div className="lf-plans" data-count={plans.length}>
      {plans.map((id) => {
        const plan = PLANS[id];
        const price = priceLine(id, interval);
        const saving = interval === "year" ? yearlySaving(id) : null;
        const points = planPoints(id, plans.includes("core"));
        return (
          <article
            key={id}
            className="lf-plan"
            data-plan={id}
            data-highlight={highlight === id ? "true" : undefined}
            data-current={current === id ? "true" : undefined}
          >
            <header className="lf-plan-head">
              <div className="lf-plan-name">
                {plan.name}
                {id === "core" && <NoAiBadge />}
                {current === id && <span className="lf-plan-tag">Your plan</span>}
                {current !== id && highlight === id && <span className="lf-plan-tag" data-tone="accent">Recommended</span>}
              </div>
              <p className="lf-plan-tagline">{plan.tagline}</p>
              <div className="lf-plan-price">
                <span className="lf-plan-amount">{price.amount}</span>
                <span className="lf-plan-per">{price.per}</span>
              </div>
              <div className="lf-plan-note">
                {id === "free"
                  ? "No card needed"
                  : interval === "month"
                    ? `or $${plan.price.year} ${perLine(id, "year")}`
                    : `$${(plan.price.year / 12).toFixed(2)} ${perLine(id, "month")}, billed yearly${
                        saving && saving / (plan.price.month * 12) >= 0.1 ? `, save $${saving}` : ""
                      }`}
              </div>
            </header>
            <div className="lf-plan-cta">{cta(id)}</div>
            {points.lead && <div className="lf-plan-lead">{points.lead}</div>}
            <ul className="lf-plan-points">
              {points.points.map((p) => (
                <li key={p}>
                  <Check size={16} strokeWidth={2} aria-hidden />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}
