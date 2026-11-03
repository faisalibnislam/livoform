import type { Metadata } from "next";
import { LegalDocument } from "@/components/site/LegalDocument";
import { JsonLd, breadcrumb } from "@/components/site/JsonLd";
import { SECURITY, SECURITY_FOOT, SECURITY_UPDATED } from "@/content/legal";
import { SHARE_IMAGE, SITE_URL } from "@/lib/site";

const TITLE = "Security";
const DESCRIPTION =
  "How Livoform protects your account, your forms and the people who answer them: sign-in, spam checks, email limits, encryption, staff access and how we build it.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/security` },
  openGraph: {
    images: [SHARE_IMAGE],
    type: "article",
    siteName: "Livoform",
    url: `${SITE_URL}/security`,
    title: `${TITLE} | Livoform`,
    description: DESCRIPTION,
  },
};

/** Plan names in the document follow whether Core is on sale; rebuilt every few minutes to notice. */
export const revalidate = 300;

export default function SecurityPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: TITLE, url: `${SITE_URL}/security` },
            ]),
          ],
        }}
      />
      <LegalDocument title={TITLE} intro={DESCRIPTION} updated={SECURITY_UPDATED} sections={SECURITY} foot={SECURITY_FOOT} />
    </>
  );
}
