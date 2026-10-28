import { sameText } from "./callerIp";

/**
 * The visitor's address from the ticket a live form's page was rendered with
 * (src/lib/visitorTicket.ts): "v1.<address>.<time>.<signature>", signed with
 * LIVOFORM_PROXY_SECRET. Null when there is no ticket, it isn't Livoform's, or
 * it is more than a day old. The address is only ever used as a rate-limit
 * key; it is not stored with anything.
 */
const TICKET_MS = 24 * 60 * 60_000;

async function mac(secret: string, ip: string, at: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`visitor:${ip}:${at}`)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** A ticket for `ip`, made where the visitor's address is known (src/lib/visitorTicket.ts). */
export async function signTicket(secret: string, ip: string, now = Date.now()) {
  const at = now.toString(36);
  return `v1.${btoa(ip).replace(/=+$/, "")}.${at}.${await mac(secret, ip, at)}`;
}

export async function ticketAddress(ticket: string | undefined): Promise<string | null> {
  const secret = process.env.LIVOFORM_PROXY_SECRET;
  if (!secret || !ticket || ticket.length > 300) return null;
  const [version, ipPart, at, sig] = ticket.split(".");
  if (version !== "v1" || !ipPart || !at || !sig) return null;
  let ip: string;
  try {
    ip = atob(ipPart);
  } catch {
    return null;
  }
  const when = parseInt(at, 36);
  if (!Number.isFinite(when) || Math.abs(Date.now() - when) > TICKET_MS) return null;
  return sameText(sig, await mac(secret, ip, at)) ? ip : null;
}
