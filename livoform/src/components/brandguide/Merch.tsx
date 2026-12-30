"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Logo } from "@/components/brand/Logo";
import { useReducedMotion } from "./loops";

const ITEMS = [
  { id: "paper", name: "Letterhead, envelope, notebook", w: 1536, h: 1024, alt: "A letterhead and a deep blue envelope with the Livoform logo, and a sky blue cloth notebook with the symbol, on a dark desk in window light" },
  { id: "tote", name: "Tote bag", w: 1122, h: 1402, alt: "A canvas tote bag with the Livoform logo, on the shoulder of a person in a blue shirt" },
  { id: "mugs", name: "Mugs", w: 1248, h: 832, alt: "A white mug reading What will you ask first? beside a black mug with the white symbol, on an oak table in morning light" },
  { id: "clothes", name: "T-shirt and shorts", w: 1248, h: 832, alt: "An ink T-shirt reading Forms people actually finish, and white shorts with a small logo at the hem, on an oak floor" },
  { id: "badge", name: "Event badge", w: 1122, h: 1402, alt: "A white event badge for Maya Ortiz with a Night Sky band and the logo" },
  { id: "bottle", name: "Water bottle", w: 864, h: 1152, alt: "A sky blue bottle with the ink logo running up its side, on a stone wall in a garden" },
  { id: "cap", name: "Cap", w: 1248, h: 832, alt: "An ink baseball cap with the white symbol stitched on the front, on a wooden bench by a window" },
  { id: "cards", name: "Business cards", w: 1536, h: 1024, alt: "A stack of ink business cards with the white logo, and a white one with a name and livoform.com, in leaf shadow" },
] as const;

/** A business card in 3D. It turns by itself, follows the pointer, and flips when pressed. */
function TurningCard() {
  const card = useRef<HTMLSpanElement | null>(null);
  const [back, setBack] = useState(false);
  const reduced = useReducedMotion();
  const tilt = (e: PointerEvent<HTMLButtonElement>) => {
    if (reduced || e.pointerType === "touch" || !card.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    card.current.style.transform = `rotateX(${-y * 26}deg) rotateY(${x * 34}deg)`;
  };
  return (
    <button
      type="button"
      className="lf-bk-card3d"
      aria-pressed={back}
      onClick={() => setBack((b) => !b)}
      onPointerMove={tilt}
      onPointerLeave={() => card.current && (card.current.style.transform = "")}
    >
      <span className="sr-only">Flip the business card: </span>
      <span ref={card} className="lf-bk-card3d-tilt">
        <span className="lf-bk-card3d-flip" data-back={back || undefined}>
          <span className="lf-bk-card3d-turn">
            <span data-face="front">
              <Logo size={40} tone="inverse" style={{ width: "54%", height: "auto" }} />
            </span>
            <span data-face="back">
              <b>Maya Ortiz</b>{" "}
              <small>livoform.com</small>
              <Logo size={40} wordmark={false} style={{ width: "13%", height: "auto" }} />
            </span>
          </span>
        </span>
      </span>
    </button>
  );
}

/** Livoform on things you can hold. */
export function Merch() {
  return (
    <div className="lf-bk-merch">
      <TurningCard />
      {ITEMS.map((m) => (
        <figure key={m.id} data-item={m.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/brand-guide/merch/${m.id}.webp`} width={m.w} height={m.h} alt={m.alt} loading="lazy" decoding="async" />
          <figcaption>{m.name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
