import { ConvexError } from "convex/values";
import { NotConfirmed } from "@/components/app/Reauth";
import { signedOutReason } from "@/lib/signedOut";

export type ApproveProblem = { message: string; signIn?: boolean };

/** Why Allow did not go through (convex/oauth.ts approve), and what to do about it. */
export function approveProblem(e: unknown): ApproveProblem {
  if (e instanceof NotConfirmed) return { message: "You did not confirm it’s you, so nothing was shared. Press Allow to try again." };
  if (signedOutReason(e)) return { message: "You are signed out. Sign in, then allow the app again.", signIn: true };
  if (e instanceof ConvexError) {
    // The page asks for the code before it shows Allow; this is for a tab left open meanwhile.
    if ((e.data as { code?: unknown } | null)?.code === "2fa") return { message: "Enter your two-factor code first. Reload this page and it will ask for it." };
    // Written for the person: an app that is not known, or nothing ticked.
    if (typeof e.data === "string") return { message: e.data };
  }
  return { message: "Livoform could not finish this. Try Allow again in a moment." };
}
