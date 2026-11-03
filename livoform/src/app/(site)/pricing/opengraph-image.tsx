import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { coreOnSale } from "@/lib/onSale";
import { planText } from "@/lib/planCopy";

export const alt = "Livoform pricing";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
/** The first paid plan follows whether Core is on sale, like the page. */
export const revalidate = 300;

export default async function Image() {
  const sub = planText(
    "Unlimited forms and members on Free. {core:Core is {price:core} and Pro {price:pro} a month|Pro is {price:pro} a month} for the whole company; Business {price:business} a seat.",
    await coreOnSale(),
  );
  return ogImage({ kicker: "Pricing", title: "Free to start. Simple when you grow.", sub });
}
