import type { ErrorEvent } from "@sentry/nextjs";

/**
 * What error reports may say about where they came from. Links that carry a
 * secret (a respondent's resume link, a collaborator's invite, quiz
 * results, a receipt, a support ticket) lose the token, and every URL loses
 * its query string, which can hold prefilled answers. Request headers (an
 * API key in Authorization) never go, and email addresses and long tokens in
 * messages are masked. No user details are attached anywhere.
 */
const SECRET_PATHS = /\/(r|j|q|receipt|support)\/[^/?#]+/g;

/** Email addresses and anything that looks like a key or token, masked (as convex/model/sentry.ts does). */
export function maskText(text: string) {
  return text
    .replace(/[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}/gi, "[email]")
    .replace(/\b(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{32,}\b/g, "[token]");
}

export function scrubUrl(url: string) {
  return url.replace(/[?#].*$/, "").replace(SECRET_PATHS, "/$1/[token]");
}

/**
 * Reports nobody can act on, dropped in the browser:
 * - "EmptyRanges", from a script that an in-app browser adds to the page.
 * - A request the network cut off, or media playback stopped partway, when
 *   no code was waiting for it. A caught failure still gets reported.
 */
export function isNoise(event: ErrorEvent) {
  const [x] = event.exception?.values ?? [];
  if (!x) return false;
  const text = x.value ?? "";
  if (x.type === "ReferenceError" && /\bEmptyRanges\b/.test(text)) return true;
  if (!x.mechanism?.type?.includes("onunhandledrejection")) return false;
  if (x.type === "TypeError") return /^(Failed to fetch|Load failed|NetworkError when attempting to fetch)/.test(text);
  return x.type === "AbortError" && /^The operation was aborted/.test(text);
}

export function scrub(event: ErrorEvent): ErrorEvent {
  if (event.request?.url) event.request.url = scrubUrl(event.request.url);
  if (event.request) {
    delete event.request.query_string;
    delete event.request.cookies;
    delete event.request.data;
    delete event.request.headers;
  }
  if (event.message) event.message = maskText(event.message);
  for (const x of event.exception?.values ?? []) if (x.value) x.value = maskText(x.value);
  for (const b of event.breadcrumbs ?? []) {
    if (b.message) b.message = maskText(b.message);
    if (typeof b.data?.url === "string") b.data.url = scrubUrl(b.data.url);
    if (typeof b.data?.to === "string") b.data.to = scrubUrl(b.data.to);
    if (typeof b.data?.from === "string") b.data.from = scrubUrl(b.data.from);
  }
  delete event.user;
  return event;
}
