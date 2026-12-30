"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, type FocusEvent, type RefObject } from "react";

/*
 * Everything on the guide that moves by itself runs through here, so one
 * button can hold the whole page still, nothing runs off screen, and nothing
 * starts for a person who has asked for reduced motion.
 */

let still = false;
const listeners = new Set<() => void>();
const listen = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

export function setStill(next: boolean) {
  still = next;
  // The CSS loops read this; see brand-guide.css.
  document.documentElement.toggleAttribute("data-bk-still", next);
  listeners.forEach((f) => f());
}
export const useStill = () => useSyncExternalStore(listen, () => still, () => false);

const REDUCED = "(prefers-reduced-motion: reduce)";
const listenReduced = (f: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", f);
  return () => mq.removeEventListener("change", f);
};
export const useReducedMotion = () =>
  useSyncExternalStore(listenReduced, () => window.matchMedia(REDUCED).matches, () => true);

/** True while `ref` is on screen and the page may move by itself. */
export function useLoop(ref: RefObject<Element | null>) {
  const held = useStill();
  const reduced = useReducedMotion();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e!.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return seen && !held && !reduced;
}

/** How long a choice stays before the loop carries on. */
const PICKED_MS = 9000;

/**
 * Steps through `count` things for as long as they are on screen. It waits
 * while the pointer or the keyboard is on them (spread `hold`), and `pick`
 * shows one for longer.
 */
export function useCycle(ref: RefObject<Element | null>, count: number, ms: number | readonly number[]) {
  const running = useLoop(ref);
  const [at, setAt] = useState({ index: 0, picked: false });
  const [over, setOver] = useState(false);
  const wait = at.picked ? PICKED_MS : typeof ms === "number" ? ms : ms[at.index]!;
  useEffect(() => {
    if (!running || over) return;
    const t = window.setTimeout(() => setAt((a) => ({ index: (a.index + 1) % count, picked: false })), wait);
    return () => window.clearTimeout(t);
  }, [running, over, at, count, wait]);
  return {
    index: at.index,
    pick: useCallback((index: number) => setAt({ index, picked: true }), []),
    hold: {
      onPointerEnter: () => setOver(true),
      onPointerLeave: () => setOver(false),
      onFocus: (e: FocusEvent) => e.target.matches(":focus-visible") && setOver(true),
      onBlur: () => setOver(false),
    },
  };
}

/** A new pick for each, never the one it has, and never the same for all. */
const reshuffle = (now: readonly number[], kinds: number) => {
  const next = now.map((n) => (n + 1 + Math.floor(Math.random() * (kinds - 1))) % kinds);
  if (next.every((n) => n === next[0])) next[0] = (next[0]! + 1) % kinds;
  return next;
};

/** Gives each of several things one of `kinds`, and mixes them again every `ms` while they are on screen. */
export function useShuffle(ref: RefObject<Element | null>, first: readonly number[], kinds: number, ms: number) {
  const running = useLoop(ref);
  const [now, setNow] = useState({ hours: first, picked: false });
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!running || over) return;
    const t = window.setTimeout(
      () => setNow((n) => ({ hours: reshuffle(n.hours, kinds), picked: false })),
      now.picked ? PICKED_MS : ms,
    );
    return () => window.clearTimeout(t);
  }, [running, over, now, kinds, ms]);
  return {
    hours: now.hours,
    running,
    set: (kind: number) => setNow((n) => ({ hours: n.hours.map(() => kind), picked: true })),
    shuffle: () => setNow((n) => ({ hours: reshuffle(n.hours, kinds), picked: true })),
    hold: { onPointerEnter: () => setOver(true), onPointerLeave: () => setOver(false) },
  };
}
