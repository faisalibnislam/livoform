import { getFunctionName } from "convex/server";
import { fixtureFor } from "./fixtures";

/** Server-side reads must use fixtures too: preview never contacts Convex. */
export async function fetchQuery(reference: Parameters<typeof getFunctionName>[0]) {
  return fixtureFor(getFunctionName(reference));
}
