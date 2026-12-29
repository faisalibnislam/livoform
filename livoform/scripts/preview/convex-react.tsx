"use client";

/**
 * Stands in for `convex/react` while `LF_PREVIEW=1`.
 *
 * Only the hooks the application actually calls are here - `useQuery`,
 * `useMutation`, `useAction` and `useConvex`. Queries read the fixtures;
 * mutations log and resolve, so a click does not throw.
 */

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { changeFolders, formsList, onPreviewChange, previewChanges } from "./folders";
import { getFunctionName } from "convex/server";
import { ConvexError } from "convex/values";
import { aiReply, fixtureFor } from "./fixtures";

function nameOf(reference: unknown) {
  try {
    return getFunctionName(reference as never);
  } catch {
    return String(reference);
  }
}

/**
 * Undefined until after mount, exactly like the real thing.
 *
 * A Convex query resolves over a socket in the browser, so it has nothing to
 * give during SSR and nothing on the first client render either. Handing the
 * fixtures over any sooner would make the harness server-render data the
 * product never server-renders - which hides real hydration bugs and invents
 * fake ones.
 */
export function useQuery(reference: unknown, ...args: unknown[]) {
  // A skipped query has no answer, as in Convex.
  const skipped = args[0] === "skip";
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // ?lf_slow=2000 holds every query back, to see the loading states.
    const slow = Number(new URLSearchParams(window.location.search).get("lf_slow") ?? 0);
    const t = window.setTimeout(() => setReady(true), slow);
    return () => window.clearTimeout(t);
  }, []);
  // Like Convex, the same answer object until the data changes, so code that
  // compares answers between renders behaves as it does in the product.
  const name = nameOf(reference);
  // ?lf_refused=session-ended (or signed-out) refuses this query as requireUser does.
  if (ready && name === "forms:summary") {
    const code = new URLSearchParams(window.location.search).get("lf_refused");
    if (code) throw new ConvexError({ code, message: "Sign in to do that." });
  }
  const changes = useSyncExternalStore(onPreviewChange, previewChanges, () => 0);
  const asked = JSON.stringify(skipped ? null : (args[0] ?? {}));
  const answer = useMemo(
    () => (ready && !skipped ? (name === "forms:list" ? formsList(JSON.parse(asked)) : fixtureFor(name)) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `changes` is when a preview folder was changed
    [ready, skipped, name, asked, changes],
  );
  return answer as never;
}

export function useMutation(reference: unknown) {
  const name = nameOf(reference);
  return (async (args: unknown) => {
    console.info("[preview] mutation", name, args);
    if (name === "publicForm:submit" && new URLSearchParams(window.location.search).has("lf_reliability")) {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    // The upload flow posts to whatever this returns, so it has to be a URL.
    if (name === "users:generateUploadUrl" || name === "publicForm:uploadUrl") return "/__preview_upload";
    if (name.startsWith("folders:")) return changeFolders(name, args as never);
    if (name === "oauth:approve") {
      // ?lf_approve=2fa (or reauth, signed-out, session-ended) refuses as the server does; app is a plain message.
      const code = new URLSearchParams(window.location.search).get("lf_approve");
      if (code === "app") throw new ConvexError("This app could not be checked. Start again from the app.");
      if (code === "down") throw new Error("[CONVEX M(oauth:approve)] Server Error");
      if (code) throw new ConvexError({ code, message: "Refused." });
      return "preview-code";
    }
    const canned = fixtureFor(`mutation:${name}`);
    if (typeof canned === "function") return (canned as () => unknown)();
    return canned;
  }) as never;
}

export function useAction(reference: unknown) {
  const name = nameOf(reference);
  if (name.startsWith("billing:")) {
    // Checkout and the portal "open" back onto the Plan tab.
    return (async () => ({ url: "/app/settings?tab=plan&welcome=pro" })) as never;
  }
  if (name === "ai:run") {
    // A stand-in reply after a short wait, so the working steps show.
    return (async (args: { text: string; formId?: string; draft?: unknown }) => {
      await new Promise((r) => setTimeout(r, 1800));
      return aiReply(args);
    }) as never;
  }
  const canned = fixtureFor(`action:${name}`);
  if (canned != null) {
    return (async () => {
      await new Promise((r) => setTimeout(r, 900));
      return canned;
    }) as never;
  }
  // Not a React hook: the shim's useMutation only builds a function, and `name`
  // is fixed per call site, so the order never changes between renders.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useMutation(reference);
}

export function useConvex() {
  return {
    query: async (reference: unknown) => fixtureFor(nameOf(reference)),
    mutation: async () => null,
    action: async () => null,
  } as never;
}

export function usePaginatedQuery(reference: unknown) {
  const page = fixtureFor(nameOf(reference));
  return { results: Array.isArray(page) ? page : [], status: "Exhausted", loadMore: () => {}, isLoading: false } as never;
}

export function useConvexAuth() {
  return { isLoading: false, isAuthenticated: true };
}

export class ConvexReactClient {
  constructor(public url?: string) {}
  setAuth() {}
  clearAuth() {}
  close() {
    return Promise.resolve();
  }
}

export function ConvexProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function ConvexProviderWithAuth({ children }: { children: ReactNode; client?: unknown; useAuth?: unknown }) {
  return <>{children}</>;
}

export function Authenticated({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function Unauthenticated() {
  return null;
}

export function AuthLoading() {
  return null;
}
