import { pinnedPost } from "@/lib/pinnedPost";

/**
 * livoform.com/api/deliver: where Convex hands a webhook delivery to be sent
 * from here, with the connection pinned to the addresses that were checked
 * (src/lib/pinnedPost.ts). Only Convex can use it: each request is signed
 * with LIVOFORM_PROXY_SECRET over its time and body, and is good for five
 * minutes (convex/connections.ts relayDelivery).
 */
export const dynamic = "force-dynamic";

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
}

function same(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export async function POST(request: Request) {
  const secret = process.env.LIVOFORM_PROXY_SECRET;
  if (!secret) return Response.json({ error: "off" }, { status: 404 });
  const raw = await request.text();
  if (raw.length > 4_000_000) return Response.json({ error: "too-big" }, { status: 413 });
  const [at, mac] = (request.headers.get("x-livoform-delivery") ?? "").split(".");
  const when = Number(at);
  if (!at || !mac || !Number.isFinite(when) || Math.abs(Date.now() - when) > 5 * 60_000 || !same(mac, await hmacHex(secret, `deliver:${at}:${raw}`))) {
    return Response.json({ error: "unsigned" }, { status: 401 });
  }
  let job: { url?: unknown; headers?: unknown; body?: unknown };
  try {
    job = JSON.parse(raw);
  } catch {
    return Response.json({ error: "bad" }, { status: 400 });
  }
  if (!job || typeof job !== "object" || Array.isArray(job) || typeof job.url !== "string" || typeof job.body !== "string" || !job.headers || typeof job.headers !== "object" || Array.isArray(job.headers)) {
    return Response.json({ error: "bad" }, { status: 400 });
  }
  const headers = Object.fromEntries(Object.entries(job.headers as Record<string, unknown>).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  return Response.json(await pinnedPost(job.url, headers, job.body), { headers: { "Cache-Control": "no-store" } });
}
