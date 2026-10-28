"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Every overlay renders at the end of <body>. Rendered where it is declared, a
 * fixed overlay is trapped in whatever stacking context its ancestors make,
 * and the sticky dock paints over it however high its own z-index is.
 */
const noSubscription = () => () => {};

/**
 * Renders into <body>. The server has no <body> to portal into, so while the
 * page hydrates this renders nothing, as the server did, and the portal
 * appears straight after; mounted any later (a click), it appears at once.
 */
export function Portal({ children }: { children: ReactNode }) {
  const ready = useSyncExternalStore(noSubscription, () => true, () => false);
  return ready ? createPortal(children, document.body) : null;
}
