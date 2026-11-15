"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "./i18n";

/**
 * A signature: drawn with a finger, mouse or pen, and the signer's typed
 * name beside it, which stays the record of who signed. The drawing is sent
 * as a PNG once each stroke ends; Clear takes it away again.
 */
export function SignaturePad({
  name,
  drawn,
  failed,
  accent,
  radius,
  label,
  onName,
  onDrawing,
  onClear,
  inputProps,
}: {
  name: string;
  drawn: boolean;
  failed?: boolean;
  accent: string;
  radius: number;
  label: string;
  onName: (name: string) => void;
  onDrawing: (file: File) => void;
  onClear: () => void;
  inputProps: Record<string, unknown>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const revision = useRef(0);
  const pixelRatio = useRef(1);
  const [inked, setInked] = useState(false);
  const tx = useT();

  // Sharp on high-density screens: the bitmap matches the drawn size.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ratio = Math.max(1, window.devicePixelRatio || 1);
    pixelRatio.current = ratio;
    const { width, height } = c.getBoundingClientRect();
    c.width = Math.round(width * ratio);
    c.height = Math.round(height * ratio);
    const g = c.getContext("2d");
    if (!g) return;
    g.scale(ratio, ratio);
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = 2.4;
    g.strokeStyle = "#21282E";
    const pendingRevision = revision;
    return () => { pendingRevision.current++; };
  }, []);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    // CSS can resize the pad (e.g. phone rotation) after its bitmap was
    // initialized. Map the pointer back into that bitmap's logical size.
    const ratio = pixelRatio.current;
    return { x: (e.clientX - r.left) * e.currentTarget.width / (r.width * ratio), y: (e.clientY - r.top) * e.currentTarget.height / (r.height * ratio) };
  };

  function finish() {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    const version = ++revision.current;
    canvas.current?.toBlob((blob) => {
      if (blob && version === revision.current) onDrawing(new File([blob], "signature.png", { type: "image/png" }));
    }, "image/png");
  }

  function clear() {
    revision.current++;
    drawing.current = false;
    last.current = null;
    const c = canvas.current;
    c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    setInked(false);
    onClear();
  }

  return (
    <div className="lf-sign">
      <div className="lf-sign-pad" style={{ borderRadius: radius }}>
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Sign here with a finger, mouse or pen, for ${label}`}
          style={{ touchAction: "none" }}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            revision.current++;
            e.currentTarget.setPointerCapture(e.pointerId);
            drawing.current = true;
            last.current = point(e);
          }}
          onPointerMove={(e) => {
            if (!drawing.current || !last.current) return;
            const g = canvas.current?.getContext("2d");
            const p = point(e);
            if (!g) return;
            g.beginPath();
            g.moveTo(last.current.x, last.current.y);
            g.lineTo(p.x, p.y);
            g.stroke();
            last.current = p;
            if (!inked) setInked(true);
          }}
          onPointerUp={finish}
          onPointerCancel={finish}
        />
        {!inked && !drawn && <span className="lf-sign-hint">{tx("signHere")}</span>}
        {(inked || drawn) && (
          <button type="button" className="lf-sign-clear" onClick={clear} style={{ color: accent }}>
            {tx("clear")}
          </button>
        )}
      </div>
      {failed && <p className="lf-live-error">That signature did not save. Clear it and sign again.</p>}
      <input
        {...inputProps}
        className="lf-sign-name"
        autoComplete="name"
        placeholder={tx("typeName")}
        value={name}
        onChange={(e) => onName(e.target.value)}
      />
    </div>
  );
}
