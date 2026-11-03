"use client";

import { useCallback, useEffect, useState } from "react";
import { useAction, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { FEATURES, PLANS, PLAN_ORDER, type Feature, type Interval, type PlanId } from "../../../convex/model/plans";
import { Button, Modal, Segmented } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { errorText } from "@/components/app/settings/bits";
import { PlanCards, bestSavingPercent } from "./PlanCards";
import { onUpgradeRequest, openUpgrade, usePlan, useShownPlan, type UpgradeAsk } from "./usePlan";

/**
 * A small label beside a paid feature: the cheapest plan on sale that has it
 * ("Core", "Pro" or "Business"), read from the feature list. Without a
 * feature or a plan it names Core, where every paid feature that is not AI
 * starts; Core is named Pro while it is not on sale.
 */
export function ProChip({
  feature,
  plan,
  onClick,
}: {
  feature?: Feature;
  plan?: Exclude<PlanId, "free">;
  onClick?: () => void;
}) {
  const shown = useShownPlan(plan ?? (feature ? FEATURES[feature].plan : "core"));
  const label = PLANS[shown].name;
  return onClick ? (
    <button type="button" className="lf-prochip" data-plan={shown} onClick={onClick} title={`Part of ${label}`}>
      {label}
    </button>
  ) : (
    <span className="lf-prochip" data-plan={shown} title={`Part of ${label}`}>
      {label}
    </span>
  );
}

/**
 * Moves the company being worked in to a plan. A company already paying is
 * switched in place (Polar works out the difference); otherwise Polar's
 * checkout opens. `onDone` runs after an in-place change.
 */
export function useCheckout(onDone?: () => void) {
  const checkout = useAction(api.billing.checkout);
  const toast = useToast();
  const [busy, setBusy] = useState<PlanId | null>(null);
  const go = useCallback(
    async (plan: Exclude<PlanId, "free">, interval: Interval) => {
      setBusy(plan);
      try {
        const res = await checkout({ plan, interval });
        if (res.url) return window.location.assign(res.url);
        setBusy(null);
        if (res.changed?.startsWith("found:")) {
          const found = res.changed.slice(6) as Exclude<PlanId, "free">;
          toast(`Found your ${PLANS[found].name} plan`, { detail: "Polar already had your payment. It is on now." });
        } else {
          toast(`Switched to ${PLANS[plan].name}, ${interval === "year" ? "yearly" : "monthly"}`, {
            detail: "Polar works out the difference on the next invoice.",
          });
        }
        onDone?.();
      } catch (e) {
        setBusy(null);
        toast(errorText(e, "Checkout could not open. Try again in a moment."));
      }
    },
    [checkout, toast, onDone],
  );
  return { go, busy };
}

/**
 * The sheet any paid feature opens on a free account: what the feature is,
 * the plans that include it, and a way to buy one there and then. Mounted
 * once, in the app shell, and opened with `openUpgrade()`.
 */
export function UpgradeSheet() {
  const [ask, setAsk] = useState<UpgradeAsk | null>(null);
  const [interval, setInterval] = useState<Interval>("year");
  const plan = usePlan();
  const sale = useQuery(api.billing.onSale, {});
  const { go, busy } = useCheckout(() => setAsk(null));

  useEffect(() => onUpgradeRequest((a) => setAsk(a)), []);
  if (!ask) return null;

  const current = plan?.id ?? "free";
  const core = !!sale?.core;
  const wants: PlanId = ask.feature ? FEATURES[ask.feature].plan : (ask.plan ?? "pro");
  // A feature from Core is offered with Pro while Core is not on sale.
  const needs: PlanId = wants === "core" && !core && current !== "core" ? "pro" : wants;
  const title = ask.feature ? `${FEATURES[ask.feature].label} is part of ${PLANS[needs].name}` : "Upgrade Livoform";

  return (
    <Modal
      title={title}
      description={
        current === "core" && needs === "pro"
          ? "This is part of Pro. Core keeps Livoform AI off for your company, and nothing else changes if you stay. Switch to Pro whenever you want AI, and back whenever you like."
          : needs === "business"
          ? "Business is for teams and agencies. Plans can be changed or cancelled any time."
          : needs === "core"
            ? "Core adds your own brand, your own domain and your tools, with no AI. Pro adds Livoform AI. Change or cancel any time."
            : "Pro and Business add your own brand, your own domain and your tools. Change or cancel any time."
      }
      width={820}
      onClose={() => setAsk(null)}
    >
      <div className="lf-upgrade-toolbar">
        <Segmented
          ariaLabel="Billing period"
          value={interval}
          onChange={setInterval}
          options={[
            { value: "month", label: "Monthly" },
            { value: "year", label: `Yearly, save up to ${bestSavingPercent()}%` },
          ]}
        />
      </div>
      <PlanCards
        compact
        core={core}
        interval={interval}
        current={current}
        highlight={needs}
        cta={(id) =>
          id === current ? (
            <Button variant="secondary" disabled style={{ width: "100%" }}>
              Your plan
            </Button>
          ) : PLAN_ORDER.indexOf(id) < PLAN_ORDER.indexOf(current) ? (
            <Button variant="ghost" disabled style={{ width: "100%" }}>
              Included in {PLANS[current].name}
            </Button>
          ) : (
            <Button
              variant={id === needs ? "primary" : "secondary"}
              style={{ width: "100%" }}
              disabled={busy !== null}
              onClick={() => go(id as Exclude<PlanId, "free">, interval)}
            >
              {busy === id ? "One moment…" : `Upgrade to ${PLANS[id].name}`}
            </Button>
          )
        }
      />
      <p className="lf-upgrade-foot">
        Payments are handled by Polar, who send the receipt. Prices in US dollars; tax may be added at checkout.
      </p>
    </Modal>
  );
}

/**
 * Where a paid panel's content would be on a plan without it: one line on
 * what it shows, and a way to get it. Not a blurred teaser of fake data.
 */
export function LockedNote({ feature, children }: { feature: Feature; children: React.ReactNode }) {
  const needs = useShownPlan(FEATURES[feature].plan);
  return (
    <div className="lf-locked">
      <ProChip feature={feature} />
      <p>{children}</p>
      <Button size="sm" variant="secondary" onClick={() => openUpgrade({ feature })}>
        See {PLANS[needs].name}
      </Button>
    </div>
  );
}
