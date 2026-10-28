"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import {
  datePattern,
  daysIn,
  formatDate,
  isoDate,
  longDate,
  monthNames,
  parseDate,
  shiftDate,
  splitIso,
  todayIso,
  weekStart,
  weekdayNames,
  weekdayOf,
} from "@/lib/dateFormat";
import { Select } from "./index";
import { Portal } from "./Portal";
import { fontOf, skinStyle, useAnchoredPosition, useOutsidePress, type Skin } from "./popover";
import { useBrowserLocale, useCoarsePointer } from "./useCoarsePointer";

/**
 * A date: a box to type it in, the way the locale writes dates, and a
 * calendar behind the button at its end. The value is always stored as ISO
 * yyyy-mm-dd - only the text in the box follows the locale.
 *
 * On a touch screen the phone's own date wheel shows instead (see
 * useCoarsePointer); a mouse always gets this one.
 */

/** The words the field says, in the form's language on a published form. */
export type DateWords = {
  open: string;
  prev: string;
  next: string;
  month: string;
  year: string;
  today: string;
  clear: string;
  /** Shown under a date that cannot be read; {example} is a date written the locale's way. */
  invalid: string;
};

const ENGLISH: DateWords = {
  open: "Choose a date",
  prev: "Previous month",
  next: "Next month",
  month: "Month",
  year: "Year",
  today: "Today",
  clear: "Clear",
  invalid: "Write the date like {example}.",
};

/** What the input inside carries: its names and states for assistive technology. */
type InputBits = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-required" | "aria-invalid" | "disabled" | "name" | "autoFocus"
>;

export function DateField({
  value,
  onChange,
  min,
  max,
  locale: given,
  words = ENGLISH,
  commit = "blur",
  className = "ui-input-wrap",
  size = "md",
  style,
  inputProps,
  skin,
}: {
  /** yyyy-mm-dd, or "" for none. */
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  /** The locale the date is written in; the browser's own when left out. */
  locale?: string;
  words?: DateWords;
  /**
   * "input" sends every readable date as it is typed (a published form,
   * whose Enter key moves on at once); "blur" only when the field is left,
   * Enter is pressed or a day is picked (the app, where each change saves).
   */
  commit?: "input" | "blur";
  /** The box's own class and style: the app's pill by default, a form's own box on a published form. */
  className?: string;
  size?: "sm" | "md";
  style?: CSSProperties;
  inputProps?: InputBits;
  skin?: Skin;
}) {
  const browser = useBrowserLocale();
  const locale = given ?? browser;
  const coarse = useCoarsePointer();
  const pattern = useMemo(() => datePattern(locale), [locale]);
  const [draft, setDraft] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const [open, setOpen] = useState(false);
  // Read from the field when the calendar opens: it is painted in <body>, outside the form.
  const [look, setLook] = useState<{ font?: string; dir?: string }>({});
  const root = useRef<HTMLSpanElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const errId = useId();

  const text = draft ?? formatDate(value, pattern);
  // The calendar opens on what the box says, even before it is sent.
  const shownIso = draft === null ? value : (parseDate(draft, pattern) ?? value);
  const example = formatDate(todayIso(), pattern);

  const send = (iso: string) => {
    if (iso !== value) onChange(iso);
  };
  /** Reads the box: sends what it says, or marks it wrong and sends nothing. */
  const settle = () => {
    if (draft === null) return;
    const iso = parseDate(draft, pattern);
    if (iso || !draft.trim()) {
      send(iso ?? "");
      setDraft(null);
      setBad(false);
    } else {
      setBad(true);
      send("");
    }
  };

  const describedBy = [inputProps?.["aria-describedby"], bad ? errId : null].filter(Boolean).join(" ") || undefined;

  if (coarse) {
    // A finger: the phone's own date wheel, on the same stored value.
    return (
      <span className={className} data-size={size} style={style}>
        <input
          type="date"
          className="ui-datefield-input"
          value={value}
          min={min}
          max={max}
          {...inputProps}
          onChange={(e) => onChange(e.target.value)}
        />
      </span>
    );
  }

  return (
    <span className="ui-datefield">
      <span
        ref={root}
        className={className}
        data-size={size}
        data-invalid={bad || undefined}
        data-skin={skin ? "true" : undefined}
        style={style}
      >
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          className="ui-datefield-input"
          placeholder={pattern.hint}
          value={text}
          {...inputProps}
          aria-invalid={bad || inputProps?.["aria-invalid"] || undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            if (bad) setBad(false);
            if (commit === "input") send(parseDate(next, pattern) ?? "");
          }}
          onBlur={settle}
          onKeyDown={(e) => {
            if (e.key === "Enter") settle();
            else if (e.key === "ArrowDown" && e.altKey) {
              e.preventDefault();
              button.current?.click();
            }
          }}
        />
        <button
          ref={button}
          type="button"
          className="ui-datefield-btn"
          aria-label={words.open}
          aria-haspopup="dialog"
          aria-expanded={open}
          disabled={inputProps?.disabled}
          onClick={() => {
            settle();
            if (!open && root.current) setLook({ font: skin ? fontOf(root.current) : undefined, dir: getComputedStyle(root.current).direction });
            setOpen(!open);
          }}
        >
          <CalendarDays size={17} strokeWidth={1.8} aria-hidden />
        </button>
      </span>
      {bad && (
        <span className="ui-datefield-err" id={errId} role="alert">
          {words.invalid.replace("{example}", example)}
        </span>
      )}
      {open && (
        <Calendar
          anchor={root}
          value={splitIso(shownIso) ? shownIso : ""}
          min={min}
          max={max}
          locale={locale}
          words={words}
          skin={skin}
          font={look.font}
          dir={look.dir}
          onPick={(iso) => {
            setDraft(null);
            setBad(false);
            send(iso);
            setOpen(false);
            button.current?.focus();
          }}
          onClose={(refocus) => {
            setOpen(false);
            if (refocus) button.current?.focus();
          }}
        />
      )}
    </span>
  );
}

