import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "Compare Livoform";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({ kicker: "Compare", title: "Livoform and the form builders you know", sub: "Feature by feature, and when to pick each one." });
}
