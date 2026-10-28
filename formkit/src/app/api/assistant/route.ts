import { signedIpHeaders } from "@/lib/signedIp";

/**
 * livoform.com/api/assistant: Livoform AI on the marketing site. The work is
 * done by the Convex deployment (convex/siteAssistant.ts); this passes each
 * request through with the caller's address, signed, which its limits count
 * against. Same-origin fetches only.
 */
const SITE = (process.env.CONVEX_SITE_URL ?? process.env.NEXT_PUBLIC_CONVEX_URL ?? "").replace(/\.convex\.cloud\/?$/, ".convex.site").replace(/\/$/, "");

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return Response.json({ error: "Not from here." }, { status: 403 });
  const body = await request.text();
  if (body.length > 8000) return Response.json({ error: "Too long." }, { status: 413 });
  const res = await fetch(`${SITE}/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await signedIpHeaders(request)) },
    body,
    cache: "no-store",
  });
  return new Response(res.body, {
    status: res.status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
