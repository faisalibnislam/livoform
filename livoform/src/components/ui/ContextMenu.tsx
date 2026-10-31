"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ArrowLeft, ArrowRight, Copy, Download, ExternalLink, Image as ImageIcon, Link2, Mail, Phone, RotateCw } from "lucide-react";
import { Portal } from "./Portal";
import { useToast } from "./Toast";
import { MenuList, focusFirstItem, menuItems, type MenuEntries, type MenuItem } from "./MenuList";
import { fileNameOf, imageOf, isEditable, linkOf, placeAtPoint, selectedTextAt } from "./contextMenuTarget";
import { skinStyle } from "./popover";
import { copyWithToast } from "@/lib/clipboard";
import { useVisibleViewport } from "@/lib/viewport";

/**
 * Livoform's own right-click menu, everywhere: the app, the admin console,
 * the marketing site and published forms.
 *
 * - A surface with actions of its own (a form card, a response, a question)
 *   spreads `useContextMenu()(() => items)` on its element.
 * - Anywhere else a small menu fits what was clicked: a link, a picture,
 *   selected text, or the page itself.
 * - Typing boxes and rich text keep the browser's menu, for spellcheck and
 *   paste, and Shift + right-click always gives the browser's menu.
 * - A long press on a touch screen opens the same menu as a bottom sheet;
 *   in plain text it is left to select words, as it always has.
 * - Shift+F10 and the Menu key open it for whatever has focus.
 */

type Source = "mouse" | "touch" | "keyboard";

type Open = {
  x: number;
  y: number;
  label: string;
  title?: string;
  items: MenuItem[];
  source: Source;
  rtl: boolean;
  skin?: CSSProperties;
  /** Where focus goes back to when it closes. */
  returnTo: HTMLElement | null;
};

type Options = {
  /** The menu's accessible name, e.g. "Actions for Job application". */
  label?: string;
  /** Shown at the top of the sheet on a touch screen: what the menu is for. */
  title?: string;
};

type Ctx = { openFor: (e: MouseEvent, entries: MenuEntries, opts?: Options) => boolean };

const ContextMenuContext = createContext<Ctx | null>(null);

/**
 * A synthetic "contextmenu" this module dispatched itself (a long press, or
 * Shift+F10), and when the last menu it opened that way appeared: a phone
 * that fires its own event for the same long press is then ignored.
 */
let synthetic: Source | null = null;
let syntheticOpenedAt = Number.NEGATIVE_INFINITY;
let lastPointer: string = "mouse";

/**
 * Props for an element with a menu of its own. One call per component; call
 * the function it returns once per row.
 *
 *   const menu = useContextMenu();
 *   <div {...menu(() => [{ label: "Rename", icon, onSelect }], { label: "Actions for X" })}>
 */
export function useContextMenu() {
  const ctx = useContext(ContextMenuContext);
  return useCallback(
    (getItems: () => MenuEntries, opts?: Options) => ({
      "data-cmenu": "",
      onContextMenu: (e: React.MouseEvent<HTMLElement>) => {
        ctx?.openFor(e.nativeEvent, getItems(), opts);
      },
    }),
    [ctx],
  );
}

/** What useContextMenu's function returns: spread it on the element. */
export type ContextMenuProps = ReturnType<ReturnType<typeof useContextMenu>>;

/**
 * "Open" and "Open in new tab" for something that lives at an address in the
 * app. `go` is the surface's own way there (usually router.push).
 */
export function openItems(href: string, go: () => void, label = "Open"): MenuItem[] {
  return [
    { label, icon: <ArrowRight size={16} aria-hidden />, onSelect: go },
    { label: "Open in new tab", icon: <ExternalLink size={16} aria-hidden />, onSelect: () => window.open(href, "_blank", "noopener") },
  ];
}

function sourceOf(e: MouseEvent): Source {
  if (synthetic) return synthetic;
  if (lastPointer === "touch") return "touch";
  // A Menu key the browser turned into a contextmenu itself: no button, no point.
  if (e.button !== 2 && e.clientX === 0 && e.clientY === 0) return "keyboard";
  return "mouse";
}

