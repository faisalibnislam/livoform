import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { coreOnSale } from "@/lib/onSale";
import { withPlans } from "@/lib/planCopy";
import { helpArticle } from "@/content/help";

export const alt = "A Livoform help article";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

/** Plan names follow whether Core is on sale, like the page. */
export const revalidate = 300;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = withPlans(helpArticle(slug), await coreOnSale());
  return ogImage(a ? { kicker: `Help · ${a.category.name}`, title: a.title, sub: a.summary } : { kicker: "Help centre", title: "Livoform help" });
}
