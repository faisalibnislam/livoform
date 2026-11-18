import type { Metadata } from "next";
import { StoryIndex } from "@/components/site/StoryPage";
import { JsonLd, breadcrumb } from "@/components/site/JsonLd";
import { INTEGRATION_PAGES } from "@/content/integrations";
import { SITE_URL } from "@/lib/site";
import { coreOnSale } from "@/lib/onSale";

const title = "Form integrations: Sheets, Notion, HubSpot, Slack";
const description =
  "Send Livoform responses to Google Sheets, Notion, Airtable, HubSpot, Slack, Discord, Microsoft Teams, Stripe and any webhook, the moment they arrive.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/integrations` },
  openGraph: { type: "website", siteName: "Livoform", url: `${SITE_URL}/integrations`, title: `${title} | Livoform`, description },
  twitter: { card: "summary_large_image", title: `${title} | Livoform`, description },
};

/** Plan names in the copy follow whether Core is on sale; the page is rebuilt every few minutes to notice. */
export const revalidate = 300;

export default async function IntegrationsPage() {
  const core = await coreOnSale();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Integrations", url: `${SITE_URL}/integrations` },
            ]),
            {
              "@type": "ItemList",
              itemListElement: INTEGRATION_PAGES.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${SITE_URL}/integrations/${p.slug}` })),
            },
          ],
        }}
      />
      <StoryIndex
        stories={INTEGRATION_PAGES}
        core={core}
        base="integrations"
        crumb="Integrations"
        title="Every response, in the tools you already use."
        lead="Livoform sends each response on to the tools you work in: a row in a sheet or database, a contact in your CRM, a message in your team’s channel, or a signed webhook to your own code."
      />
    </>
  );
}