/** The form's look, when the press is on a published form (FormRunner's Shell). */
function skinAt(el: Element): CSSProperties | undefined {
  const live = el.closest<HTMLElement>(".lf-live");
  if (!live) return undefined;
  const cs = getComputedStyle(live);
  const bg = cs.backgroundColor && !/rgba\(.*,\s*0\)|transparent/.test(cs.backgroundColor) ? cs.backgroundColor : "#ffffff";
  const accent = cs.getPropertyValue("--lf-live-accent").trim() || "#2f6fed";
  return skinStyle({ bg, ink: cs.color, accent, accentInk: "#fff", radius: 12 }, cs.fontFamily);
}

function focusableAt(el: Element | null): HTMLElement | null {
  const f = el?.closest<HTMLElement>('a[href], button, [tabindex]:not([tabindex="-1"]), [data-cmenu]');
  return f ?? (document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null);
}

export function ContextMenuProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [open, setOpen] = useState<Open | null>(null);
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  });

  const close = useCallback((restore = true) => {
    const was = openRef.current;
    setOpen(null);
    if (!restore || !was?.returnTo?.isConnected) return;
    // Only when focus was in the menu (or nowhere); a click elsewhere keeps its own.
    requestAnimationFrame(() => {
      const a = document.activeElement;
      if (!a || a === document.body || !a.isConnected) was.returnTo?.focus({ preventScroll: true });
    });
  }, []);

  const show = useCallback((e: MouseEvent, items: MenuItem[], opts?: Options) => {
    const target = e.target instanceof Element ? e.target : document.body;
    const source = sourceOf(e);
    let { clientX: x, clientY: y } = e;
    if (source === "keyboard") {
      const r = target === document.body ? null : target.getBoundingClientRect();
      x = r ? r.left + Math.min(r.width / 2, 24) : window.innerWidth / 2;
      y = r ? r.bottom : window.innerHeight / 3;
    }
    // Selected text under the press can always be copied, whatever else the menu has.
    const text = selectedTextAt(target);
    const withCopy: MenuItem[] = text
      ? [{ label: "Copy", icon: <Copy size={16} aria-hidden />, onSelect: () => copyWithToast(text, "Copied", toast) }, ...items.map((it, i) => (i === 0 ? { ...it, divide: true } : it))]
      : items;
    if (synthetic) syntheticOpenedAt = performance.now();
    setOpen({
      x,
      y,
      label: opts?.label ?? "Menu",
      title: opts?.title,
      items: withCopy,
      source,
      rtl: getComputedStyle(target).direction === "rtl",
      skin: skinAt(target),
      returnTo: focusableAt(target),
    });
  }, [toast]);

  /** The menu for a surface. Returns whether it opened (and so took the event). */
  const openFor = useCallback<Ctx["openFor"]>(
    (e, entries, opts) => {
      if (e.defaultPrevented) return false; // a surface inside this one already has it
      if (e.shiftKey && !synthetic) return false; // Shift + right-click: the browser's own
      if (isEditable(e.target as Element)) return false;
      const items = menuItems(entries);
      if (!items.length) return false;
      e.preventDefault();
      show(e, items, opts);
      return true;
    },
    [show],
  );

  // The menu for everything else, and the inputs that open one.
  useEffect(() => {
    let press: { timer: number; x: number; y: number; target: Element } | null = null;
    let swallowUntil = 0;

    const cancelPress = () => {
      if (press) window.clearTimeout(press.timer);
      press = null;
    };

    const onContextMenu = (e: MouseEvent) => {
      cancelPress();
      // The phone's own event for a long press this module already answered.
      if (!synthetic && e.isTrusted && performance.now() - syntheticOpenedAt < 800) {
        e.preventDefault();
        return;
      }
      if (e.defaultPrevented) return;
      if (e.shiftKey && !synthetic) return;
      const target = e.target instanceof Element ? e.target : null;
      if (!target || isEditable(target)) return;
      const source = sourceOf(e);
      const items = genericItems(target, toast);
      // A long press on plain text selects it; only a link or a picture gets a menu.
      if (source === "touch" && !linkOf(target) && !imageOf(target)) return;
      e.preventDefault();
      show(e, items, { label: linkOf(target) ? "Link" : imageOf(target) ? "Image" : "Page" });
    };

    const fire = () => {
      if (!press) return;
      const { x, y, target } = press;
      press = null;
      synthetic = "touch";
      const ev = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window });
      target.dispatchEvent(ev);
      synthetic = null;
      // The finger lifting must not also tap the card the menu is for.
      if (ev.defaultPrevented) swallowUntil = Number.POSITIVE_INFINITY;
    };

    const onPointerDown = (e: PointerEvent) => {
      lastPointer = e.pointerType || "mouse";
      cancelPress();
      if (e.pointerType !== "touch" || !e.isPrimary) return;
      const target = e.target instanceof Element ? e.target : null;
      if (!target || isEditable(target) || target.closest('[role="menu"]')) return;
      press = { timer: window.setTimeout(fire, 500), x: e.clientX, y: e.clientY, target };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) cancelPress();
    };
    const onPointerUp = () => {
      cancelPress();
      if (swallowUntil === Number.POSITIVE_INFINITY) swallowUntil = performance.now() + 450;
    };
    // Wherever it lands: the sheet rises under the finger, and lifting it must
    // not choose whichever item is now beneath.
    const onClick = (e: MouseEvent) => {
      if (performance.now() > swallowUntil) return;
      swallowUntil = 0;
      e.preventDefault();
      e.stopPropagation();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const menuKey = e.key === "ContextMenu" || (e.shiftKey && e.key === "F10");
      if (!menuKey || e.defaultPrevented) return;
      const el = document.activeElement instanceof Element ? document.activeElement : document.body;
      if (isEditable(el) || el.closest('[role="menu"]')) return;
      e.preventDefault();
      synthetic = "keyboard";
      el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, view: window }));
      synthetic = null;
      // Some browsers fire their own contextmenu straight after the key.
      syntheticOpenedAt = performance.now();
    };

    // On window, so React's own handlers (on the document) have had their turn.
    window.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", onPointerUp, true);
    window.addEventListener("pointercancel", cancelPress, true);
    window.addEventListener("scroll", cancelPress, true);
    window.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      cancelPress();
      window.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove, true);
      window.removeEventListener("pointerup", onPointerUp, true);
      window.removeEventListener("pointercancel", cancelPress, true);
      window.removeEventListener("scroll", cancelPress, true);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [show, toast]);

  const value = useMemo(() => ({ openFor }), [openFor]);

  return (
    <ContextMenuContext.Provider value={value}>
      {children}
      {open && <OpenMenu key={`${open.x},${open.y},${open.label}`} open={open} close={close} />}
    </ContextMenuContext.Provider>
  );
}

