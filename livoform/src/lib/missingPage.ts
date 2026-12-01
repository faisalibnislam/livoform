import { notFound } from "next/navigation";
import { connection } from "next/server";

/**
 * An address under a signed-in area that has no page.
 *
 * Those paths enforce the content policy with a nonce made for each request
 * (src/lib/csp.ts). Next's own 404 is built ahead of time, so its scripts
 * carry no nonce and the browser blocks every one. The `[...missing]` routes
 * in `src/app/(missing)` all render this instead: it waits for the request,
 * so the same "not found" page is drawn with the nonce on it.
 */
export async function MissingPage(): Promise<never> {
  await connection();
  notFound();
}
