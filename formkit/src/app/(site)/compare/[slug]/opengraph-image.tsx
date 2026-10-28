import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { pairBySlug, rivalBySlug } from "@/content/compare";

export const alt = "Livoform compared";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pair = pairBySlug(slug);
  if (pair) {
    const [a, b] = [rivalBySlug(pair.a)?.name, rivalBySlug(pair.b)?.name];
    return ogImage({ kicker: "Compare", title: `${a} vs ${b}`, sub: "Which one to pick, and when. Free plans compared." });
  }
  const r = rivalBySlug(slug);
  return ogImage(r ? { kicker: "Compare", title: `Livoform vs ${r.name}`, sub: r.line } : { kicker: "Compare", title: "Compare Livoform" });
}
