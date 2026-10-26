import { fetchQuery } from "convex/nextjs";
import { api } from "@convex/_generated/api";

/**
 * Whether Core is on sale (its flag is on and its Polar products exist), for
 * marketing pages rendered on the server. Pages that call it revalidate every
 * few minutes; if Convex can't be reached, Core stays hidden.
 */
export async function coreOnSale() {
  try {
    return (await fetchQuery(api.billing.onSale, {})).core;
  } catch {
    return false;
  }
}
