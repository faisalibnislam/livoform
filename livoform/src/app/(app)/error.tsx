"use client";

import { useEffect, useRef } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import { isLeaving } from "@/lib/leaving";
import { signedOutReason, type SignedOutReason } from "@/lib/signedOut";
import PageError from "../error";

/**
 * Errors under the signed-in pages. Someone whose session ended while the app
 * was open is taken to sign in and then back to the same page. Everything else
 * gets the usual error page. It sits here, inside the app's providers, because
 * signing out needs them.
 */
export default function AppError(props: { error: Error & { digest?: string }; retry: () => void }) {
  const reason = signedOutReason(props.error);
  return reason ? <SignedOut reason={reason} /> : <PageError {...props} />;
}

const RELOADED = "fk.reauth.reloaded";
const RELOAD_GAP_MS = 60_000;

/** True once a minute: a second refusal straight after a reload means signing in again. */
function mayReload() {
  try {
    const last = Number(window.sessionStorage.getItem(RELOADED)) || 0;
    if (Date.now() - last < RELOAD_GAP_MS) return false;
    window.sessionStorage.setItem(RELOADED, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

function SignedOut({ reason }: { reason: SignedOutReason }) {
  const { signOut } = useAuthActions();
  const started = useRef(false);

  useEffect(() => {
    if (started.current || isLeaving()) return;
    started.current = true;
    // The sign-in cookie may still be good (a laptop waking up, say): loading
    // the page again renews it, or sends them to sign in if it is not.
    if (reason === "signed-out" && mayReload()) {
      window.location.reload();
      return;
    }
    // The cookie outlives the session by up to an hour, and /signin sends
    // anyone holding it back to the app, so it is cleared first.
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    void signOut()
      .catch(() => undefined)
      .then(() => window.location.replace(`/signin?next=${next}`));
  }, [reason, signOut]);

  return (
    <main id="lf-main" role="status" style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: "48px 20px" }}>
      <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>Taking you to sign in…</p>
    </main>
  );
}
