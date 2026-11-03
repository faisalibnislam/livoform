import type { Metadata } from "next";
import { LegalDocument } from "@/components/site/LegalDocument";
import { JsonLd, breadcrumb } from "@/components/site/JsonLd";
import { DPA, DPA_FOOT, DPA_UPDATED } from "@/content/legal";
import { SHARE_IMAGE, SITE_URL } from "@/lib/site";

const TITLE = "Data processing agreement";
const DESCRIPTION =
  "How Livoform handles the personal data in your forms' responses on your behalf: what we process, who helps us, how we keep it safe and when it is deleted.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/dpa` },
  openGraph: {
    images: [SHARE_IMAGE],
    type: "article",
    siteName: "Livoform",
    url: `${SITE_URL}/dpa`,
    title: `${TITLE} | Livoform`,
    description: DESCRIPTION,
  },
};

/** Plan names in the document follow whether Core is on sale; rebuilt every few minutes to notice. */
export const revalidate = 300;

export default function DpaPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: TITLE, url: `${SITE_URL}/dpa` },
            ]),
          ],
        }}
      />
      <LegalDocument title={TITLE} intro={DESCRIPTION} updated={DPA_UPDATED} sections={DPA} foot={DPA_FOOT} />
    </>
  );
}
