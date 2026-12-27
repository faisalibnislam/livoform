import { BOOKING_ORIGIN } from "../../convex/model/booking";
import { HINT_SCRIPT } from "./viewerHintScript";

/**
 * The content policy.
 *
 * Signed-in pages (the app, admin, onboarding, sign-in, connecting an app)
 * enforce it, with a fresh nonce per request (src/proxy.ts): scripts run only
 * if Next gave them the nonce, or a script that has it loaded them
 * ('strict-dynamic'), or they are the two fixed inline scripts below, allowed
 * by their hash. Anything injected into those pages can't run, and those are
 * the pages where a script could act as the signed-in person.
 *
 * Every other page (the marketing site, which is built statically, and live
 * forms) sends the same policy report-only, so what it would block shows up
 * in Sentry first.
 */

/** The app layout's first-paint theme script, here so its hash can be allowed. */
export const APP_THEME_SCRIPT = `try{if(localStorage.getItem("fk.appTheme")==="dark")document.documentElement.dataset.appTheme="dark"}catch(e){}`;

/** Where browser reports go: Sentry's security endpoint for the project in NEXT_PUBLIC_SENTRY_DSN. */
function reportUri() {
  const m = /^https:\/\/([^@]+)@([^/]+)\/(\d+)$/.exec(process.env.NEXT_PUBLIC_SENTRY_DSN ?? "");
  return m ? `https://${m[2]}/api/${m[3]}/security/?sentry_key=${m[1]}` : null;
}

/** Everything but scripts, the same on every page. */
const REST = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https://*.convex.cloud",
  "connect-src 'self' https://*.convex.cloud wss://*.convex.cloud https://*.convex.site https://*.sentry.io https://challenges.cloudflare.com https://*.google-analytics.com https://www.googletagmanager.com",
  // Booking steps show Meetrao's pages (convex/model/booking.ts), and no other site's.
  `frame-src 'self' https://challenges.cloudflare.com https://www.youtube-nocookie.com https://player.vimeo.com ${BOOKING_ORIGIN}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
];

const report = () => (reportUri() ? [`report-uri ${reportUri()}`] : []);

/** Report-only, for statically built pages that can't carry a nonce. */
export const REPORT_ONLY_CSP = [
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://www.googletagmanager.com",
  // Chrome's "Translate this page" loads its stylesheet from gstatic, and
  // people do translate live forms.
  ...REST.map((d) => (d.startsWith("style-src ") ? `${d} https://www.gstatic.com` : d)),
  ...report(),
].join("; ");

async function sha256(text: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return `'sha256-${btoa(String.fromCharCode(...bytes))}'`;
}

let hashes: Promise<string[]> | null = null;

/** The enforced policy for a signed-in page, with this request's nonce. */
export async function strictCsp(nonce: string) {
  hashes ??= Promise.all([sha256(HINT_SCRIPT), sha256(APP_THEME_SCRIPT)]);
  // React needs eval in development only, to rebuild error stacks.
  const dev = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  return [
    `script-src 'nonce-${nonce}' 'strict-dynamic' ${(await hashes).join(" ")}${dev}`,
    ...REST,
    "frame-ancestors 'self'",
    ...report(),
  ].join("; ");
}

/** Paths whose pages enforce the policy (they render per request, so a nonce reaches them). */
export const STRICT_PATHS = /^\/(app|admin|onboarding|connect|signin|signup)(\/|$)/;
