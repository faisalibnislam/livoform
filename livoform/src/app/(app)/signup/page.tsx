import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { SeedProvider } from "@/lib/seed";
import { seedPublic } from "@/lib/seedServer";
import { api } from "../../../../convex/_generated/api";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a free Livoform account.",
  robots: { index: false, follow: false },
};

export default async function SignUpPage() {
  // Which "Continue with…" buttons to show, known before the page is sent.
  const seeds = await seedPublic([[api.sso.providers]]);
  return (
    <SeedProvider seeds={seeds}>
      <Suspense>
        <AuthCard initialView="signup" />
      </Suspense>
    </SeedProvider>
  );
}
