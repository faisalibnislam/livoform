import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "Compare Livoform";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({ kicker: "Compare", title: "Livoform and the form builders you know", sub: "An honest, feature by feature look, and when to pick each." });
}
