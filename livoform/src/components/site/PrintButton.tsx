"use client";

import { Printer } from "lucide-react";

/** Opens the browser's print dialog, which also saves the page as a PDF. */
export function PrintButton({ label, className }: { label: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      <Printer size={16} strokeWidth={1.8} aria-hidden /> {label}
    </button>
  );
}
