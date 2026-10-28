"use client";

/**
 * What someone wanted to start with before they had an account: a template
 * (from a template page or Livoform AI on the website), or a form described in
 * words (the landing page's box, or Livoform AI). Kept in this browser through
 * sign-up, the emailed code and onboarding, and acted on when they reach the
 * app (PendingStart). Gone after a day. Same idea as pendingImport.ts.
 */

const KEY = "fk.pendingStart";
const DAY = 24 * 3600_000;

export type Start = { template: string } | { prompt: string };

export function keepStart(start: Start) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...start, at: Date.now() }));
  } catch {
    // Private windows can refuse storage; they start from an empty dashboard instead.
  }
}

/** The start waiting, once: reading it clears it. */
export function takeStart(): Start | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    window.localStorage.removeItem(KEY);
    const v = JSON.parse(raw) as { template?: string; prompt?: string; at?: number };
    if (!v.at || Date.now() - v.at > DAY) return null;
    if (v.template && /^[a-z0-9-]{1,80}$/.test(v.template)) return { template: v.template };
    if (v.prompt?.trim()) return { prompt: v.prompt.trim().slice(0, 500) };
    return null;
  } catch {
    return null;
  }
}
