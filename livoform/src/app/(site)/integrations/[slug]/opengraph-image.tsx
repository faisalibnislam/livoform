import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { coreOnSale } from "@/lib/onSale";
import { withPlans } from "@/lib/planCopy";
import { integrationBySlug } from "@/content/integrations";

export const alt = "A Livoform integration";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

/** Plan names follow whether Core is on sale, like the page. */
export const revalidate = 300;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = withPlans(integrationBySlug(slug), await coreOnSale());
  return ogImage(p ? { kicker: p.kicker, title: p.title, sub: p.plan } : { kicker: "Integrations", title: "Livoform integrations" });
}
