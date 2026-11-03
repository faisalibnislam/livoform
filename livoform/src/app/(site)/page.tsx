import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { coreOnSale } from "@/lib/onSale";
import { JsonLd, faqPage, organization, softwareApp, website } from "@/components/site/JsonLd";
import { LANDING_FAQS } from "@/content/landing";
import { SHARE_IMAGE, SITE_URL } from "@/lib/site";
import { withPlans } from "@/lib/planCopy";

const TITLE = "Livoform: free AI form builder with logic and payments";
const DESCRIPTION =
  "Build forms with AI, add logic that reads answers, take payments and reply to every response automatically. Unlimited forms, responses and members free.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    type: "website",
    siteName: "Livoform",
    url: `${SITE_URL}/`,
    title: TITLE,
    description:
      "Describe a form and Livoform builds it. Branch the journey with logic that reads answers, take payments, and reply to every response with AI. Free to start.",
    // Named here because this openGraph replaces the root layout's, image and all.
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    site: "@livoform",
    title: TITLE,
    description: "Build forms with AI, add logic, take payments and reply to every response. Free to start.",
    images: [SHARE_IMAGE],
  },
};

/** The plans in brief show Core once it is on sale; checked every few minutes. */
export const revalidate = 300;

export default async function Home() {
  const core = await coreOnSale();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            organization(SITE_URL),
            website(SITE_URL),
            softwareApp(SITE_URL, core),
            faqPage(withPlans(LANDING_FAQS, core)),
          ],
        }}
      />
      <LandingPage core={core} />
    </>
  );
}
