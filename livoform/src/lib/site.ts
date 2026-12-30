/** The canonical origin. Canonicals, Open Graph URLs and the sitemap read this. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://livoform.com";

/**
 * The picture a shared link shows. Every page that sets its own Open Graph or
 * Twitter metadata lists it too: a page's `openGraph` replaces the layout's
 * whole object rather than merging into it, so an image set once at the root
 * would silently vanish from those pages.
 */
export const SHARE_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "Livoform: What will your next form do? Describe it and Livoform builds it. Branch the journey. Answer every response.",
};

/** Routes the public navigation offers, in order. */
export const NAV_LINKS = [
  { id: "features", label: "Features", href: "/features" },
  { id: "templates", label: "Templates", href: "/templates" },
  { id: "pricing", label: "Pricing", href: "/pricing" },
  { id: "compare", label: "Compare", href: "/compare" },
  { id: "help", label: "Help center", href: "/help" },
] as const;

export type NavKey = (typeof NAV_LINKS)[number]["id"];

/**
 * Livoform's own profiles elsewhere. The footer links them and the Organization
 * schema lists them as `sameAs`, which is how search engines tell this Livoform
 * apart from others with the name.
 */
export const SOCIAL_PROFILES = [
  { label: "X", href: "https://x.com/livoform" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/livoform/" },
  { label: "Facebook", href: "https://www.facebook.com/livoform" },
] as const;

export const FOOTER_COLUMNS = [
  {
    heading: "PRODUCT",
    links: [
      { label: "Features", href: "/features" },
      { label: "Use cases", href: "/use-cases" },
      { label: "Integrations", href: "/integrations" },
      { label: "Templates", href: "/templates" },
      { label: "AI form generator", href: "/ai-form-generator" },
      { label: "Pricing", href: "/pricing" },
      { label: "Compare", href: "/compare" },
      { label: "Changelog", href: "/changelog" },
    ],
  },
  {
    heading: "LEARN",
    links: [
      { label: "Help center", href: "/help" },
      { label: "Getting started", href: "/help/create-first-form" },
      { label: "Logic rules", href: "/help/logic-basics" },
      { label: "Guides", href: "/guides" },
      { label: "Building with AI", href: "/help/ai-what" },
      { label: "API docs", href: "/api-docs" },
      { label: "Brand guidelines", href: "/brand" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  { heading: "FOLLOW", links: SOCIAL_PROFILES },
] as const;

/**
 * Livoform's own hosts. Any other host reaching the app is a customer's custom
 * domain (forms.acme.com), which the proxy maps onto their forms.
 */
const OWN_HOSTS = new Set(
  ["livoform.com", "www.livoform.com", "localhost", "127.0.0.1", new URL(SITE_URL).hostname].filter(Boolean),
);

export function isOwnHost(host: string) {
  return OWN_HOSTS.has(host) || host.endsWith(".vercel.app") || host.endsWith(".localhost");
}

/**
 * Where a request to a custom domain goes once the owner's plan no longer has
 * custom domains (the proxy sends it to livoform.com). forms.acme.com/<slug>
 * is that form's own livoform.com link, and a resume or results link works
 * there as it is. There is no page for a handle on its own, so anything else
 * (the domain's root included) goes to livoform.com's home page.
 */
export function lapsedDomainPath(handle: string, path: string, search = "") {
  const parts = path.split("/").filter(Boolean);
  if ((parts[0] === "r" || parts[0] === "q") && parts.length === 2) return `${path}${search}`;
  if (parts.length === 1) return `/${encodeURIComponent(handle)}/${parts[0]}${search}`;
  return "/";
}
