import { OPERATOR } from "@/lib/operator";
import { SITE_URL, SOCIAL_PROFILES } from "@/lib/site";
import { PLANS } from "../../../convex/model/plans";

/**
 * Structured data. Emitted as a plain script tag rather than through the
 * metadata API so a page can ship several graphs at once.
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // The payload is authored in this repo, never user input.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function breadcrumb(trail: { name: string; url: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      item: t.url,
    })),
  };
}

export function faqPage(faqs: { q: string; a: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

/**
 * Livoform the form builder, operated by Space Cherries LLC. The alternate
 * name, the operator and the stable @id tell search engines which Livoform this is. Add
 * profile links to `sameAs` as they go live (LinkedIn, X, Product Hunt, G2, Capterra).
 */
export function organization(siteUrl: string) {
  return {
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: "Livoform",
    alternateName: "Livoform form builder",
    url: siteUrl,
    logo: `${siteUrl}/icon.png`,
    description:
      "An online form builder: build with AI, add logic that reads answers, take payments, and reply to every response.",
    parentOrganization: {
      "@type": "Organization",
      name: OPERATOR.name,
      legalName: OPERATOR.name,
      url: OPERATOR.url,
      address: {
        "@type": "PostalAddress",
        streetAddress: OPERATOR.street,
        addressLocality: OPERATOR.city,
        addressRegion: OPERATOR.region,
        postalCode: OPERATOR.postalCode,
        addressCountry: OPERATOR.countryCode,
      },
    },
    contactPoint: { "@type": "ContactPoint", contactType: "customer support", url: `${siteUrl}/contact` },
    sameAs: SOCIAL_PROFILES.map((p) => p.href),
  };
}

/** The site itself, tied to the organization that publishes it. */
export function website(siteUrl: string) {
  return {
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: "Livoform",
    alternateName: "Livoform form builder",
    url: `${siteUrl}/`,
    inLanguage: "en-US",
    publisher: { "@id": `${siteUrl}/#organization` },
  };
}

/**
 * Livoform as an app, with its plans and prices from the plan list: Free, Core
 * (while it is on sale) and Pro for the whole company, and Business per seat.
 */
export function softwareApp(siteUrl: string, core: boolean) {
  const perCompany = (name: string, monthly: number) => ({
    "@type": "Offer",
    name,
    price: String(monthly),
    priceCurrency: "USD",
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: String(monthly),
      priceCurrency: "USD",
      referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitText: "company per month" },
    },
    url: `${siteUrl}/pricing`,
  });
  const perSeat = (name: string, monthly: number) => ({
    "@type": "Offer",
    name,
    price: String(monthly),
    priceCurrency: "USD",
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: String(monthly),
      priceCurrency: "USD",
      referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitText: "seat per month" },
    },
    url: `${siteUrl}/pricing`,
  });
  return {
    "@type": "SoftwareApplication",
    name: "Livoform",
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Online form builder",
    publisher: { "@id": `${siteUrl}/#organization` },
    operatingSystem: "Web",
    url: `${siteUrl}/`,
    description:
      "Online form builder: build forms with AI, conditional and AI logic, quizzes, payments, AI replies to every response, analytics and exports. Free to start.",
    offers: [
      { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD", url: `${siteUrl}/pricing` },
      ...(core ? [perCompany(PLANS.core.name, PLANS.core.price.month)] : []),
      perCompany(PLANS.pro.name, PLANS.pro.price.month),
      perSeat(PLANS.business.name, PLANS.business.price.month),
    ],
    featureList: [
      "AI form builder",
      "Drag-and-drop form builder",
      "Voice recording questions",
      "Conditional logic and AI logic",
      "Calculations, scoring and quizzes",
      "Payments with Stripe",
      "AI replies to every response",
      "AI insights on responses",
      "Custom domains and branding",
      "Slack, Discord, Microsoft Teams, Google Sheets, Notion, Airtable, HubSpot and webhooks",
      "Companies with members and roles",
      "Response inbox, analytics and exports",
      "Version history",
    ],
  };
}

/** A help article, with when it last changed. */
export function article(a: { headline: string; description: string; url: string; updated: string; section?: string }) {
  return {
    "@type": "TechArticle",
    headline: a.headline,
    description: a.description,
    url: a.url,
    dateModified: a.updated,
    ...(a.section ? { articleSection: a.section } : {}),
    author: { "@type": "Organization", name: "Livoform", url: SITE_URL },
    publisher: { "@type": "Organization", name: "Livoform", url: SITE_URL, logo: `${SITE_URL}/icon.png` },
  };
}
