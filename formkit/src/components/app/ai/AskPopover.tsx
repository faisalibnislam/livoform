"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, X } from "lucide-react";
import { IconButton } from "@/components/ui";

/**
 * Formkit AI's chat, popping out of its launcher in the corner: a panel with
 * a shadow over the page, which stays as it is underneath - no scrim, no
 * blur. Its height stops short of the top, clear of the floating section
 * rail. Escape closes it. Used in the app, the admin console and on live
 * forms.
 *
 * The conversation keeps its newest message in view: it follows replies as
 * they arrive while the reader is at the bottom, always goes down when they
 * send something, and offers a button back down once they have scrolled up.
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
  const atEnd = useRef(true);
  const [away, setAway] = useState(false);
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
    <section className="fk-ask-pop" role="dialog" aria-label={title}>
      <header className="fk-ask-pop-head">
        <h2>{title}</h2>
        <IconButton label="Close" onClick={onClose}>
          <X size={17} strokeWidth={1.8} aria-hidden />
        </IconButton>
      </header>
      <div className="fk-ask-pop-scroll">
        <div className="fk-ask-pop-body" ref={body}>
          {children}
        </div>
        {away && (
          <button
            type="button"
            className="fk-ask-pop-down"
            aria-label="Go to the latest message"
            onClick={() => body.current?.scrollTo({ top: body.current.scrollHeight, behavior: "smooth" })}
          >
            <ArrowDown size={17} strokeWidth={2} aria-hidden />
          </button>
        )}
      </div>
      {footer && <div className="fk-ask-pop-foot">{footer}</div>}
    </section>
  );
}
