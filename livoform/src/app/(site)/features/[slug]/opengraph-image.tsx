import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { coreOnSale } from "@/lib/onSale";
import { withPlans } from "@/lib/planCopy";
import { featureBySlug } from "@/content/features";

export const alt = "A Livoform feature";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

/** Plan names follow whether Core is on sale, like the page. */
export const revalidate = 300;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = withPlans(featureBySlug(slug), await coreOnSale());
  return ogImage(f ? { kicker: f.kicker, title: f.title, sub: f.plan } : { kicker: "Features", title: "Livoform features" });
}
