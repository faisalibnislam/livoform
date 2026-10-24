"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type InputHTMLAttributes } from "react";
import { Clock3 } from "lucide-react";
import { formatTime, matchingTimes, parseTime, uses12Hour } from "@/lib/dateFormat";
import { Portal } from "./Portal";
import { fontOf, skinStyle, useAnchoredPosition, useOutsidePress, type Skin } from "./popover";
import { useBrowserLocale, useCoarsePointer } from "./useCoarsePointer";

/**
 * A time: typed the way the locale writes times (2:30 PM, or 14:30), with the
 * quarter hours that match what has been typed so far offered underneath to
 * pick from - a combobox. Stored as 24-hour HH:mm whatever is shown.
 *
 * On a touch screen the phone's own time wheel shows instead.
 */

export type TimeWords = {
  /** The list's name: "Times". */
  list: string;
  /** Shown under a time that cannot be read; {example} is a time written the locale's way. */
  invalid: string;
};

const ENGLISH: TimeWords = { list: "Times", invalid: "Write the time like {example}." };

type InputBits = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-required" | "aria-invalid" | "disabled" | "name"
>;

export function TimeField({
  value,
  onChange,
  locale: given,
  words = ENGLISH,
  commit = "blur",
  className = "ui-input-wrap",
  size = "md",
  style,
  inputProps,
  skin,
  step = 15,
}: {
  /** HH:mm on the 24-hour clock, or "" for none. */
  value: string;
  onChange: (hhmm: string) => void;
  locale?: string;
  words?: TimeWords;
  /** As DateField: "input" sends each readable time as it is typed, "blur" when it is settled. */
  commit?: "input" | "blur";
  className?: string;
  size?: "sm" | "md";
  style?: CSSProperties;
  inputProps?: InputBits;
  skin?: Skin;
  /** Minutes between the times offered. */
  step?: number;
}) {
  const browser = useBrowserLocale();
  const locale = given ?? browser;
  const coarse = useCoarsePointer();
  const [draft, setDraft] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const [font, setFont] = useState<string | undefined>(undefined);
  const root = useRef<HTMLSpanElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const pop = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const listId = `${id}-list`;
  const errId = `${id}-err`;
  const optionId = (k: number) => `${id}-t${k}`;

  const text = draft ?? formatTime(value, locale);
  const options = useMemo(() => matchingTimes(draft ?? "", locale, step), [draft, locale, step]);
  const position = useAnchoredPosition(open && options.length > 0, root, pop, { matchWidth: true });
  useOutsidePress(open, [root, pop], () => setOpen(false));

  // The highlighted time stays in view; on opening, the list scrolls to the chosen one.
  useEffect(() => {
    if (!open) return;
    const k = cursor >= 0 ? cursor : options.indexOf(value || "09:00");
    const el = document.getElementById(optionId(Math.max(0, k)));
    el?.scrollIntoView({ block: cursor >= 0 ? "nearest" : "center" });
    // optionId only depends on id, which never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cursor, options, value]);

  const send = (hhmm: string) => {
    if (hhmm !== value) onChange(hhmm);
  };
  const settle = () => {
    if (draft === null) return;
    const hhmm = parseTime(draft, locale);
    if (hhmm || !draft.trim()) {
      send(hhmm ?? "");
      setDraft(null);
      setBad(false);
    } else {
      setBad(true);
      send("");
    }
  };
  const pick = (hhmm: string) => {
    setDraft(null);
    setBad(false);
    send(hhmm);
    setOpen(false);
    setCursor(-1);
  };
  const show = () => {
    if (!open && skin) setFont(fontOf(root.current));
    setOpen(true);
  };

  const describedBy = [inputProps?.["aria-describedby"], bad ? errId : null].filter(Boolean).join(" ") || undefined;

  if (coarse) {
    return (
      <span className={className} data-size={size} style={style}>
        <input
          type="time"
          className="ui-datefield-input"
          value={value}
          {...inputProps}
          onChange={(e) => onChange(e.target.value)}
        />
      </span>
    );
  }

  return (
    <span className="ui-datefield">
      <span ref={root} className={className} data-size={size} data-invalid={bad || undefined} style={style}>
        <input
          ref={input}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          className="ui-datefield-input"
          placeholder={formatTime(uses12Hour(locale) ? "09:00" : "14:30", locale)}
          value={text}
          aria-autocomplete="list"
          aria-expanded={open && options.length > 0}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && cursor >= 0 ? optionId(cursor) : undefined}
          {...inputProps}
          aria-invalid={bad || inputProps?.["aria-invalid"] || undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            setCursor(-1);
            if (bad) setBad(false);
            show();
            if (commit === "input") send(parseTime(next, locale) ?? "");
          }}
          onClick={show}
          onBlur={() => {
            settle();
            setOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!open) {
                show();
                return;
              }
              const last = options.length - 1;
              const from = cursor >= 0 ? cursor : options.indexOf(value);
              setCursor(e.key === "ArrowDown" ? Math.min(last, from + 1) : Math.max(0, from - 1));
            } else if (e.key === "Enter") {
              if (open && cursor >= 0 && options[cursor]) {
                // Picks the time; it does not also send the form.
                e.preventDefault();
                e.stopPropagation();
                pick(options[cursor]!);
              } else {
                settle();
                setOpen(false);
              }
            } else if (e.key === "Escape" && open) {
              e.preventDefault();
              e.stopPropagation();
              e.nativeEvent.stopImmediatePropagation();
              setOpen(false);
              setCursor(-1);
            } else if (e.key === "Tab") {
              setOpen(false);
            }
          }}
        />
        <Clock3 size={16} strokeWidth={1.8} aria-hidden className="ui-datefield-icon" />
      </span>
      {bad && (
        <span className="ui-datefield-err" id={errId} role="alert">
          {words.invalid.replace("{example}", formatTime("14:30", locale))}
        </span>
      )}
      {open && options.length > 0 && (
        <Portal>
          <div
            ref={pop}
            id={listId}
            role="listbox"
            aria-label={words.list}
            className="ui-pop ui-times"
            data-skin={skin ? "true" : undefined}
            style={{ ...skinStyle(skin, font), ...position }}
          >
            {options.map((t, k) => (
              <div
                key={t}
                id={optionId(k)}
                role="option"
                aria-selected={t === value}
                data-active={k === cursor ? "true" : undefined}
                className="ui-times-option"
                // Focus stays in the box while a time is clicked.
                onPointerDown={(e) => e.preventDefault()}
                onMouseEnter={() => setCursor(k)}
                onClick={() => pick(t)}
              >
                {formatTime(t, locale)}
              </div>
            ))}
          </div>
        </Portal>
      )}
    </span>
  );
}
