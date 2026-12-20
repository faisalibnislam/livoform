import { ConvexError } from "convex/values";

/**
 * Why the server refused someone as signed out (convex/model/identity.ts):
 * "signed-out" when the browser sent no sign-in, which a reload can renew, and
 * "session-ended" when the session itself is gone (signed out in another tab
 * or from Settings, a password reset). Null for any other error.
 */
export type SignedOutReason = "signed-out" | "session-ended";

export function signedOutReason(error: unknown): SignedOutReason | null {
  if (!(error instanceof ConvexError)) return null;
  const code = (error.data as { code?: unknown } | null)?.code;
  return code === "signed-out" || code === "session-ended" ? code : null;
}
