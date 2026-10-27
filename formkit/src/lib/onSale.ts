import { unstable_cache } from "next/cache";
import { fetchQuery } from "convex/nextjs";
import { api } from "@convex/_generated/api";

/**
 * Whether Core is on sale (its flag is on and its Polar products exist), for
 * marketing pages rendered on the server. If Convex can't be reached, Core
 * stays hidden.
 *
 * Convex's fetchQuery always fetches with `cache: "no-store"`, which on its own
 * turns the calling page dynamic: rendered on every request and sent as
 * `private, no-store`, so the home page and pricing never reached the CDN.
 * Caching the answer for five minutes keeps those pages static and revalidated,
 * like every other marketing page.
 */
export const coreOnSale = unstable_cache(
  async () => {
    try {
      return (await fetchQuery(api.billing.onSale, {})).core;
    } catch {
      return false;
    }
  },
  ["core-on-sale"],
  { revalidate: 300 },
);
