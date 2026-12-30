"use client";

import { useRef } from "react";
import { Logo } from "@/components/brand/Logo";
import { NightSky } from "@/components/brand/NightSky";
import { Layers } from "./Layers";
import { useCycle } from "./loops";

const GROUNDS = ["White", "Ink", "Night Sky"] as const;

/** The logo, holding still while the ground under it changes. */
export function LogoStage() {
  const root = useRef<HTMLDivElement | null>(null);
  const { index, pick, hold } = useCycle(root, GROUNDS.length, 2800);
  const style = { width: "min(74%, 720px)", height: "auto" };
  return (
    <div ref={root} className="lf-bk-logo-stage" {...hold}>
      <Layers
        wipe
        on={index}
        layers={[
          <div key="w" className="lf-bk-stage" data-ground="white">
            <Logo size={150} style={style} />
          </div>,
          <div key="i" className="lf-bk-stage" data-ground="ink">
            <Logo size={150} tone="inverse" style={style} />
          </div>,
          <div key="s" className="lf-bk-stage" data-ground="sky">
            <NightSky />
            <Logo size={150} tone="inverse" style={style} />
          </div>,
        ]}
      />
      <div className="lf-bk-seg" role="group" aria-label="Logo background">
        {GROUNDS.map((g, i) => (
          <button key={g} type="button" aria-pressed={i === index} onClick={() => pick(i)}>
            {g}
          </button>
        ))}
      </div>
    </div>
  );
}

const PLACES = [
  { id: "header", name: "Site header", px: 19 },
  { id: "app", name: "Product header", px: 22 },
  { id: "phone", name: "App on a phone", px: 24 },
  { id: "account", name: "Setting up an account", px: 24 },
  { id: "email", name: "Emails", px: 26 },
  { id: "form", name: "“Powered by”", px: 14 },
] as const;

/** Where the logo sits and how high it is there. Everything is drawn at twice its size. */
export function LogoSizes() {
  const root = useRef<HTMLDivElement | null>(null);
  const { index, pick, hold } = useCycle(root, PLACES.length, 2600);
  const place = PLACES[index]!;
  const sky = place.id === "app" || place.id === "phone" || place.id === "email";
  return (
    <div ref={root} className="lf-bk-places" {...hold}>
      <div className="lf-bk-place-stage">
        <div key={place.id} className="lf-bk-place" data-place={place.id}>
          <div className="lf-bk-place-ground">
            {sky && <NightSky />}
            {place.id === "form" && (
              <>
                <i data-field />
                <i data-button />
              </>
            )}
            <span>
              {place.id === "form" && <small>Powered by</small>}
              <Logo size={place.px * 2} tone={sky || place.id === "header" ? "inverse" : "ink"} wordmark={place.id !== "phone"} />
            </span>
            {place.id === "header" && (
              <>
                <i />
                <i />
                <i />
              </>
            )}
            {(place.id === "account" || place.id === "email") && (
              <>
                <i data-field />
                <i data-field />
              </>
            )}
          </div>
        </div>
        <p key={place.px} className="lf-bk-place-size">
          {place.px}
          <small>px high</small>
        </p>
      </div>
      <div className="lf-bk-chips" role="group" aria-label="Where the logo is used">
        {PLACES.map((p, i) => (
          <button key={p.id} type="button" aria-pressed={i === index} onClick={() => pick(i)}>
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
