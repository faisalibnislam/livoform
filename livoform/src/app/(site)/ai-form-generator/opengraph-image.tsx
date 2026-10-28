import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "Free AI form generator";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default async function Image() {
  return ogImage({ kicker: "Free tool", title: "AI form generator", sub: "Describe a form in a sentence and see it drafted. No account needed." });
}
