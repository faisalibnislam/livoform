import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionGate } from "@/components/app/AccountGates";
import { Consent } from "@/components/connect/Consent";

export const metadata: Metadata = {
  title: "Connect an app",
  robots: { index: false, follow: false },
};

/** Someone may land here straight from the password step, still owing their two-factor code. */
export default function ConnectPage() {
  return (
    <Suspense>
      <SessionGate>
        <Consent />
      </SessionGate>
    </Suspense>
  );
}
