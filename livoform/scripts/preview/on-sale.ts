/**
 * Stands in for `src/lib/onSale.ts` while `LF_PREVIEW=1`, which has no Convex
 * to ask: Core is on sale when `LF_PREVIEW_CORE=1`, so the site's plan names
 * can be looked at both ways.
 */
export async function coreOnSale() {
  return process.env.LF_PREVIEW_CORE === "1";
}
