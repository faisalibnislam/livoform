"use client";

import { useEffect } from "react";

/**
 * Whether focusing a box on open is welcome: on a phone or tablet it throws up
 * the keyboard over what was just opened, so only a mouse and keyboard get it.
 */
export function focusOnOpen() {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

let users = 0;

/**
 * The part of the screen the keyboard leaves, as `--lf-vv-top`,
 * `--lf-vv-height` and `--lf-vv-bottom` (the keyboard's height) on the page,
 * while a sheet that needs it is open. iOS keeps the layout viewport full
 * height under the keyboard, so a sheet pinned to the bottom would sit behind
 * it; one placed from these stays above it.
 */
export function useVisibleViewport(on = true) {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!on || !vv) return;
    const root = document.documentElement;
    const set = () => {
      root.style.setProperty("--lf-vv-top", `${vv.offsetTop}px`);
      root.style.setProperty("--lf-vv-height", `${vv.height}px`);
      root.style.setProperty("--lf-vv-bottom", `${Math.max(0, window.innerHeight - vv.offsetTop - vv.height)}px`);
    };
    users++;
    set();
    vv.addEventListener("resize", set);
    vv.addEventListener("scroll", set);
    return () => {
      vv.removeEventListener("resize", set);
      vv.removeEventListener("scroll", set);
      // Two sheets can be open at once; the last to close clears them.
      if (--users > 0) return;
      root.style.removeProperty("--lf-vv-top");
      root.style.removeProperty("--lf-vv-height");
      root.style.removeProperty("--lf-vv-bottom");
    };
  }, [on]);
}
