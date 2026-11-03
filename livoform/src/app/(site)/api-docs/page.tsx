import type { Metadata } from "next";
import { LegalDocument } from "@/components/site/LegalDocument";
import { API_DOCS, API_FOOT } from "@/content/apiDocs";
import { SHARE_IMAGE, SITE_URL } from "@/lib/site";
import { JsonLd, article, breadcrumb } from "@/components/site/JsonLd";
import { SITE_DATES } from "@/lib/dates";

const TITLE = "API, AI assistants and webhooks";
const DESCRIPTION = "Build, publish and read forms from your own code or an AI assistant, on every plan, and check that webhooks really came from Livoform.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/api-docs` },
  openGraph: {
    images: [SHARE_IMAGE],
    type: "article",
    siteName: "Livoform",
    url: `${SITE_URL}/api-docs`,
    title: `${TITLE} | Livoform`,
    description: DESCRIPTION,
  },
};

/** Plan names in the document follow whether Core is on sale; rebuilt every few minutes to notice. */
export const revalidate = 300;

export default function ApiDocsPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            article({ headline: TITLE, description: DESCRIPTION, url: `${SITE_URL}/api-docs`, updated: SITE_DATES.apiDocs, section: "Developers" }),
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: TITLE, url: `${SITE_URL}/api-docs` },
            ]),
          ],
        }}
      />
      <LegalDocument
      eyebrow="DEVELOPERS"
      title={TITLE}
      intro={DESCRIPTION}
      updated={new Date(SITE_DATES.apiDocs).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
      sections={API_DOCS}
      foot={API_FOOT}
      />
    </>
  );
}
