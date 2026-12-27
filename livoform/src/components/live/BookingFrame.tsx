"use client";

import { useEffect, useRef, useState } from "react";
import { BOOKING_ORIGIN, bookingEmbed } from "../../../convex/model/booking";

/** Before the page says how tall it is, and the least and most it may ask for. */
const START = 720;
const MIN = 320;
const MAX = 4000;

/**
 * A booking step: the owner's Meetrao page, inside the form. Meetrao takes the
 * booking and keeps it; the form isn't told whether one was made, so it never
 * holds anyone back. Nothing from the form is sent to the page.
 */
export function BookingFrame({ link, title }: { link: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(START);
  const src = bookingEmbed(link);

  useEffect(() => {
    const hear = (e: MessageEvent) => {
      // Only this frame, and only while it shows Meetrao.
      if (e.origin !== BOOKING_ORIGIN || !frame.current || e.source !== frame.current.contentWindow) return;
      const data = e.data as { type?: unknown; height?: unknown } | null;
      if (data?.type !== "meetrao:height" || typeof data.height !== "number" || !Number.isFinite(data.height)) return;
      setHeight(Math.max(MIN, Math.min(MAX, Math.ceil(data.height))));
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);

  if (!src) return null;
  return (
    <>
      {title && <div className="lf-live-q-title">{title}</div>}
      <iframe
        ref={frame}
        className="lf-live-booking"
        src={src}
        title={title || "Book a time"}
        style={{ height }}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </>
  );
}
