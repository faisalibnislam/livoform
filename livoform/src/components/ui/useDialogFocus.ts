"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Gives focus back to what had it, unless something else has taken it since. */
function giveBack(to: Element | null) {
  if (!(to instanceof HTMLElement) || !to.isConnected) return;
  const now = document.activeElement;
  if (!now || now === document.body || !now.isConnected) to.focus({ preventScroll: true });
}

/**
 * Keyboard focus for a modal dialog or drawer.
 *
 * It moves inside when the dialog opens (to the dialog itself, unless a field
 * in it already took focus), Tab stays inside, and closing gives it back to the
 * control that opened it. Put the ref on the `role="dialog"` element, with
 * `tabIndex={-1}`. A panel that is not modal passes `modal: false`, so Tab can
 * leave it.
 */
export function useDialogFocus<T extends HTMLElement>({ modal = true }: { modal?: boolean } = {}): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  // Read while rendering: by the time effects run, an autoFocus field has it.
  const [opener] = useState(() => (typeof document === "undefined" ? null : document.activeElement));

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    // Opened from a menu, the item is gone by now and its trigger has focus.
    const before = opener?.isConnected && opener !== document.body ? opener : document.activeElement;
    if (!box.contains(document.activeElement)) box.focus({ preventScroll: true });

    const onTab = (e: KeyboardEvent) => {
      if (!modal || e.key !== "Tab") return;
      const at = document.activeElement;
      // Focus in a list or calendar this dialog opened elsewhere is left alone.
      if (at && at !== document.body && !box.contains(at)) return;
      const stops = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (!first || !last) {
        e.preventDefault();
        return;
      }
      if (e.shiftKey ? at === first || at === box : at === last || at === document.body) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", onTab);
    return () => {
      document.removeEventListener("keydown", onTab);
      // After React has taken the dialog away, so its own focus is gone.
      window.setTimeout(() => giveBack(before), 0);
    };
  }, [opener, modal]);

  return ref;
}

/** A menu beside its button: the first item has focus while it is open, and the button gets it back. */
export function useMenuFocus<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  // Read while rendering: development runs effects twice, and by the second run an item has it.
  const [opener] = useState(() => (typeof document === "undefined" ? null : document.activeElement));
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus({ preventScroll: true });
    return () => {
      window.setTimeout(() => giveBack(opener), 0);
    };
  }, [opener]);
  return ref;
}
