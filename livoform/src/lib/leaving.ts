"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useCallback } from "react";

/**
 * Signing out on purpose. The session ends on the server a moment before the
 * browser moves on, and every open query is refused in between. This notes
 * that it was meant, so src/app/(app)/error.tsx waits for the next page and
 * does not treat it as a session that ended somewhere else.
 */
const LEAVING_MS = 10_000;
let since = 0;

export function markLeaving() {
  since = Date.now();
}

export function isLeaving() {
  return Date.now() - since < LEAVING_MS;
}

/** Convex Auth's signOut, noted as meant. */
export function useSignOut() {
  const { signOut } = useAuthActions();
  return useCallback(() => {
    markLeaving();
    return signOut();
  }, [signOut]);
}