function OpenMenu({ open, close }: { open: Open; close: (restore?: boolean) => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const sheet = open.source === "touch";
  const [pos, setPos] = useState<CSSProperties>({ position: "fixed", top: 0, left: 0, visibility: "hidden" });
  useVisibleViewport(sheet);

  // Measured where it is drawn, then placed, all before the first paint.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || sheet) return;
    const { left, top } = placeAtPoint(open.x, open.y, el.offsetWidth, el.offsetHeight, window.innerWidth, window.innerHeight, open.rtl);
    setPos({ position: "fixed", left, top });
  }, [open, sheet]);

  // Focus once it can take it (a hidden element cannot): the first item from
  // the keyboard, the menu itself otherwise, so the arrow keys still work.
  const placed = sheet || pos.visibility !== "hidden";
  useEffect(() => {
    const el = ref.current;
    if (!placed || !el) return;
    if (open.source === "keyboard") focusFirstItem(el);
    else el.focus({ preventScroll: true });
  }, [placed, open.source]);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (ref.current?.contains(e.target as Node)) return;
      close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === "Tab") {
        e.preventDefault();
        close();
      }
    };
    // The page scrolling away closes it, but not the tail of a scroll that
    // was already easing to a stop when it opened.
    const openedAt = performance.now();
    const onScroll = (e: Event) => {
      if (sheet || ref.current?.contains(e.target as Node) || performance.now() - openedAt < 250) return;
      close(false);
    };
    const onResize = () => {
      if (!sheet) close(false);
    };
    const onBlur = () => close(false);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("blur", onBlur);
    };
  }, [close, sheet]);

  return (
    <Portal>
      {sheet && <div className="lf-cmenu-scrim" aria-hidden onPointerDown={() => close(false)} />}
      <MenuList
        ref={ref}
        className="lf-menu lf-cmenu"
        label={open.label}
        items={open.items}
        onChoose={() => close()}
        data-sheet={sheet ? "true" : undefined}
        data-skin={open.skin ? "true" : undefined}
        dir={open.rtl ? "rtl" : undefined}
        style={sheet ? { ...open.skin } : { ...pos, ...open.skin }}
        head={sheet && open.title ? <div className="lf-menu-head lf-cmenu-title">{open.title}</div> : undefined}
      />
    </Portal>
  );
}