/**
 * The calendar: a dialog holding a month as a grid. Arrow keys move a day
 * or a week, Page Up and Page Down a month (with Shift, a year), Home and End
 * to the ends of the week; Enter or Space picks, Escape closes and hands
 * focus back to the button.
 */
function Calendar({
  anchor,
  value,
  min,
  max,
  locale,
  words,
  skin,
  font,
  dir,
  onPick,
  onClose,
}: {
  anchor: React.RefObject<HTMLElement | null>;
  font?: string;
  dir?: string;
  value: string;
  min?: string;
  max?: string;
  locale: string;
  words: DateWords;
  skin?: Skin;
  onPick: (iso: string) => void;
  onClose: (refocus: boolean) => void;
}) {
  const today = todayIso();
  const clamp = (iso: string) => (min && iso < min ? min : max && iso > max ? max : iso);
  const [active, setActive] = useState(() => clamp(value || today));
  const pop = useRef<HTMLDivElement | null>(null);
  const grid = useRef<HTMLTableElement | null>(null);
  const style = useAnchoredPosition(true, anchor, pop);
  const titleId = useId();
  useOutsidePress(true, [pop, anchor], () => onClose(false));

  const { year, month } = splitIso(active)!;
  const start = weekStart(locale);
  const months = useMemo(() => monthNames(locale), [locale]);
  const days = useMemo(() => weekdayNames(locale, start, "short"), [locale, start]);
  const longDays = useMemo(() => weekdayNames(locale, start, "long"), [locale, start]);
  const out = (iso: string) => (!!min && iso < min) || (!!max && iso > max);

  // The years on offer: a century back for birthdays, a decade ahead, or the field's own limits.
  const thisYear = Number(today.slice(0, 4));
  const fromYear = min ? Number(min.slice(0, 4)) : Math.min(year, thisYear) - 100;
  const toYear = max ? Number(max.slice(0, 4)) : Math.max(year, thisYear) + 10;

  // Six weeks, from the start of the week the 1st falls in.
  const first = isoDate(year, month, 1)!;
  const lead = (weekdayOf(first) - start + 7) % 7;
  const cells = Array.from({ length: 42 }, (_, i) => shiftDate(first, i - lead));
  const weeks = Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  // Focus follows the active day (and lands on it when the calendar opens).
  const moved = useRef(false);
  // Set when a key moved the day: its cell may be a new one (another month), so focus follows it.
  const keyed = useRef(false);
  useEffect(() => {
    const cell = grid.current?.querySelector<HTMLElement>(`[data-iso="${active}"]`);
    if (!moved.current) {
      moved.current = true;
      // Wait a frame for the first placement, so focusing does not scroll the page.
      requestAnimationFrame(() => cell?.focus({ preventScroll: true }));
    } else if (keyed.current || grid.current?.contains(document.activeElement)) cell?.focus({ preventScroll: true });
    keyed.current = false;
  }, [active]);

  const go = (iso: string) => setActive(iso);
  const onGridKey = (e: ReactKeyboardEvent) => {
    const moves: Record<string, () => string> = {
      ArrowLeft: () => shiftDate(active, dir === "rtl" ? 1 : -1),
      ArrowRight: () => shiftDate(active, dir === "rtl" ? -1 : 1),
      ArrowUp: () => shiftDate(active, -7),
      ArrowDown: () => shiftDate(active, 7),
      PageUp: () => shiftDate(active, 0, e.shiftKey ? -12 : -1),
      PageDown: () => shiftDate(active, 0, e.shiftKey ? 12 : 1),
      Home: () => shiftDate(active, -((weekdayOf(active) - start + 7) % 7)),
      End: () => shiftDate(active, 6 - ((weekdayOf(active) - start + 7) % 7)),
    };
    if (moves[e.key]) {
      e.preventDefault();
      keyed.current = true;
      go(moves[e.key]!());
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      if (!out(active)) onPick(active);
    }
  };

  const monthOptions = months.map((label, i) => ({
    value: String(i + 1),
    label,
    disabled: (!!min && isoDate(year, i + 1, daysIn(year, i))! < min) || (!!max && isoDate(year, i + 1, 1)! > max),
  }));
  const yearOptions = Array.from({ length: Math.max(1, toYear - fromYear + 1) }, (_, i) => {
    const y = toYear - i;
    return { value: String(y), label: String(y) };
  });
  const setMonth = (y: number, m: number) => go(clamp(isoDate(y, m, Math.min(Number(active.slice(8)), daysIn(y, m - 1)))!));

  return (
    <Portal>
      <div
        ref={pop}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        dir={dir === "rtl" ? "rtl" : undefined}
        className="ui-pop ui-cal"
        data-skin={skin ? "true" : undefined}
        style={{ ...skinStyle(skin, font), ...style }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            // Closes the calendar only, not a dialog it sits in.
            e.preventDefault();
            e.stopPropagation();
            e.nativeEvent.stopImmediatePropagation();
            onClose(true);
          }
        }}
      >
        <span id={titleId} className="sr-only">
          {words.open}
        </span>
        <div className="ui-cal-head">
          <button
            type="button"
            className="ui-cal-nav"
            aria-label={words.prev}
            disabled={!!min && isoDate(year, month, 1)! <= min}
            onClick={() => go(clamp(shiftDate(active, 0, -1)))}
          >
            <ChevronLeft size={18} strokeWidth={1.9} aria-hidden className="ui-flip-rtl" />
          </button>
          <div className="ui-cal-pick">
            <Select
              size="sm"
              ariaLabel={words.month}
              value={String(month)}
              options={monthOptions}
              onChange={(m) => setMonth(year, Number(m))}
              skin={skin}
            />
            <Select
              size="sm"
              ariaLabel={words.year}
              value={String(year)}
              options={yearOptions}
              onChange={(y) => setMonth(Number(y), month)}
              skin={skin}
            />
          </div>
          <button
            type="button"
            className="ui-cal-nav"
            aria-label={words.next}
            disabled={!!max && isoDate(year, month, daysIn(year, month - 1))! >= max}
            onClick={() => go(clamp(shiftDate(active, 0, 1)))}
          >
            <ChevronRight size={18} strokeWidth={1.9} aria-hidden className="ui-flip-rtl" />
          </button>
        </div>
        <table ref={grid} role="grid" className="ui-cal-grid" aria-label={`${months[month - 1]} ${year}`} onKeyDown={onGridKey}>
          <thead>
            <tr>
              {days.map((d, i) => (
                <th key={i} scope="col" abbr={longDays[i]}>
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, w) => (
              <tr key={w}>
                {week.map((iso) => {
                  const inMonth = Number(iso.slice(5, 7)) === month;
                  const disabled = out(iso);
                  return (
                    <td
                      key={iso}
                      data-iso={iso}
                      tabIndex={iso === active ? 0 : -1}
                      aria-selected={iso === value}
                      aria-disabled={disabled || undefined}
                      aria-current={iso === today ? "date" : undefined}
                      aria-label={longDate(iso, locale)}
                      data-outside={inMonth ? undefined : "true"}
                      className="ui-cal-day"
                      onClick={() => {
                        if (disabled) return;
                        onPick(iso);
                      }}
                    >
                      {Number(iso.slice(8))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ui-cal-foot">
          <button type="button" className="ui-cal-link" disabled={out(today)} onClick={() => onPick(today)}>
            {words.today}
          </button>
          <button type="button" className="ui-cal-link" onClick={() => onPick("")}>
            {words.clear}
          </button>
        </div>
      </div>
    </Portal>
  );
}
