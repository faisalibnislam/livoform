"use client";

import type { HTMLAttributes } from "react";
import { useDialogFocus } from "./useDialogFocus";

/** The box of a hand-drawn dialog: named by its caller, with focus handled as in Modal. */
export function DialogBox(props: HTMLAttributes<HTMLDivElement>) {
  const ref = useDialogFocus<HTMLDivElement>();
  return <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" {...props} />;
}
