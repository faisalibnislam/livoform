"use client";

import { useDialogFocus } from "@/components/ui/useDialogFocus";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, X } from "lucide-react";
import { useVisibleViewport } from "@/lib/viewport";

/**
 * Livoform AI's chat, popping out of its launcher in the corner: a panel with
 * a shadow over the page, which stays as it is underneath - no scrim, no
 * blur. Its height stops short of the top, clear of the floating section
 * rail. Escape closes it. Used in the app, the admin console and on live
 * forms.
 *
 * The conversation keeps its newest message in view: it follows replies as
 * they arrive while the reader is at the bottom, always goes down when they
 * send something, and offers a button back down once they have scrolled up.
 *
 * On a phone it is a sheet over the whole screen, sized to what the keyboard
 * leaves so the box being typed in is never behind it.
 */
export function AskPopover({
  title,
  onClose,
  footer,
  children,
}: {
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const body = useRef<HTMLDivElement | null>(null);
  const box = useDialogFocus<HTMLElement>({ modal: false });
  const atEnd = useRef(true);
  const [away, setAway] = useState(false);
  useVisibleViewport();
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const toEnd = () => {
      el.scrollTop = el.scrollHeight;
    };
    toEnd();
    const onScroll = () => {
      const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
      atEnd.current = gap < 48;
      setAway(gap > 120);
    };
    // Something they sent always shows; anything else follows only if they were at the end.
    const sent = (n: Node) =>
      n instanceof HTMLElement && (n.dataset.from === "user" || !!n.querySelector?.('[data-from="user"]'));
    const watch = new MutationObserver((changes) => {
      if (atEnd.current || changes.some((c) => [...c.addedNodes].some(sent))) {
        atEnd.current = true;
        toEnd();
      } else onScroll();
    });
    watch.observe(el, { childList: true, subtree: true, characterData: true });
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      watch.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section ref={box} tabIndex={-1} className="lf-ask-pop" role="dialog" aria-label={title}>
      <button type="button" className="lf-ask-pop-close" aria-label={`Close ${title}`} title="Close" onClick={onClose}>
        <X size={17} strokeWidth={1.8} aria-hidden />
      </button>
      <div className="lf-ask-pop-scroll">
        <div className="lf-ask-pop-body" ref={body}>
          {children}
        </div>
        {away && (
          <button
            type="button"
            className="lf-ask-pop-down"
            aria-label="Go to the latest message"
            onClick={() => body.current?.scrollTo({ top: body.current.scrollHeight, behavior: "smooth" })}
          >
            <ArrowDown size={17} strokeWidth={2} aria-hidden />
          </button>
        )}
      </div>
      {footer && <div className="lf-ask-pop-foot">{footer}</div>}
    </section>
  );
}
