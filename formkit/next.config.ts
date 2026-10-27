import type { NextConfig } from "next";

/**
 * `FK_PREVIEW=1` swaps the Convex client for the fixture shims in
 * `scripts/preview/`, so the signed-in application can be rendered and looked
 * at without a backend. It is a development tool - `npm run preview` sets it,
 * nothing else does, and a normal build resolves the real modules.
 */
const preview = process.env.FK_PREVIEW === "1";

const previewAliases = {
  "convex/react": "./scripts/preview/convex-react.tsx",
  "@convex-dev/auth/react": "./scripts/preview/auth-react.tsx",
  "@convex-dev/auth/nextjs": "./scripts/preview/auth-nextjs.tsx",
  "@convex-dev/auth/nextjs/server": "./scripts/preview/auth-nextjs-server.tsx",
  "@/lib/seedServer": "./scripts/preview/seed-server.ts",
};

/**
 * Headers on every response. Published forms (/f/…, /<handle>/…, custom
 * domains) are meant to be embedded on other sites, so only the signed-in
 * pages, sign-in itself and the pages behind private links refuse to be
 * framed by another origin.
 */
/** Enforced everywhere, as it can't break anything Formkit does: no plugins, and no <base> tag pointing scripts elsewhere. */
const ENFORCED = "object-src 'none'; base-uri 'self'";

const NO_FRAMING = [
  // The same header key as below wins on these paths, so it carries both.
  { key: "Content-Security-Policy", value: `frame-ancestors 'self'; ${ENFORCED}` },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // No other window keeps a handle on these pages (pop-ups they open, such as
  // a provider's sign-in, still work), and other sites can't load them as resources.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
];
const PRIVATE_PAGES = [
  "/app/:path*",
  "/app",
  "/admin/:path*",
  "/admin",
  "/onboarding",
  "/signin",
  "/signup",
  // App sign-in consent, a respondent's own resume link, and returning from payment.
  "/connect/:path*",
  "/connect",
  "/r/:path*",
  "/pay/:path*",
  // Links that carry a secret: a collaborator's invite, quiz results, a receipt, a support ticket.
  "/j/:path*",
  "/q/:path*",
  "/receipt/:path*",
  "/support/:path*",
];

/**
 * Where browser reports of the content policy go: Sentry's security endpoint
 * for the project in NEXT_PUBLIC_SENTRY_DSN (https://KEY@HOST/PROJECT).
 */
function reportUri() {
  const m = /^https:\/\/([^@]+)@([^/]+)\/(\d+)$/.exec(process.env.NEXT_PUBLIC_SENTRY_DSN ?? "");
  return m ? `https://${m[2]}/api/${m[3]}/security/?sentry_key=${m[1]}` : null;
}

/**
 * The content policy, sent report-only for now: browsers report what it
 * would block (to Sentry) without blocking anything, so anything missed shows
 * up before it is enforced.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https://*.convex.cloud",
  "connect-src 'self' https://*.convex.cloud wss://*.convex.cloud https://*.convex.site https://*.sentry.io https://challenges.cloudflare.com https://*.google-analytics.com https://www.googletagmanager.com",
  "frame-src 'self' https://challenges.cloudflare.com https://www.youtube-nocookie.com https://player.vimeo.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(reportUri() ? [`report-uri ${reportUri()}`] : []),
].join("; ");

const headers: NextConfig["headers"] = async () => [
  {
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      // Voice and video answers need the microphone and camera; nothing needs more.
      {
        key: "Permissions-Policy",
        value: "camera=(self), microphone=(self), geolocation=(), payment=(self), usb=(), serial=(), bluetooth=(), browsing-topics=()",
      },
      { key: "Content-Security-Policy-Report-Only", value: CSP },
      { key: "Content-Security-Policy", value: ENFORCED },
    ],
  },
  ...PRIVATE_PAGES.map((source) => ({ source, headers: NO_FRAMING })),
];

/** Pages that were removed, sent on to the nearest page still there. */
const redirects: NextConfig["redirects"] = async () => [
  // Formkit's Zapier app was withdrawn; webhooks still send responses anywhere.
  { source: "/integrations/zapier", destination: "/integrations/webhooks", permanent: true },
];

const nextConfig: NextConfig = preview
  ? { turbopack: { resolveAlias: previewAliases }, headers, redirects }
  : { headers, redirects };

export default nextConfig;
