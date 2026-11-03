import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryPage } from "@/components/site/StoryPage";
import { USE_CASES, caseBySlug } from "@/content/features";
import { SITE_URL } from "@/lib/site";
import { coreOnSale } from "@/lib/onSale";
import { planText } from "@/lib/planCopy";

/** Plan names in the copy follow whether Core is on sale; the page is rebuilt every few minutes to notice. */
export const revalidate = 300;

export function generateStaticParams() {
  return USE_CASES.map((u) => ({ slug: u.slug }));
}

export async function generateMetadata(props: PageProps<"/use-cases/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const u = caseBySlug(slug);
  if (!u) return {};
  const url = `${SITE_URL}/use-cases/${u.slug}`;
  const core = await coreOnSale();
  const seo = planText(u.seo, core);
  const meta = planText(u.meta, core);
  return {
    title: seo,
    description: meta,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: "Livoform", url, title: `${seo} | Livoform`, description: meta },
    twitter: { card: "summary_large_image", title: `${seo} | Livoform`, description: meta },
  };
}

export default async function UseCasePage(props: PageProps<"/use-cases/[slug]">) {
  const { slug } = await props.params;
  const u = caseBySlug(slug);
  if (!u) notFound();
  return <StoryPage story={u} base="use-cases" crumb="Use cases" core={await coreOnSale()} />;
}
