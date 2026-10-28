import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

/**
 * What may be uploaded. Files are served from Convex's storage address, so
 * a page or script uploaded there would run on that origin if opened: those
 * are never taken, whatever a question accepts. Pictures (avatars, logos,
 * images in a form) must be pictures, and small.
 */

/**
 * Types that a browser would run or render as a page, and the names they go
 * by: anything HTML, XML (Atom, RSS and every other "+xml" render as XML,
 * where XHTML script runs), SVG or script, and any text type but the plain ones.
 */
const ACTIVE_TYPES = /(html|\/xml|\+xml|svg|javascript|ecmascript|jscript|x-shockwave)/i;
const PLAIN_TEXT = /^text\/(plain|csv|tab-separated-values|calendar|vcard|x-vcard|markdown|rtf)\b/i;
const ACTIVE_EXT = /\.(html?|xhtml|xht|svgz?|xml|js|mjs|cjs|hta|htc|shtml|xsl|xslt|atom|rss|rdf|mht|mhtml|swf)$/i;

/** Whether a stored type would be run or rendered as a page by a browser. */
export function activeType(contentType: string | undefined) {
  const type = (contentType ?? "").toLowerCase().split(";")[0]!.trim();
  return ACTIVE_TYPES.test(type) || (type.startsWith("text/") && !PLAIN_TEXT.test(type));
}

/**
 * Whether a file's first bytes are a web page, SVG, XML or script, whatever
 * type the browser claimed for it (uploads.ts, files.sniffAnswers).
 */
export function looksActive(head: Uint8Array) {
  let text = new TextDecoder("utf-8", { fatal: false }).decode(head).replace(/^\uFEFF/, "");
  // UTF-16 text: drop the zero bytes so the markup shows.
  if (head[0] === 0xff || head[0] === 0xfe || head[1] === 0) text = text.replace(/\u0000/g, "");
  return /^\s*<(!doctype\s+html|html|head|body|script|svg|\?xml|iframe|object|embed|meta|title|a\s|div|img\s|xsl:)/i.test(text);
}

/**
 * An owner's own pictures may be SVG (logos usually are): they are only
 * ever shown in <img>, where an SVG's scripts do not run. Respondents, who
 * could be anyone, cannot upload SVG at all.
 */
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif", "image/svg+xml"]);
const IMAGE_MB = 5;

/**
 * A respondent's file: refused when it is a page or a script. (The refusal
 * rolls the mutation back, so the file itself stays in storage unattached.)
 */
export async function checkRespondentFile(ctx: MutationCtx, fileId: Id<"_storage">, fileName: string | undefined) {
  const meta = await ctx.db.system.get(fileId);
  if (!meta) return;
  if (activeType(meta.contentType) || ACTIVE_EXT.test(fileName ?? "")) {
    throw new ConvexError("That kind of file can’t be uploaded here. Try a PDF, an image or a document.");
  }
}

/** A picture for an avatar, logo or form: PNG, JPEG, WebP, GIF, AVIF or SVG under 5 MB, or it is refused. */
export async function checkImage(ctx: MutationCtx, storageId: Id<"_storage">) {
  const meta = await ctx.db.system.get(storageId);
  if (!meta) throw new ConvexError("That picture did not upload. Try again.");
  if (!IMAGE_TYPES.has((meta.contentType ?? "").toLowerCase().split(";")[0]!.trim())) {
    throw new ConvexError("Use a PNG, JPEG, WebP, GIF, AVIF or SVG picture.");
  }
  if (meta.size > IMAGE_MB * 1024 * 1024) {
    throw new ConvexError(`That picture is over ${IMAGE_MB} MB. Try a smaller one.`);
  }
}
