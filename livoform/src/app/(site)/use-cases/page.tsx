import type { Metadata } from "next";
import { StoryIndex } from "@/components/site/StoryPage";
import { JsonLd, breadcrumb } from "@/components/site/JsonLd";
import { USE_CASES } from "@/content/features";
import { SITE_URL } from "@/lib/site";
import { coreOnSale } from "@/lib/onSale";
import { withPlans } from "@/lib/planCopy";
import { TeamPicker, type Team } from "@/components/site/TeamPicker";
import { templateBySlug } from "@/content/templates";
import { benchTemplate } from "@/content/templateCards";

const description =
  "How agencies, schools, sales, HR, nonprofits, marketing, estate agents, restaurants and studios use Livoform, with the templates and logic for each.";

export const metadata: Metadata = {
  title: "Form builder use cases by team",
  description,
  alternates: { canonical: `${SITE_URL}/use-cases` },
  openGraph: {
    type: "website",
    siteName: "Livoform",
    url: `${SITE_URL}/use-cases`,
    title: "Form builder use cases by team | Livoform",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Livoform use cases",
    description,
  },
};

/** Plan names in the copy follow whether Core is on sale; the page is rebuilt every few minutes to notice. */
export const revalidate = 300;

/** Each team for the picker, with its plan names worked out. */
const teams = (core: boolean): Team[] =>
  withPlans(USE_CASES, core).map((u) => ({
    slug: u.slug,
    name: u.name,
    icon: u.icon,
    kicker: u.kicker,
    title: u.title,
    lead: u.lead,
    plan: u.plan,
    points: u.sections.map((s) => s.title),
    bench: u.templates
      .map(templateBySlug)
      .filter((t) => t !== null)
      .slice(0, 4)
      .map((t) => benchTemplate(withPlans(t, core)))
      .filter((b) => b !== null),
  }));

export default async function UseCasesPage() {
  const core = await coreOnSale();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Use cases", url: `${SITE_URL}/use-cases` },
            ]),
            {
              "@type": "ItemList",
              name: "Livoform use cases",
              numberOfItems: USE_CASES.length,
              itemListElement: USE_CASES.map((u, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: u.title,
                url: `${SITE_URL}/use-cases/${u.slug}`,
              })),
            },
          ],
        }}
      />
      <StoryIndex
        stories={USE_CASES}
        core={core}
        base="use-cases"
        crumb="Use cases"
        title="Forms for the way your team works."
        lead="Pick your team to see the forms people like you run on Livoform, the templates to start from and the features that save the most time."
        showcase={<TeamPicker teams={teams(core)} />}
        gridTitle="Every team, in brief"
      />
    </>
  );
}
