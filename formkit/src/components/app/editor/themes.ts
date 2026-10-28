/**
 * The theme a published form is painted with.
 *
 * The presets come from the design system, with one change: every dark value is
 * `#21282E`. That is Livoform's one dark colour - the handoff bundle still
 * carried `#2c3034` and `#1c2023` from an earlier pass, and they were retired.
 */

export type Theme = {
  preset: string;
  bg: string;
  surface: string;
  text: string;
  primary: string;
  radius: number;
  /** Body font. */
  font: string;
  /** Heading font. */
  heading: string;
  size: "Small" | "Medium" | "Large";
  weight: "Light" | "Regular" | "Medium" | "Bold";
  layout: "centered" | "wide" | "full" | "split";
  /** Classic: a page of questions at a time. Conversational: one at a time. */
  flow: "classic" | "conversational";
  showLogo: boolean;
  /**
   * Up to three logos that sit beside the lead one - the logo of whoever the
   * form is published under - separated by a ×.
   */
  logos: { name: string; storageId?: string }[];
  logoAlign: "left" | "center" | "right";
  logoSize: "Small" | "Medium" | "Large";
  /** Pro: a font file of the brand's own, used for headings and text. */
  customFont?: { name: string; storageId: string } | null;
  /** Pro: CSS applied inside the published form only. */
  css?: string;
};

/** Where custom CSS may load things from: Livoform's own file storage, and Google Fonts. */
const CSS_URL_OK = [
  /^https:\/\/[a-z0-9-]+\.convex\.cloud\/api\/storage\//i,
  /^https:\/\/fonts\.googleapis\.com\//i,
  /^https:\/\/fonts\.gstatic\.com\//i,
  /^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i,
];

/**
 * Custom CSS is scoped by nesting it inside the form's own root, and anything
 * that could reach outside the form or run code is taken out: a closing brace
 * with nothing open (which would end the nesting early), escapes (which can
 * spell out url( and the rest), imports, and url()s to anywhere but Livoform's
 * own files and Google Fonts.
 */
export function cleanCss(css: string | null | undefined) {
  if (!css) return "";
  const flat = css
    .slice(0, 20000)
    .replace(/\/\*[\s\S]*?(\*\/|$)/g, "")
    .replace(/\\/g, "")
    .replace(/</g, "")
    .replace(/@(import|charset|namespace)[^;{}]*;?/gi, "")
    .replace(/expression\s*\(/gi, "(")
    .replace(/-moz-binding|behavior\s*:/gi, "")
    .replace(/\u0001/g, "")
    // Functions that take a plain string as an address, past the url() check below.
    .replace(/(-webkit-)?(image-set|cross-fade|element)\s*\(/gi, "none(")
    .replace(/\bsrc\s*\(/gi, "none(")
    .replace(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi, (_whole, _q: string, href: string) =>
      CSS_URL_OK.some((ok) => ok.test(href.trim())) ? `\u0001("${href.trim()}")` : "none",
    )
    // A url( that is left is one the pattern above could not read: drop it.
    .replace(/url\(/gi, "none(")
    // Any other quoted address (image-set("https://…") and the like); the
    // allowed url()s, marked above, keep theirs.
    .replace(/(?<!\u0001\()(['"])[^'"]*\/\/[^'"]*\1/g, '""')
    .replace(/\u0001/g, "url");
  // Braces: one too many closing it ends the form's scope, so those go, and
  // any left open are closed.
  let depth = 0;
  let out = "";
  for (const ch of flat) {
    if (ch === "{") depth++;
    if (ch === "}") {
      if (depth === 0) continue;
      depth--;
    }
    out += ch;
  }
  return out + "}".repeat(depth);
}

import { INK, THEME_PRESETS } from "../../../../convex/model/themePresets";

export { THEME_PRESETS };

const DEFAULT_THEME: Theme = {
  preset: "minimal",
  bg: "#ffffff",
  surface: "#ffffff",
  text: INK,
  primary: INK,
  radius: 12,
  font: "Outfit",
  heading: "Outfit",
  size: "Medium",
  weight: "Medium",
  layout: "centered",
  flow: "classic",
  showLogo: true,
  logos: [],
  logoAlign: "center",
  logoSize: "Medium",
};

export const MAX_EXTRA_LOGOS = 3;

export const WEIGHTS: Record<Theme["weight"], number> = {
  Light: 300,
  Regular: 400,
  Medium: 500,
  Bold: 700,
};

/** The reading column each layout gives the questions, in pixels. */
export const COLUMN: Record<Theme["layout"], number | "100%"> = {
  centered: 620,
  wide: 820,
  full: "100%",
  split: 700,
};

export const LOGO_PX: Record<Theme["logoSize"], number> = { Small: 26, Medium: 36, Large: 48 };

/** Ink for text on the accent: dark on the light accents, white otherwise. */
export function buttonInk(primary: string) {
  const hex = primary.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return "#ffffff";
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 170 ? INK : "#ffffff";
}

/** A stored theme, with anything missing filled in. */
export function themeOf(stored: unknown): Theme {
  const t = { ...DEFAULT_THEME, ...((stored ?? {}) as Partial<Theme>) };
  // A theme saved before headings had their own font reads its body font.
  if (!(stored as Partial<Theme> | null)?.heading) t.heading = t.font;
  if (!Array.isArray(t.logos)) t.logos = [];
  return t;
}

/** The type scale, as a multiplier on the form's base size. */
export const SIZE_SCALE: Record<Theme["size"], number> = {
  Small: 0.92,
  Medium: 1,
  Large: 1.12,
};
