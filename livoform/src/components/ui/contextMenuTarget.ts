/**
 * What a right-click landed on, and where its menu goes. Kept free of React
 * so the rules can be tested on their own.
 */

const TEXT_INPUTS = new Set(["", "text", "search", "email", "url", "tel", "password", "number", "date", "time", "datetime-local", "month", "week"]);

/**
 * A place the browser's own menu is worth more than ours: typing boxes and
 * rich text keep spellcheck suggestions, autofill and paste.
 */
export function isEditable(el: Element | null): boolean {
  if (!el) return false;
  const field = el.closest("input, textarea, select, [contenteditable]");
  if (!field) return false;
  if (field instanceof HTMLInputElement) return TEXT_INPUTS.has(field.type) && !field.disabled;
  if (field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) return !field.disabled;
  return (field as HTMLElement).isContentEditable;
}

/** The link a press is on, if it goes anywhere. */
export function linkOf(el: Element | null): HTMLAnchorElement | null {
  const a = el?.closest("a[href]") as HTMLAnchorElement | null;
  if (!a) return null;
  const raw = a.getAttribute("href") ?? "";
  if (!raw || raw.startsWith("javascript:")) return null;
  return a;
}

/** The picture a press is on, when it has a real address. */
export function imageOf(el: Element | null): HTMLImageElement | null {
  const img = el?.closest("img") as HTMLImageElement | null;
  const src = img?.currentSrc || img?.src;
  return img && src ? img : null;
}

/** The text selected, when the press is on it; otherwise "". */
export function selectedTextAt(el: Element | null, sel: Selection | null = typeof window !== "undefined" ? window.getSelection() : null): string {
  if (!el || !sel || sel.isCollapsed || !sel.rangeCount) return "";
  const text = sel.toString();
  if (!text.trim()) return "";
  for (let i = 0; i < sel.rangeCount; i++) {
    if (sel.getRangeAt(i).intersectsNode(el)) return text;
  }
  return "";
}

/** A file name for a downloaded picture: the last part of its path, or "image". */
export function fileNameOf(src: string): string {
  try {
    const u = new URL(src, "https://x.invalid");
    if (u.protocol === "data:" || u.protocol === "blob:") return "image";
    const last = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() ?? "");
    return last.replace(/[\\/:*?"<>|]/g, "") || "image";
  } catch {
    return "image";
  }
}

const EDGE = 8;

/**
 * Where a menu of size w×h opens at a point: down and to the right of it, or
 * flipped to the other side when that runs off the screen, and never past
 * the edges. `rtl` opens it to the left first.
 */
export function placeAtPoint(
  x: number,
  y: number,
  w: number,
  h: number,
  vw: number,
  vh: number,
  rtl = false,
): { left: number; top: number } {
  let left = rtl ? x - w : x;
  if (rtl ? left < EDGE : left + w > vw - EDGE) left = rtl ? x : x - w;
  left = Math.max(EDGE, Math.min(left, vw - w - EDGE));
  let top = y;
  if (top + h > vh - EDGE) top = y - h;
  top = Math.max(EDGE, Math.min(top, vh - h - EDGE));
  return { left, top };
}
