import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";

/**
 * The signed-in visitor's Convex token, for the static marketing pages
 * (src/components/site/SiteSession.tsx). It is what the app's pages already
 * put in their HTML for the browser, read from the same httpOnly cookie,
 * which the middleware refreshes on the way in. Never cached, and only
 * answered for Livoform's own pages (no CORS headers, and same-origin fetches
 * only).
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  // Only Livoform's own pages ask, with fetch: a request from another site, a
  // frame or a link someone followed gets nothing. Browsers that predate
  // Sec-Fetch-* headers send neither, and are answered as before.
  const site = request.headers.get("sec-fetch-site");
  const mode = request.headers.get("sec-fetch-mode");
  if ((site && site !== "same-origin") || (mode && mode !== "cors" && mode !== "same-origin")) {
    return Response.json({ token: null }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
  }
  let token: string | null = null;
  try {
    token = (await convexAuthNextjsToken()) ?? null;
  } catch {
    token = null;
  }
  return Response.json({ token }, { headers: { "Cache-Control": "private, no-store" } });
}
