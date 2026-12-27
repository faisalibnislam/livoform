/** The one address a booking step may frame. src/lib/csp.ts allows the same one. */
export const BOOKING_ORIGIN = "https://meetrao.com";

const PART = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
/** Meetrao's own pages, which are not somebody's booking link. */
const NOT_LINKS = new Set(["api", "auth", "booking", "dashboard", "embed", "help", "invite", "onboarding", "preview", "settings", "support", "team"]);

/**
 * A Meetrao booking link, by the address people share, as the page Meetrao
 * lets other sites frame. Anything else is refused, and the address is put
 * together here, so a form cannot frame an arbitrary page.
 *
 * - meetrao.com/<person>/<meeting>
 * - meetrao.com/<company>/<person>/<meeting>
 * - meetrao.com/team/<team>/<meeting>
 * - the same as meetrao.com/embed/…, from Meetrao's own snippet
 */
export function bookingEmbed(link: string): string | null {
  const text = link.trim();
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!["https:", "http:"].includes(url.protocol) || url.port || url.username || url.password) return null;
  if (url.hostname !== "meetrao.com" && url.hostname !== "www.meetrao.com") return null;

  let parts = url.pathname.split("/").filter(Boolean);
  const embedded = parts[0] === "embed";
  if (embedded) parts = parts.slice(1);
  if (!parts.every((p) => PART.test(p))) return null;

  if (parts[0] === "team") return parts.length === 3 ? `${BOOKING_ORIGIN}/embed/team/${parts[1]}/${parts[2]}` : null;
  if (NOT_LINKS.has(parts[0]?.toLowerCase() ?? "")) return null;
  if (parts.length === 2) {
    const company = embedded ? url.searchParams.get("company") : null;
    return `${BOOKING_ORIGIN}/embed/${parts[0]}/${parts[1]}${company && PART.test(company) ? `?company=${company}` : ""}`;
  }
  return parts.length === 3 && !embedded ? `${BOOKING_ORIGIN}/embed/${parts[1]}/${parts[2]}?company=${parts[0]}` : null;
}
