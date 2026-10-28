"use client";

import { useCallback, useRef } from "react";
import { solve } from "@/components/live/puzzle";

/**
 * Livoform AI for visitors (convex/siteAssistant.ts, reached through
 * /api/assistant): the request and the chat token, shared by the site
 * assistant and the AI form generator page. The token is earned once per
 * session with the bot check (Turnstile where it is set up, else a small
 * puzzle) and kept in session storage; the limits live on the server.
 */

/** A form drafted for a visitor to preview. */
export type SiteDraft = { title: string; questions: { title: string; type: string; options?: string[] }[] };

const TOKEN_KEY = "fk.siteAi";
const DEVICE_KEY = "fk.device";

/** The browser's random id, shared with live forms (LiveForm.tsx). */
function deviceId() {
  try {
    let id = window.localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

export async function callSiteAi(body: Record<string, unknown>) {
  const res = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return (await res.json().catch(() => ({}))) as Record<string, unknown>;
}

/** A chat token getter, plus the refs a <Turnstile> on the page fills in. */
export function useSiteAiToken() {
  const captcha = useRef<string | null>(null);
  const resetCaptcha = useRef<() => void>(() => {});

  const token = useCallback(async (): Promise<string> => {
    try {
      const kept = JSON.parse(window.sessionStorage.getItem(TOKEN_KEY) ?? "null") as { token: string; at: number } | null;
      if (kept && Date.now() - kept.at < 20 * 3600_000) return kept.token;
    } catch {
      /* no session storage: a new chat each time */
    }
    const started = await callSiteAi({ op: "start", deviceId: deviceId(), turnstile: captcha.current ?? undefined });
    resetCaptcha.current();
    let got = typeof started.token === "string" ? started.token : null;
    const puzzle = started.puzzle as { id: string; challenge: string; bits: number } | undefined;
    if (!got && puzzle) {
      const solved = await callSiteAi({ op: "solve", id: puzzle.id, nonce: await solve(puzzle.challenge, puzzle.bits) });
      got = typeof solved.token === "string" ? solved.token : null;
    }
    if (!got) throw new Error(typeof started.message === "string" ? started.message : "Livoform AI isn't answering right now.");
    try {
      window.sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token: got, at: Date.now() }));
    } catch {
      /* fine */
    }
    return got;
  }, []);

  /** A token the server turned away as expired is dropped, so the next call earns a new one. */
  const forget = useCallback(() => {
    try {
      window.sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* fine */
    }
  }, []);

  return { token, forget, captcha, resetCaptcha };
}
