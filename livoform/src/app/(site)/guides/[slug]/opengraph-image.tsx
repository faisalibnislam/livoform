import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { coreOnSale } from "@/lib/onSale";
import { withPlans } from "@/lib/planCopy";
import { guideBySlug } from "@/content/guides";

export const alt = "A Livoform guide";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

/** Plan names follow whether Core is on sale, like the page. */
export const revalidate = 300;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = withPlans(guideBySlug(slug), await coreOnSale());
  return ogImage(p ? { kicker: p.kicker, title: p.title, sub: p.plan } : { kicker: "Guides", title: "Livoform guides" });
}
