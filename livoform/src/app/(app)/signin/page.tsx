import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { SeedProvider } from "@/lib/seed";
import { seedPublic } from "@/lib/seedServer";
import { api } from "../../../../convex/_generated/api";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Livoform.",
  // App screens should never be indexed.
  robots: { index: false, follow: false },
};

export default async function SignInPage() {
  // Which "Continue with…" buttons to show, known before the page is sent.
  const seeds = await seedPublic([[api.sso.providers]]);
  return (
    <SeedProvider seeds={seeds}>
      <Suspense>
        <AuthCard initialView="signin" />
      </Suspense>
    </SeedProvider>
  );
}
