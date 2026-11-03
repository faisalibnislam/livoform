import type { Metadata } from "next";
import { StoryIndex } from "@/components/site/StoryPage";
import { JsonLd, breadcrumb } from "@/components/site/JsonLd";
import { GUIDE_PAGES } from "@/content/guides";
import { SITE_URL } from "@/lib/site";
import { coreOnSale } from "@/lib/onSale";

const title = "Form guides: payments, logic and Google Sheets";
const description =
  "Step-by-step guides to building better online forms: taking payments, adding conditional logic and sending responses to Google Sheets.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/guides` },
  openGraph: { type: "website", siteName: "Livoform", url: `${SITE_URL}/guides`, title: `${title} | Livoform`, description },
  twitter: { card: "summary_large_image", title: `${title} | Livoform`, description },
};

/** Plan names in the copy follow whether Core is on sale; the page is rebuilt every few minutes to notice. */
export const revalidate = 300;

export default async function GuidesPage() {
  const core = await coreOnSale();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Guides", url: `${SITE_URL}/guides` },
            ]),
            {
              "@type": "ItemList",
              itemListElement: GUIDE_PAGES.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${SITE_URL}/guides/${p.slug}` })),
            },
          ],
        }}
      />
      <StoryIndex
        stories={GUIDE_PAGES}
        core={core}
        base="guides"
        crumb="Guides"
        title="Guides to building better forms."
        lead="Plain, step-by-step guides to the things forms are hardest to get right: taking payments, branching on answers and getting responses where you need them."
      />
    </>
  );
}
