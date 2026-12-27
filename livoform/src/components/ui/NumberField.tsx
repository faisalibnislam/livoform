"use client";

import { forwardRef, useRef, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Minus, Plus } from "lucide-react";

/**
 * Numbers without the browser's spinner arrows.
 *
 * A plain text box that only takes figures (and a sign and a decimal point
 * where they make sense), with the number keyboard on phones. The arrow keys
 * still step it by `step` within `min` and `max`. `NumberField` puts it in
 * the app's pill and, where stepping suits the thing being counted - a few
 * points, the stars on a rating - adds − and + buttons beside it.
 */

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "min" | "max" | "step"> & {
  min?: number;
  max?: number;
  step?: number;
  /** Takes a decimal point (money, measurements); whole numbers otherwise. */
  decimal?: boolean;
};

/** What a box that takes numbers keeps of what was typed or pasted. */
export function cleanNumber(text: string, { decimal = false, negative = true } = {}) {
  let out = text.replace(decimal ? /[^\d.,-]/g : /[^\d-]/g, "");
  // A minus only at the very start.
  out = (negative && out.startsWith("-") ? "-" : "") + out.replace(/-/g, "");
  if (decimal) {
    // One decimal point; commas are allowed as thousands separators.
    const at = out.indexOf(".");
    if (at >= 0) out = out.slice(0, at + 1) + out.slice(at + 1).replace(/\./g, "");
  }
  return out;
}

/** Sets an input's value the way typing does, so React's onChange hears it. */
function setNative(el: HTMLInputElement, next: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(el, next);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function stepped(el: HTMLInputElement, dir: 1 | -1, { min, max, step = 1 }: { min?: number; max?: number; step?: number }) {
  const now = Number(el.value.replace(/,/g, ""));
  const base = el.value.trim() === "" || !Number.isFinite(now) ? (min !== undefined && min > 0 ? min - dir * step : 0) : now;
  let next = base + dir * step;
  if (min !== undefined) next = Math.max(min, next);
  if (max !== undefined) next = Math.min(max, next);
  // Steps of 0.1 should not come out as 0.30000000000000004.
  const places = (String(step).split(".")[1] ?? "").length;
  setNative(el, places ? next.toFixed(places) : String(Math.round(next)));
}

export const NumberInput = forwardRef<HTMLInputElement, Props>(function NumberInput(
  { min, max, step, decimal, onChange, onKeyDown, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      type="text"
      inputMode={decimal ? "decimal" : "numeric"}
      autoComplete="off"
      {...rest}
      onChange={(e) => {
        const clean = cleanNumber(e.target.value, { decimal, negative: min === undefined || min < 0 });
        if (clean !== e.target.value) e.target.value = clean;
        onChange?.(e);
      }}
      onKeyDown={(e: ReactKeyboardEvent<HTMLInputElement>) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
        e.preventDefault();
        stepped(e.currentTarget, e.key === "ArrowUp" ? 1 : -1, { min, max, step });
      }}
    />
  );
});

export const NumberField = forwardRef<
  HTMLInputElement,
  Props & {
    /** − and + buttons beside the box: for small counts, never for amounts. */
    stepper?: boolean;
    inputSize?: "sm" | "md";
    invalid?: boolean;
    /** Sizing belongs on the pill, not on the bare input inside it. */
    wrapStyle?: CSSProperties;
  }
>(function NumberField({ stepper, inputSize = "md", invalid, wrapStyle, ...rest }, ref) {
  const own = useRef<HTMLInputElement | null>(null);
  const label = rest["aria-label"] ?? "the number";
  // The box takes focus as it steps, so a field that saves on blur saves the new number.
  const step = (dir: 1 | -1) => {
    if (!own.current || rest.disabled) return;
    own.current.focus();
    stepped(own.current, dir, rest);
  };
  const value = Number(String(rest.value ?? "").replace(/,/g, ""));
  return (
    <span
      className="ui-input-wrap ui-number"
      data-size={inputSize}
      data-invalid={invalid || undefined}
      data-stepper={stepper ? "true" : undefined}
      style={wrapStyle}
    >
      {stepper && (
        <button
          type="button"
          className="ui-number-step"
          tabIndex={-1}
          onPointerDown={(e) => e.preventDefault()}
          aria-label={`Decrease ${label}`}
          disabled={rest.disabled || (rest.min !== undefined && value <= rest.min)}
          onClick={() => step(-1)}
        >
          <Minus size={14} strokeWidth={2} aria-hidden />
        </button>
      )}
      <NumberInput
        ref={(el) => {
          own.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        {...rest}
        // With buttons it is a spin button, which the arrow keys step.
        role={stepper ? "spinbutton" : rest.role}
        aria-valuenow={stepper && Number.isFinite(value) && rest.value !== "" ? value : undefined}
        aria-valuemin={stepper ? rest.min : undefined}
        aria-valuemax={stepper ? rest.max : undefined}
      />
      {stepper && (
        <button
          type="button"
          className="ui-number-step"
          tabIndex={-1}
          onPointerDown={(e) => e.preventDefault()}
          aria-label={`Increase ${label}`}
          disabled={rest.disabled || (rest.max !== undefined && value >= rest.max)}
          onClick={() => step(1)}
        >
          <Plus size={14} strokeWidth={2} aria-hidden />
        </button>
      )}
    </span>
  );
});

// `Field` names it by its label, as it does a plain input.
Object.assign(NumberField, { takesId: true });
