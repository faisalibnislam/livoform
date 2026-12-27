"use client";

import { forwardRef, type KeyboardEvent, type ReactNode } from "react";
import { useMenuFocus } from "./useDialogFocus";

/**
 * One entry in a menu: the "more actions" menus (ActionMenu) and the
 * right-click menus (ContextMenu) are both lists of these, drawn by MenuList,
 * so a form's menu reads the same whichever way it was opened.
 */
export type MenuItem = {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  tone?: "danger";
  /** A rule above this item. */
  divide?: boolean;
  disabled?: boolean;
};

/** What a surface hands over: falsy entries are dropped, so items can be conditional inline. */
export type MenuEntries = (MenuItem | null | false | undefined | "" | 0)[];

export function menuItems(entries: MenuEntries): MenuItem[] {
  const items = entries.filter((e): e is MenuItem => !!e);
  // A rule is only ever between items, never first.
  return items.map((it, i) => (i === 0 && it.divide ? { ...it, divide: false } : it));
}

/** The items a key moves focus between: enabled ones only. */
function enabled(list: HTMLElement | null) {
  return Array.from(list?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]:not([aria-disabled="true"])') ?? []);
}

/**
 * Up and Down move between items (wrapping), Home and End go to either end,
 * and a letter jumps to the next item starting with it.
 */
export function menuKeyDown(e: KeyboardEvent<HTMLElement>) {
  const items = enabled(e.currentTarget);
  if (!items.length) return;
  const i = items.indexOf(document.activeElement as HTMLButtonElement);
  let next: HTMLButtonElement | undefined;
  if (e.key === "ArrowDown") next = items[(i + 1) % items.length];
  else if (e.key === "ArrowUp") next = items[(i - 1 + items.length) % items.length];
  else if (e.key === "Home") next = items[0];
  else if (e.key === "End") next = items[items.length - 1];
  else if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const k = e.key.toLowerCase();
    const order = [...items.slice(i + 1), ...items.slice(0, i + 1)];
    next = order.find((b) => b.textContent?.trim().toLowerCase().startsWith(k));
  }
  if (!next) return;
  e.preventDefault();
  next.focus();
}

/** A menu drawn beside its button in a header: named, with focus and arrow keys as in MenuList. */
export function HeaderMenu({
  label,
  className = "lf-menu",
  children,
  ...rest
}: {
  label: string;
  className?: string;
  children: ReactNode;
  style?: React.CSSProperties;
  "data-align"?: "left" | "right";
}) {
  const ref = useMenuFocus<HTMLSpanElement>();
  return (
    <span ref={ref} className={className} role="menu" aria-label={label} onKeyDown={menuKeyDown} {...rest}>
      {children}
    </span>
  );
}

/** Focuses the first enabled item. */
export function focusFirstItem(list: HTMLElement | null) {
  enabled(list)[0]?.focus({ preventScroll: true });
}

/**
 * The menu itself: `role="menu"` holding `menuitem`s with roving focus. The
 * caller places it and decides when it closes; `onChoose` runs before the
 * item's own action, so the menu is gone by the time a dialog opens.
 */
export const MenuList = forwardRef<
  HTMLDivElement,
  {
    label: string;
    items: MenuItem[];
    onChoose: () => void;
    className?: string;
    style?: React.CSSProperties;
    head?: ReactNode;
    dir?: "rtl";
    [data: `data-${string}`]: string | undefined;
  }
>(function MenuList({ label, items, onChoose, className = "lf-menu", style, head, dir, ...rest }, ref) {
  return (
    <div
      ref={ref}
      dir={dir}
      className={className}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      style={style}
      onKeyDown={menuKeyDown}
      // The menu is ours: right-clicking it neither opens the browser's nor another.
      onContextMenu={(e) => e.preventDefault()}
      {...rest}
    >
      {head}
      {items.map((a, i) => (
        <span key={`${i}-${a.label}`} style={{ display: "contents" }}>
          {a.divide && <span className="lf-menu-rule" role="separator" />}
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="lf-menu-item"
            data-tone={a.tone}
            aria-disabled={a.disabled || undefined}
            onClick={() => {
              if (a.disabled) return;
              onChoose();
              a.onSelect();
            }}
          >
            {a.icon}
            <span className="lf-menu-label">{a.label}</span>
          </button>
        </span>
      ))}
    </div>
  );
});
