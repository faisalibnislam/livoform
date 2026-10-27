import type { Metadata } from "next";
import { StoryIndex } from "@/components/site/StoryPage";
import { TeamCarousel } from "@/components/landing/TeamCarousel";
import { FeatureShowcase } from "@/components/site/FeatureShowcase";
import { JsonLd, breadcrumb } from "@/components/site/JsonLd";
import { FEATURE_PAGES } from "@/content/features";
import { SITE_URL } from "@/lib/site";

const description =
  "What Formkit does: Formkit AI on every screen, drag-and-drop building, logic, quizzes, AI replies, payments, Google Sheets and other connections, notifications, teams and security.";

export const metadata: Metadata = {
  title: "Form builder features",
  description,
  alternates: { canonical: `${SITE_URL}/features` },
  openGraph: { type: "website", siteName: "Formkit", url: `${SITE_URL}/features`, title: "Form builder features | Formkit", description },
  twitter: { card: "summary_large_image", title: "Formkit features", description },
};

export default function FeaturesPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Formkit", url: `${SITE_URL}/` },
              { name: "Features", url: `${SITE_URL}/features` },
            ]),
          ],
        }}
      />
      <StoryIndex
        stories={FEATURE_PAGES}
        base="features"
        crumb="Features"
        showcase={
          <FeatureShowcase
            items={FEATURE_PAGES.map(({ slug, name, icon, title, lead, plan }) => ({ slug, name, icon, title, lead, plan }))}
          />
        }
        title="Everything a form can do here."
        lead="Build a form by describing it, send each person down the right path, and act on every answer. Every feature below is live: click around and see how it works."
      >
        <TeamCarousel />
      </StoryIndex>
    </>
  );
}
