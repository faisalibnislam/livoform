import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { rivalBySlug } from "@/content/compare";

export const alt = "Form builder alternatives compared";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = rivalBySlug(slug);
  return ogImage(
    r
      ? { kicker: "Alternatives", title: `The best ${r.name} alternatives`, sub: "Free and paid, compared on limits, logic and price." }
      : { kicker: "Alternatives", title: "Form builder alternatives" },
  );
}
