import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { coreOnSale } from "@/lib/onSale";
import { withPlans } from "@/lib/planCopy";
import { templateBySlug } from "@/content/templates";

export const alt = "A Livoform form template";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

/** Plan names follow whether Core is on sale, like the page. */
export const revalidate = 300;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = withPlans(templateBySlug(slug), await coreOnSale());
  return ogImage(t ? { kicker: "Template", title: t.name, sub: t.blurb } : { kicker: "Templates", title: "Form templates" });
}
