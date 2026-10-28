"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the main pointer is a finger. Phones and tablets keep their own
 * date, time and option pickers, which are made for thumbs; a mouse gets
 * Livoform's. The server cannot know, so it - and the first render in the
 * browser - assume a mouse, and a touch screen switches to its own picker
 * straight after: a desktop never sees a native control flash up.
 */
const QUERY = "(pointer: coarse)";

function subscribe(change: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", change);
  return () => mq.removeEventListener("change", change);
}

export function useCoarsePointer(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !!window.matchMedia?.(QUERY).matches,
    () => false,
  );
}

const noSubscription = () => () => {};

/**
 * The browser's own languages, most wanted first (["en-GB", "en"]). The
 * server writes for "en-US" and the browser corrects it once it is running.
 */
export function useBrowserLanguages(): readonly string[] {
  const joined = useSyncExternalStore(
    noSubscription,
    () => (navigator.languages?.length ? navigator.languages : [navigator.language || "en-US"]).join(","),
    () => "en-US",
  );
  return joined.split(",");
}

/** The browser's locale: what the app writes dates and times in. */
export function useBrowserLocale(): string {
  return useBrowserLanguages()[0] || "en-US";
}
