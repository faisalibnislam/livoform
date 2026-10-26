"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "@/components/ui";

/**
 * Formkit AI's chat, popping out of its launcher in the corner: a panel with
 * a shadow over the page, which stays as it is underneath - no scrim, no
 * blur. Its height stops short of the top, clear of the floating section
 * rail. Escape closes it. Used in the app, the admin console and on live
 * forms.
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
      <div className="fk-ask-pop-body">{children}</div>
      {footer && <div className="fk-ask-pop-foot">{footer}</div>}
    </section>
  );
}
