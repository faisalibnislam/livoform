/**
 * When each public page last changed, for the sitemap and for articles'
 * structured data. Search engines trust a "last modified" date only when it
 * moves with real changes, so these are set by hand when content changes,
 * never to "now".
 */
export const SITE_DATES = {
  home: "2026-10-26",
  pricing: "2026-10-26",
  templates: "2026-10-26",
  compare: "2026-10-27",
  aiFormGenerator: "2026-10-27",
  help: "2026-10-26",
  features: "2026-10-26",
  useCases: "2026-10-26",
  integrations: "2026-10-26",
  guides: "2026-10-26",
  changelog: "2026-10-29",
  brand: "2026-12-30",
  contact: "2026-10-15",
  apiDocs: "2026-10-26",
  legal: "2026-10-26",
  privacy: "2026-10-26",
  dpa: "2026-10-26",
  security: "2026-10-26",
} as const;

/** A content item's own date, or its collection's. */
export const lastMod = (own: string | undefined, fallback: string) => new Date(own ?? fallback);
