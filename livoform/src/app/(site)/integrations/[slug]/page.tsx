import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryPage } from "@/components/site/StoryPage";
import { INTEGRATION_PAGES, integrationBySlug } from "@/content/integrations";
import { SITE_URL } from "@/lib/site";
import { coreOnSale } from "@/lib/onSale";
import { planText } from "@/lib/planCopy";

/** Plan names in the copy follow whether Core is on sale; the page is rebuilt every few minutes to notice. */
export const revalidate = 300;

export function generateStaticParams() {
  return INTEGRATION_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/integrations/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = integrationBySlug(slug);
  if (!p) return {};
  const url = `${SITE_URL}/integrations/${p.slug}`;
  const core = await coreOnSale();
  const seo = planText(p.seo, core);
  const meta = planText(p.meta, core);
  return {
    title: seo,
    description: meta,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: "Livoform", url, title: `${seo} | Livoform`, description: meta },
    twitter: { card: "summary_large_image", title: `${seo} | Livoform`, description: meta },
  };
}

export default async function IntegrationPage(props: PageProps<"/integrations/[slug]">) {
  const { slug } = await props.params;
  const p = integrationBySlug(slug);
  if (!p) notFound();
  return <StoryPage story={p} base="integrations" crumb="Integrations" core={await coreOnSale()} />;
}
