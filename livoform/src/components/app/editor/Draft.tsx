"use client";

import type React from "react";
import {
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { NumberField } from "@/components/ui/NumberField";

/**
 * Text that is typed here and saved to Convex.
 *
 * Binding an input straight to a query result drops keystrokes: React puts the
 * old value back on every change, and the new one only arrives after the round
 * trip. These hold what was typed locally, commit it after a pause and on blur,
 * and take the server's value again only while nobody is typing in them.
 */
const PAUSE = 450;

function useDraft(value: string, commit: (next: string) => void) {
  const [draft, setDraft] = useState(value);
  const focused = useRef(false);
  const timer = useRef<number | null>(null);
  const last = useRef(value);
  const commitRef = useRef(commit);
  useEffect(() => {
    commitRef.current = commit;
  });

  useEffect(() => {
    if (!focused.current && timer.current === null) {
      setDraft(value);
      last.current = value;
    }
  }, [value]);

  const flush = (next: string) => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    if (next !== last.current) {
      last.current = next;
      commitRef.current(next);
    }
  };

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  return {
    value: draft,
    onChange: (next: string) => {
      setDraft(next);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => flush(next), PAUSE);
    },
    onFocus: () => {
      focused.current = true;
    },
    onBlur: () => {
      focused.current = false;
      flush(draft);
    },
  };
}

type Common = { value: string; onCommit: (next: string) => void };

export function DraftInput({
  value,
  onCommit,
  ...rest
}: Common & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const d = useDraft(value, onCommit);
  return (
    <input
      {...rest}
      value={d.value}
      onChange={(e) => d.onChange(e.target.value)}
      onFocus={(e) => {
        d.onFocus();
        rest.onFocus?.(e);
      }}
      onBlur={(e) => {
        d.onBlur();
        rest.onBlur?.(e);
      }}
    />
  );
}

export function DraftTextarea({
  value,
  onCommit,
  ...rest
}: Common & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">) {
  const d = useDraft(value, onCommit);
  return (
    <textarea
      {...rest}
      value={d.value}
      onChange={(e) => d.onChange(e.target.value)}
      onFocus={(e) => {
        d.onFocus();
        rest.onFocus?.(e);
      }}
      onBlur={(e) => {
        d.onBlur();
        rest.onBlur?.(e);
      }}
    />
  );
}

/**
 * A number typed here and saved: a plain box without the browser's spinner,
 * with − and + beside it when `stepper` is set.
 */
function DraftNumber({
  value,
  onCommit,
  size,
  wrapStyle,
  ...rest
}: Common &
  Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size" | "type" | "min" | "max" | "step"> & {
    size: "sm" | "md";
    wrapStyle?: React.CSSProperties;
    min?: number;
    max?: number;
    step?: number;
    stepper?: boolean;
    decimal?: boolean;
  }) {
  const d = useDraft(value, onCommit);
  return (
    <NumberField
      {...rest}
      inputSize={size}
      wrapStyle={wrapStyle}
      value={d.value}
      onChange={(e) => d.onChange(e.target.value)}
      onFocus={(e) => {
        d.onFocus();
        rest.onFocus?.(e);
      }}
      onBlur={(e) => {
        d.onBlur();
        rest.onBlur?.(e);
      }}
    />
  );
}

/** A `DraftInput` in the design system's pill. */
export function DraftPill({
  size = "sm",
  icon,
  wrapStyle,
  numeric,
  stepper,
  decimal,
  ...rest
}: Common &
  Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size"> & {
    size?: "sm" | "md";
    icon?: React.ReactNode;
    wrapStyle?: React.CSSProperties;
    /** A number: a plain box without the browser's spinner (NumberField). */
    numeric?: boolean;
    /** With numeric: − and + buttons, for small counts. */
    stepper?: boolean;
    /** With numeric: takes a decimal point. */
    decimal?: boolean;
  }) {
  if (numeric) {
    const { min, max, step, ...input } = rest;
    return (
      <DraftNumber
        {...input}
        size={size}
        wrapStyle={wrapStyle}
        stepper={stepper}
        decimal={decimal}
        min={min === undefined ? undefined : Number(min)}
        max={max === undefined ? undefined : Number(max)}
        step={step === undefined ? undefined : Number(step)}
      />
    );
  }
  return (
    <span className="ui-input-wrap" data-size={size} style={wrapStyle}>
      {icon}
      <DraftInput {...rest} />
    </span>
  );
}

DraftPill.takesId = true;

/** A `DraftTextarea` in the design system's field. */
export function DraftArea(
  props: Common & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">,
) {
  return <DraftTextarea {...props} className={`ui-textarea ${props.className ?? ""}`} />;
}
// `Field` names these by their label, as it does a plain input.
DraftArea.takesId = true;
