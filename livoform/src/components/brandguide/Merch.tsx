import { Logo } from "@/components/brand/Logo";

const ITEMS = [
  { id: "paper", name: "Letterhead, envelope, notebook", w: 1536, h: 1024, alt: "A letterhead, a deep blue envelope and a sky blue notebook with the symbol, laid out on ink" },
  { id: "tote", name: "Tote bag", w: 1122, h: 1402, alt: "A white canvas tote bag with the ink logo, on sky blue" },
  { id: "mugs", name: "Mugs", w: 1536, h: 1024, alt: "An ink mug with the white symbol beside a white mug reading What will you ask first?" },
  { id: "clothes", name: "T-shirt and shorts", w: 1536, h: 1024, alt: "An ink T-shirt reading Forms people actually finish, and white shorts with a small logo at the hem, on sky blue" },
  { id: "badge", name: "Event badge", w: 1122, h: 1402, alt: "A white event badge for Maya Ortiz with an ink band and the logo, on deep blue" },
  { id: "bottle", name: "Water bottle", w: 1122, h: 1402, alt: "A sky blue bottle with the ink logo running up its side" },
  { id: "cap", name: "Cap", w: 1536, h: 1024, alt: "An ink baseball cap with the white symbol stitched on the front, on sky blue" },
  { id: "cards", name: "Business cards", w: 1536, h: 1024, alt: "An ink business card with the white logo beside a white one with a name and livoform.com" },
] as const;

/** Livoform on things you can hold. */
export function Merch() {
  return (
    <div className="lf-bk-merch">
      <div className="lf-bk-card" aria-hidden>
        <span>
          <Logo size={40} tone="inverse" style={{ width: "54%", height: "auto" }} />
        </span>
      </div>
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