type Toast = ReturnType<typeof useToast>;

/** Whether the browser can go back or forward, where it says (the Navigation API); otherwise assume it can. */
function canGo(dir: "back" | "forward") {
  const nav = (window as unknown as { navigation?: { canGoBack?: boolean; canGoForward?: boolean } }).navigation;
  const v = dir === "back" ? nav?.canGoBack : nav?.canGoForward;
  return v ?? (dir === "back" ? history.length > 1 : true);
}

/** The menu for a link, a picture, or the page: what the browser's own would mostly be used for. */
export function genericItems(target: Element, toast: Toast): MenuItem[] {
  const a = linkOf(target);
  const img = imageOf(target);
  const items: MenuItem[] = [];

  if (a) {
    const href = a.href;
    const raw = a.getAttribute("href") ?? "";
    if (raw.startsWith("mailto:")) {
      const address = decodeURIComponent(raw.slice(7).split("?")[0]);
      items.push(
        { label: "Send email", icon: <Mail size={16} aria-hidden />, onSelect: () => a.click() },
        { label: "Copy email address", icon: <Copy size={16} aria-hidden />, onSelect: () => copyWithToast(address, "Email address copied", toast) },
      );
    } else if (raw.startsWith("tel:")) {
      const number = decodeURIComponent(raw.slice(4));
      items.push(
        { label: "Call", icon: <Phone size={16} aria-hidden />, onSelect: () => a.click() },
        { label: "Copy phone number", icon: <Copy size={16} aria-hidden />, onSelect: () => copyWithToast(number, "Phone number copied", toast) },
      );
    } else {
      items.push(
        // The link's own click, so an in-app link still navigates without a reload.
        { label: "Open link", icon: <ArrowRight size={16} aria-hidden />, onSelect: () => a.click() },
        { label: "Open in new tab", icon: <ExternalLink size={16} aria-hidden />, onSelect: () => window.open(href, "_blank", "noopener") },
        { label: "Copy link", icon: <Link2 size={16} aria-hidden />, onSelect: () => copyWithToast(href, "Link copied", toast) },
      );
    }
  }

  if (img) {
    const src = img.currentSrc || img.src;
    const local = src.startsWith("data:") || src.startsWith("blob:");
    const first = items.length;
    if (!local) {
      items.push(
        { label: "Open image in new tab", icon: <ImageIcon size={16} aria-hidden />, onSelect: () => window.open(src, "_blank", "noopener") },
        { label: "Copy image address", icon: <Link2 size={16} aria-hidden />, onSelect: () => copyWithToast(src, "Image address copied", toast) },
      );
    }
    items.push({ label: "Download image", icon: <Download size={16} aria-hidden />, onSelect: () => downloadImage(src, toast) });
    // A picture inside a link: its items under a rule.
    if (first > 0) items[first] = { ...items[first], divide: true };
  }

  if (!a && !img) {
    items.push(
      { label: "Back", icon: <ArrowLeft size={16} aria-hidden />, onSelect: () => history.back(), disabled: !canGo("back") },
      { label: "Forward", icon: <ArrowRight size={16} aria-hidden />, onSelect: () => history.forward(), disabled: !canGo("forward") },
      { label: "Reload", icon: <RotateCw size={16} aria-hidden />, onSelect: () => location.reload() },
      { label: "Copy page link", icon: <Link2 size={16} aria-hidden />, onSelect: () => copyWithToast(location.href, "Link copied", toast), divide: true },
    );
  }
  return items;
}

/**
 * Saves a picture under its own name. A picture from another site that does
 * not allow it to be read opens in a new tab instead, to be saved from there.
 */
async function downloadImage(src: string, toast: Toast) {
  const save = (url: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = fileNameOf(src);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };
  try {
    const blob = await (await fetch(src, { mode: "cors" })).blob();
    const url = URL.createObjectURL(blob);
    save(url);
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } catch {
    window.open(src, "_blank", "noopener");
    toast("The image opened in a new tab", { detail: "Save it from there." });
  }
}
