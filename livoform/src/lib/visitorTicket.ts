import "server-only";
import { headers } from "next/headers";
import { signTicket } from "../../convex/model/visitor";

/**
 * The visitor's address, signed, for the live form's limits
 * (convex/model/visitor.ts). Live forms talk to Convex straight from the
 * browser, where Convex can't see who is calling, so a limit kept per
 * browser could be dodged by changing a made-up id. The form page is rendered
 * here, where Vercel says which address asked (x-real-ip), and hands the
 * browser this ticket; Convex checks the signature and counts by address.
 *
 * Signed with LIVOFORM_PROXY_SECRET, which Convex holds too. Without it there
 * is no ticket, and Convex counts as it always did.
 */
export async function visitorTicket(): Promise<string | null> {
  const secret = process.env.LIVOFORM_PROXY_SECRET;
  if (!secret) return null;
  const h = await headers();
  const ip = (h.get("x-real-ip") ?? h.get("x-forwarded-for") ?? "").split(",")[0]!.trim().slice(0, 64);
  return ip ? await signTicket(secret, ip) : null;
}
