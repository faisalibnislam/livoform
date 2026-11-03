import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { coreOnSale } from "@/lib/onSale";
import { withPlans } from "@/lib/planCopy";
import { pairBySlug, rivalBySlug } from "@/content/compare";

export const alt = "Livoform compared";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

/** Plan names follow whether Core is on sale, like the page. */
export const revalidate = 300;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pair = withPlans(pairBySlug(slug), await coreOnSale());
  if (pair) {
    const [a, b] = [rivalBySlug(pair.a)?.name, rivalBySlug(pair.b)?.name];
    return ogImage({ kicker: "Compare", title: `${a} vs ${b}`, sub: "Which one to pick, and when. Free plans compared." });
  }
  const r = withPlans(rivalBySlug(slug), await coreOnSale());
  return ogImage(r ? { kicker: "Compare", title: `Livoform vs ${r.name}`, sub: r.line } : { kicker: "Compare", title: "Compare Livoform" });
}
