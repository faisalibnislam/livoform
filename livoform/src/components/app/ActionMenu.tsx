"use client";

import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { IconButton, Portal } from "@/components/ui";
import { MenuList, focusFirstItem, menuItems, type MenuItem } from "@/components/ui/MenuList";

/**
 * A "more actions" menu. It renders in a portal placed from its trigger, so a
 * menu opened from a row near the bottom of the page flips above it, and no
 * card or panel it sits in can clip it. Escape and a click outside close it;
 * the arrow keys move between items. The same items, handed to
 * useContextMenu, are the row's right-click menu.
 */
export type MenuAction = MenuItem;

export function ActionMenu({ label, actions }: { label: string; actions: MenuAction[] }) {
  const trigger = useRef<HTMLSpanElement | null>(null);
  const menu = useRef<HTMLDivElement | null>(null);
  const [at, setAt] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const items = menuItems(actions);

  const close = () => setAt(null);

  useEffect(() => {
    if (!at) return;
    focusFirstItem(menu.current);
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menu.current?.contains(t) || trigger.current?.contains(t)) return;
      close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
        trigger.current?.querySelector("button")?.focus();
      }
    };
    const onScroll = () => close();
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [at]);

  function open() {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) return;
    const needed = items.length * 44 + 24;
    const below = window.innerHeight - r.bottom;
    setAt({
      top: below < needed && r.top > needed ? undefined : r.bottom + 8,
      bottom: below < needed && r.top > needed ? window.innerHeight - r.top + 8 : undefined,
      right: Math.max(8, window.innerWidth - r.right),
    });
  }

  return (
    <span ref={trigger} style={{ display: "inline-flex" }}>
      <IconButton label={label} tip aria-haspopup="menu" aria-expanded={!!at} onClick={() => (at ? close() : open())}>
        <MoreHorizontal size={16} strokeWidth={1.8} aria-hidden />
      </IconButton>
      {at && (
        <Portal>
          <MenuList
            ref={menu}
            label={label}
            items={items}
            onChoose={close}
            style={{ position: "fixed", top: at.top ?? "auto", bottom: at.bottom ?? "auto", right: at.right, zIndex: 400 }}
          />
        </Portal>
      )}
    </span>
  );
}
