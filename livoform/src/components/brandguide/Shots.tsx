"use client";

import { useRef } from "react";
import { useCycle } from "./loops";

type Shot = {
  src: string;
  width: number;
  height: number;
  alt: string;
  title: string;
  phone?: boolean;
  /** Each with where its pin sits, in percent of the picture. */
  notes: { x: number; y: number; text: string }[];
};

const SHOTS: Shot[] = [
  {
    src: "/brand-guide/home.webp", width: 1600, height: 1000, title: "Home page",
    alt: "The Livoform home page: a white headline on the Night Sky under a dark header",
    notes: [
      { x: 14.8, y: 7, text: "White logo, left of the dark header." },
      { x: 66.5, y: 43, text: "A word of the headline sits in a field." },
      { x: 38, y: 71, text: "White for the main action, outline for the other." },
    ],
  },
  {
    src: "/brand-guide/dashboard.webp", width: 1600, height: 1000, title: "Dashboard",
    alt: "The Livoform dashboard in the morning, with four number cards under a sunrise header",
    notes: [
      { x: 42, y: 21, text: "The sky follows the time of day." },
      { x: 23, y: 33, text: "The open tab joins the page." },
      { x: 66, y: 64.5, text: "Numbers are large and thin." },
    ],
  },
  {
    src: "/brand-guide/feature.webp", width: 1600, height: 1000, title: "Feature page",
    alt: "The logic page: headline on the left, a working product scene on the right",
    notes: [
      { x: 46, y: 32, text: "One plain sentence, tight and bold." },
      { x: 94, y: 24, text: "The picture is the product itself." },
      { x: 4, y: 84, text: "White cards on paper, with a thin blue ring." },
    ],
  },
  {
    src: "/brand-guide/email.webp", width: 1100, height: 1229, title: "Email",
    alt: "A Livoform email with a six digit sample code, the white logo on a night sky band",
    notes: [
      { x: 40, y: 10, text: "White logo on the Night Sky." },
      { x: 54, y: 24, text: "A short instruction." },
      { x: 91, y: 48, text: "One thing to do." },
    ],
  },
  {
    src: "/brand-guide/m-form.webp", width: 780, height: 1688, title: "Live form", phone: true,
    alt: "A published form on a phone, in its owner’s own style, with a small Powered by Livoform label",
    notes: [
      { x: 42, y: 4, text: "Livoform signs it once, small." },
      { x: 90, y: 16, text: "The style is the owner’s." },
    ],
  },
  {
    src: "/brand-guide/m-home.webp", width: 780, height: 1688, title: "Home on a phone", phone: true,
    alt: "The Livoform home page on a phone",
    notes: [
      { x: 41, y: 5, text: "The full logo stays." },
      { x: 90, y: 48, text: "Buttons fill the width." },
    ],
  },
];

function Figure({ shot }: { shot: Shot }) {
  const root = useRef<HTMLElement | null>(null);
  const { index, pick, hold } = useCycle(root, shot.notes.length, 3000);
  return (
    <figure ref={root} data-phone={shot.phone} data-tall={shot.height > shot.width || undefined} {...hold}>
      <div className="lf-bk-shot">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shot.src} width={shot.width} height={shot.height} alt={shot.alt} loading="lazy" decoding="async" />
        {shot.notes.map((n, i) => (
          <button
            key={n.text}
            type="button"
            className="lf-bk-pin"
            style={{ left: `${n.x}%`, top: `${n.y}%` }}
            aria-label={`${i + 1}: ${n.text}`}
            aria-pressed={i === index}
            onClick={() => pick(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <figcaption>
        <h3>{shot.title}</h3>
        <p key={index}>{shot.notes[index]!.text}</p>
      </figcaption>
    </figure>
  );
}

export function Shots() {
  return (
    <div className="lf-bk-shots">
      {SHOTS.map((s) => (
        <Figure key={s.src} shot={s} />
      ))}
    </div>
  );
}
