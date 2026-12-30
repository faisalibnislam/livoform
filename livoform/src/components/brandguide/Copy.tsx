"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { copyWithToast } from "@/lib/clipboard";

/** A value to copy with a click. The text itself can still be selected. */
export function CopyValue({ value, what }: { value: string; what: string }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <span className="lf-bk-copy">
      <span>{value}</span>
      <button
        type="button"
        aria-label={`Copy ${what}, ${value}`}
        onClick={() => {
          void copyWithToast(value, `${value} copied`, (message, options) => {
            toast(message, options);
            if (options?.tone === "error") return;
            setCopied(true);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(false), 1600);
          });
        }}
      >
        {copied ? <Check size={15} strokeWidth={2.4} aria-hidden /> : <Copy size={15} strokeWidth={1.8} aria-hidden />}
      </button>
    </span>
  );
}

/** Copies a link straight to one section. */
export function CopySectionLink({ id, label }: { id: string; label: string }) {
  const toast = useToast();
  return (
    <button
      type="button"
      className="lf-bk-link"
      aria-label={`Copy a link to ${label}`}
      onClick={() => {
        const { origin, pathname } = window.location;
        void copyWithToast(`${origin}${pathname}#${id}`, "Link copied", toast);
      }}
    >
      <Link2 size={18} strokeWidth={1.8} aria-hidden />
    </button>
  );
}
