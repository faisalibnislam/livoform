import type { NextConfig } from "next";
import { REPORT_ONLY_CSP } from "./src/lib/csp";

/**
 * `LF_PREVIEW=1` swaps the Convex client for the fixture shims in
 * `scripts/preview/`, so the signed-in application can be rendered and looked
 * at without a backend. It is a development tool - `npm run preview` sets it,
 * nothing else does, and a normal build resolves the real modules.
 */
const preview = process.env.LF_PREVIEW === "1";

const previewAliases = {
  "convex/react": "./scripts/preview/convex-react.tsx",
  "convex/nextjs": "./scripts/preview/convex-nextjs.ts",
  "@convex-dev/auth/react": "./scripts/preview/auth-react.tsx",
  "@convex-dev/auth/nextjs": "./scripts/preview/auth-nextjs.tsx",
  "@convex-dev/auth/nextjs/server": "./scripts/preview/auth-nextjs-server.tsx",
  "@/lib/seedServer": "./scripts/preview/seed-server.ts",
  "@/lib/onSale": "./scripts/preview/on-sale.ts",
};

/**
 * Headers on every response. Published forms (/f/…, /<handle>/…, custom
 * domains) are meant to be embedded on other sites, so only the signed-in
 * pages, sign-in itself and the pages behind private links refuse to be
 * framed by another origin.
 */
/** Enforced everywhere, as it can't break anything Livoform does: no plugins, and no <base> tag pointing scripts elsewhere. */
const ENFORCED = "object-src 'none'; base-uri 'self'";

/** Kept out of other sites' frames, windows and resource loads. */
const ISOLATED = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // No other window keeps a handle on these pages (pop-ups they open, such as
  // a provider's sign-in, still work), and other sites can't load them as resources.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
];

/**
 * Signed-in pages: their enforced content policy, with this request's nonce
 * and frame-ancestors, comes from src/proxy.ts (src/lib/csp.ts STRICT_PATHS).
 */
const SIGNED_IN = ["/app/:path*", "/app", "/admin/:path*", "/admin", "/onboarding", "/signin", "/signup", "/connect/:path*", "/connect"];
/** Other private pages: framing refused here, alongside the safe enforced subset. */
const PRIVATE_LINKS = [
  // A respondent's own resume link, and returning from payment.
  "/r/:path*",
  "/pay/:path*",
  // Links that carry a secret: a collaborator's invite, quiz results, a receipt, a support ticket.
  "/j/:path*",
  "/q/:path*",
  "/receipt/:path*",
  "/support/:path*",
];

/** Every path but the signed-in ones, which get their policy per request. */
const NOT_SIGNED_IN = "/((?!app|admin|onboarding|signin|signup|connect).*)";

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
    ],
  },
  {
    source: NOT_SIGNED_IN,
    headers: [
      { key: "Content-Security-Policy-Report-Only", value: REPORT_ONLY_CSP },
      { key: "Content-Security-Policy", value: ENFORCED },
    ],
  },
  ...SIGNED_IN.map((source) => ({ source, headers: ISOLATED })),
  ...PRIVATE_LINKS.map((source) => ({
    source,
    headers: [...ISOLATED, { key: "Content-Security-Policy", value: `frame-ancestors 'self'; ${ENFORCED}` }],
  })),
];

/** Pages that were removed, sent on to the nearest page still there. */
const redirects: NextConfig["redirects"] = async () => [
  // Livoform's Zapier app was withdrawn; webhooks still send responses anywhere.
  { source: "/integrations/zapier", destination: "/integrations/webhooks", permanent: true },
];

/**
 * The build number, kept apart from the public version (src/content/releases):
 * the short commit Vercel built from. Read as process.env.LF_BUILD on both sides.
 */
const env = { LF_BUILD: (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) };

const nextConfig: NextConfig = preview
  ? { turbopack: { resolveAlias: previewAliases }, headers, redirects, env }
  : { headers, redirects, env };

export default nextConfig;
