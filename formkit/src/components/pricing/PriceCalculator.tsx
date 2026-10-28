"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Users } from "lucide-react";
import { PLANS, perSeat, type Interval } from "../../../convex/model/plans";
import { Chips } from "@/components/site/scenes/shared";

import { AiIcon } from "@/components/brand/AiIcon";
/**
 * What a company would pay, and how much AI it gets. Core and Pro are one
 * price whatever the size; Business adds a seat, and its AI, per member.
 * Every figure comes from convex/model/plans.ts, so it can never disagree
 * with checkout.
 */

type Paid = "core" | "pro" | "business";

const AI_ROWS = [
  { key: "builds", label: "New forms built by AI" },
  { key: "edits", label: "AI edits" },
  { key: "responses", label: "Responses AI works on" },
  { key: "reports", label: "Insights reports" },
] as const;

function money(n: number) {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/** A number that slides to its new value instead of jumping. */
function useTween(target: number, ms = 450) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const eased = 1 - Math.pow(1 - k, 3);
      const v = a + (target - a) * eased;
      from.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return shown;
}

function Num({ value, format }: { value: number; format?: (n: number) => string }) {
  const v = useTween(value);
  return <>{format ? format(v) : Math.round(v).toLocaleString("en-US")}</>;
}

export function PriceCalculator({ core = false }: { core?: boolean }) {
  const [seats, setSeats] = useState(3);
  const [plan, setPlan] = useState<Paid>("pro");
  const [interval, setInterval] = useState<Interval>("year");
  const p = PLANS[plan];
  // Seats count only on Business; the others are one price for the company.
  const units = perSeat(plan) ? seats : 1;
  const unitMonth = interval === "year" ? p.price.year / 12 : p.price.month;
  const monthly = units * unitMonth;
  const billed = interval === "year" ? units * p.price.year : units * p.price.month;
  const saved = interval === "year" ? units * (p.price.month * 12 - p.price.year) : 0;
  const max = PLANS.business.ai;

  return (
    <div className="lf-calc">
      <div className="lf-calc-controls">
        <label className="lf-calc-seats">
          <span className="lf-calc-label">
            <Users size={16} strokeWidth={2} aria-hidden /> People in the company
          </span>
          <span className="lf-calc-seatnum">
            <b>{seats}</b> {seats === 1 ? "seat" : "seats"}
          </span>
          <input
            type="range"
            min={1}
            max={50}
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
            style={{ ["--fill" as string]: `${((seats - 1) / 49) * 100}%` }}
            aria-label="Seats"
          />
          <span className="lf-calc-ticks" aria-hidden>
            <span>1</span>
            <span>25</span>
            <span>50</span>
          </span>
        </label>
        <div className="lf-calc-row">
          <span className="lf-calc-label">Plan</span>
          <Chips
            label="Plan"
            value={plan}
            onChange={setPlan}
            options={[
              ...(core ? [{ value: "core" as const, label: `Core · $${PLANS.core.price.month}` }] : []),
              { value: "pro", label: `Pro · $${PLANS.pro.price.month}` },
              { value: "business", label: `Business · $${PLANS.business.price.month} a seat` },
            ]}
          />
        </div>
        <div className="lf-calc-row">
          <span className="lf-calc-label">Billing</span>
          <Chips
            label="Billing"
            value={interval}
            onChange={setInterval}
            options={[
              { value: "month", label: "Monthly" },
              { value: "year", label: "Yearly" },
            ]}
          />
        </div>
        <div className="lf-calc-seat">
          <span className="lf-calc-label">{perSeat(plan) ? `One ${p.name} seat, each month` : `${p.name} for the whole company, each month`}</span>
          <ul>
            <li>
              <b>{money(Math.round(unitMonth * 100) / 100)}</b>
              <span>{interval === "year" ? "billed yearly" : "billed monthly"}</span>
            </li>
            {plan !== "core" && (
              <>
                <li>
                  <b>{p.ai.builds}</b>
                  <span>AI builds</span>
                </li>
                <li>
                  <b>{p.ai.edits}</b>
                  <span>AI edits</span>
                </li>
                <li>
                  <b>{p.ai.responses}</b>
                  <span>AI responses</span>
                </li>
              </>
            )}
          </ul>
        </div>
        <p className="lf-calc-note">
          {perSeat(plan)
            ? "Guests invited to a single form are free and never a seat. On Free, members are free too."
            : `${p.name} costs the same for 1 person or 50: members and guests are never charged.`}
        </p>
      </div>

      <div className="lf-calc-out" data-plan={plan}>
        <span className="lf-calc-kicker">{p.name} for {seats} {seats === 1 ? "person" : "people"}</span>
        <div className="lf-calc-total">
          <b>
            <Num value={monthly} format={(n) => money(Math.round(n * 100) / 100)} />
          </b>
          <span>a month</span>
        </div>
        <p className="lf-calc-billed">
          {interval === "year" ? (
            <>
              {money(billed)} billed once a year
              {saved > 0 && (
                <em>
                  {" "}
                  · you save {money(saved)}
                </em>
              )}
            </>
          ) : (
            <>{money(billed)} billed every month</>
          )}
        </p>

        <div className="lf-calc-ai">
          <span className="lf-calc-ai-head">
            <AiIcon size={15} strokeWidth={2} aria-hidden /> The company&rsquo;s AI each month, shared by everyone
          </span>
          {plan === "core" && (
            <p className="lf-calc-noai">No AI on Core: nothing the company collects is sent to an AI model.</p>
          )}
          {plan !== "core" && AI_ROWS.map((r) => {
            const v = units * p.ai[r.key];
            const cap = 50 * max[r.key];
            return (
              <div key={r.key} className="lf-calc-ai-row">
                <span>{r.label}</span>
                <span className="lf-calc-bar">
                  <i style={{ width: `${Math.max(3, Math.sqrt(v / cap) * 100)}%` }} />
                </span>
                <b>
                  <Num value={v} />
                </b>
              </div>
            );
          })}
        </div>

        <Link href={`/app/settings?tab=plan&upgrade=${plan}&interval=${interval}`} className="lf-pill lf-pill-lg lf-pill-light">
          Get {p.name} <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
