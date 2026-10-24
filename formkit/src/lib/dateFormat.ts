/**
 * Dates and times as people write them, in their own locale - and back.
 *
 * What is stored never changes: a date is ISO `yyyy-mm-dd` and a time is
 * 24-hour `HH:mm`, so responses, exports, logic and the API read the same
 * whatever the field showed. Only the text in the box follows the locale:
 * 10/24/2026 in the US, 24/10/2026 in Britain and most places, 24.10.2026 in
 * Germany, 2026/10/24 in Japan.
 *
 * Typed text is read leniently, in the locale's own order: any of - / . or a
 * space between the parts, one or two digits for the day and month, two or
 * four for the year. Digits from other scripts (Arabic, Bengali, Devanagari,
 * full-width) read as the Latin ones. Everything here is pure, so the tests
 * can try every language a form can be in.
 */

export type DatePart = "day" | "month" | "year";

export type DatePattern = {
  locale: string;
  /** The order the parts are written in. */
  order: DatePart[];
  /** What sits between them: "/", "." or "-". */
  sep: string;
  /** The pattern spelt out for a placeholder: "MM/DD/YYYY", "TT.MM.JJJJ". */
  hint: string;
};

/** The letters for day, month and year in a placeholder, by language. */
const LETTERS: Record<string, [string, string, string]> = {
  en: ["DD", "MM", "YYYY"],
  de: ["TT", "MM", "JJJJ"],
  fr: ["JJ", "MM", "AAAA"],
  es: ["DD", "MM", "AAAA"],
  pt: ["DD", "MM", "AAAA"],
  it: ["GG", "MM", "AAAA"],
  nl: ["DD", "MM", "JJJJ"],
};

const SAMPLE = new Date(2026, 9, 24, 21, 5);

/** Bidi marks Arabic puts around its separators: never part of what is typed. */
const MARKS = /[‎‏؜‪-‮⁦-⁩]/g;

function dateFormat(locale: string, opts: Intl.DateTimeFormatOptions) {
  try {
    return new Intl.DateTimeFormat(locale, { ...opts, numberingSystem: "latn" });
  } catch {
    return new Intl.DateTimeFormat("en-US", { ...opts, numberingSystem: "latn" });
  }
}

/** How a locale writes a date in figures, read from Intl itself. */
export function datePattern(locale: string): DatePattern {
  const parts = dateFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(SAMPLE);
  const order = parts.map((p) => p.type).filter((t): t is DatePart => t === "day" || t === "month" || t === "year");
  const literal = parts.find((p) => p.type === "literal")?.value.replace(MARKS, "").trim() ?? "/";
  const sep = ["/", ".", "-"].includes(literal) ? literal : "/";
  const full: DatePart[] = order.length === 3 ? order : ["month", "day", "year"];
  const letters = LETTERS[locale.slice(0, 2).toLowerCase()] ?? LETTERS.en!;
  const hint = full.map((p) => letters[p === "day" ? 0 : p === "month" ? 1 : 2]).join(sep);
  return { locale, order: full, sep, hint };
}

/** Figures from any script as Latin ones. */
export function latinDigits(text: string) {
  return text.replace(/[٠-٩۰-۹०-९০-৯０-９]/g, (c) => {
    const code = c.charCodeAt(0);
    for (const zero of [0x0660, 0x06f0, 0x0966, 0x09e6, 0xff10]) {
      if (code >= zero && code <= zero + 9) return String(code - zero);
    }
    return c;
  });
}

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** yyyy-mm-dd from its parts, or null when there is no such day. */
export function isoDate(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) return null;
  if (day > daysIn(year, month - 1)) return null;
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/** The parts of a stored date, or null for anything that is not one. */
export function splitIso(iso: string | null | undefined): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return isoDate(year, month, day) ? { year, month, day } : null;
}

/** Days in a month; the month counts from 0, as Date's does. */
export function daysIn(year: number, month0: number) {
  return new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
}

/** A stored date as the locale writes it; "" for nothing, the text itself for anything unreadable. */
export function formatDate(iso: string | null | undefined, pattern: DatePattern): string {
  if (!iso) return "";
  const d = splitIso(iso);
  if (!d) return iso;
  return pattern.order
    .map((p) => (p === "day" ? pad(d.day) : p === "month" ? pad(d.month) : pad(d.year, 4)))
    .join(pattern.sep);
}

/** A two-digit year as the nearest one that is not more than 20 years ahead. */
function fullYear(two: number, now: Date) {
  const thisYear = now.getFullYear();
  const century = Math.floor(thisYear / 100) * 100;
  let y = century + two;
  if (y > thisYear + 20) y -= 100;
  else if (y < thisYear - 80) y += 100;
  return y;
}

/**
 * Typed text as a stored date, read in the locale's order; null when it
 * cannot be read as a real day. An ISO date (2026-10-24) is always read as one.
 */
export function parseDate(text: string, pattern: DatePattern, now: Date = new Date()): string | null {
  const clean = latinDigits(text).replace(MARKS, "").trim();
  if (!clean) return null;
  let pieces = clean.split(/[\s./\-,年月日]+/).filter(Boolean);
  if (pieces.some((p) => !/^\d+$/.test(p))) return null;
  // All in one run of figures: 24102026, 241026, 20261024 (in the locale's order).
  if (pieces.length === 1 && (pieces[0]!.length === 8 || pieces[0]!.length === 6)) {
    const run = pieces[0]!;
    const yearLen = run.length === 8 ? 4 : 2;
    pieces = [];
    let at = 0;
    for (const p of pattern.order) {
      const len = p === "year" ? yearLen : 2;
      pieces.push(run.slice(at, at + len));
      at += len;
    }
  }
  if (pieces.length !== 3) return null;
  // Four figures first is the ISO order, whatever the locale.
  const order: DatePart[] = pieces[0]!.length === 4 ? ["year", "month", "day"] : pattern.order;
  const got: Partial<Record<DatePart, string>> = {};
  order.forEach((p, i) => (got[p] = pieces[i]));
  const { day, month, year } = got as Record<DatePart, string>;
  if (day.length > 2 || month.length > 2 || (year.length !== 2 && year.length !== 4)) return null;
  const y = year.length === 2 ? fullYear(Number(year), now) : Number(year);
  return isoDate(y, Number(month), Number(day));
}

/**
 * The first day of the week, 0 for Sunday to 6 for Saturday. Intl knows it
 * where the browser has weekInfo; otherwise Sunday in the countries that
 * start there, Monday everywhere else.
 */
export function weekStart(locale: string): number {
  try {
    const loc = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const info = loc.getWeekInfo?.() ?? loc.weekInfo;
    if (info?.firstDay) return info.firstDay % 7;
    const region = loc.maximize().region ?? "";
    return SUNDAY_FIRST.has(region) ? 0 : 1;
  } catch {
    return 1;
  }
}
const SUNDAY_FIRST = new Set(["US", "CA", "MX", "BR", "JP", "IN", "IL", "PH", "KR", "TW", "HK", "BD", "ZA", "AU"]);

/** Month names in the locale, January first. */
export function monthNames(locale: string, width: "long" | "short" = "long") {
  const f = dateFormat(locale, { month: width, timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, m) => f.format(new Date(Date.UTC(2026, m, 1))));
}

/** Weekday names in the locale, starting from `start` (0 is Sunday). */
export function weekdayNames(locale: string, start: number, width: "long" | "short" | "narrow" = "short") {
  const f = dateFormat(locale, { weekday: width, timeZone: "UTC" });
  // 4 January 2026 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2026, 0, 4 + ((start + i) % 7)))));
}

/** A date written out in full, for screen readers: "Saturday, 24 October 2026". */
export function longDate(iso: string, locale: string) {
  const d = splitIso(iso);
  if (!d) return iso;
  return dateFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(new Date(Date.UTC(d.year, d.month - 1, d.day)));
}

/** Today in the browser's own time zone, as a stored date. */
export function todayIso(now: Date = new Date()) {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** A stored date moved by some days (or months, kept within the month). */
export function shiftDate(iso: string, days: number, months = 0): string {
  const d = splitIso(iso)!;
  if (months) {
    const total = d.year * 12 + (d.month - 1) + months;
    const year = Math.floor(total / 12);
    const month0 = total - year * 12;
    return isoDate(year, month0 + 1, Math.min(d.day, daysIn(year, month0)))!;
  }
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day + days));
  return `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** 0 for Sunday to 6 for Saturday. */
export function weekdayOf(iso: string) {
  const d = splitIso(iso)!;
  return new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
}

/* ---------- times ---------- */

/** Whether the locale writes times on a 12-hour clock (with AM and PM). */
export function uses12Hour(locale: string) {
  const cycle = dateFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
  return cycle === "h12" || cycle === "h11";
}

/** A stored time as the locale writes it: "2:30 PM", "14:30", "午後2:30". */
export function formatTime(hhmm: string | null | undefined, locale: string): string {
  if (!hhmm) return "";
  const m = /^(\d{2}):(\d{2})/.exec(hhmm);
  if (!m) return hhmm;
  return dateFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" })
    .format(new Date(Date.UTC(2026, 0, 1, Number(m[1]), Number(m[2]))))
    .replace(/ /g, " ");
}

/** The words the locale uses for morning and afternoon, as typed lower-case. */
function dayPeriods(locale: string): { am: string[]; pm: string[] } {
  const f = dateFormat(locale, { hour: "numeric", hour12: true, timeZone: "UTC" });
  const word = (h: number) =>
    f
      .formatToParts(new Date(Date.UTC(2026, 0, 1, h)))
      .find((p) => p.type === "dayPeriod")
      ?.value.toLowerCase()
      .replace(/[\s.]/g, "");
  const am = ["am", "a"];
  const pm = ["pm", "p"];
  const a = word(9);
  const p = word(21);
  if (a) am.unshift(a);
  if (p) pm.unshift(p);
  return { am, pm };
}

/**
 * Typed text as a stored time; null when it is not one. Reads 14:30, 1430,
 * 2:30pm, 2.30 PM, 2 p, 午後2:30 and 14h30. Without AM or PM the hour is
 * read on the 24-hour clock.
 */
export function parseTime(text: string, locale: string): string | null {
  let t = latinDigits(text).replace(MARKS, "").toLowerCase().replace(/ /g, " ").trim();
  if (!t) return null;
  const { am, pm } = dayPeriods(locale);
  let period: "am" | "pm" | null = null;
  const compact = t.replace(/[\s.]/g, "");
  for (const [words, which] of [[pm, "pm"], [am, "am"]] as const) {
    const w = words.find((x) => x && (compact.endsWith(x) || compact.startsWith(x)));
    if (w && !/^\d+$/.test(w)) {
      period = which;
      t = compact.startsWith(w) && !/^\d/.test(compact) ? compact.slice(w.length) : compact.slice(0, compact.length - w.length);
      break;
    }
  }
  t = t.replace(/\s+/g, "");
  let hour: number;
  let minute = 0;
  const m = /^(\d{1,2})(?:[:.h](\d{2}))?$/.exec(t);
  if (m) {
    hour = Number(m[1]);
    if (m[2]) minute = Number(m[2]);
  } else if (/^\d{3,4}$/.test(t)) {
    hour = Number(t.slice(0, t.length - 2));
    minute = Number(t.slice(-2));
  } else return null;
  if (minute > 59) return null;
  if (period) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (period === "pm" ? 12 : 0);
  } else if (hour > 23) return null;
  return `${pad(hour)}:${pad(minute)}`;
}

/** Every time of day in steps of some minutes, as stored. */
export function timeSlots(step = 15) {
  const out: string[] = [];
  for (let m = 0; m < 24 * 60; m += step) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  return out;
}

/**
 * The slots that match what has been typed so far: "2" offers 2:00 and the
 * quarters after it (in the morning and afternoon on a 12-hour clock), "14"
 * the 14:00s, "2:3" 2:30. Nothing typed offers the whole day.
 */
export function matchingTimes(typed: string, locale: string, step = 15): string[] {
  const all = timeSlots(step);
  const q = latinDigits(typed).toLowerCase().replace(MARKS, "").replace(/[\s\u202f.]/g, "");
  if (!q) return all;
  const twelve = uses12Hour(locale);
  let digits = q.replace(/[^\d:h]/g, "").replace("h", ":");
  const letters = q.replace(/[\d:h]/g, "");
  // A run of three or four figures is an hour and minutes: 230, 1430.
  if (/^\d{3,4}$/.test(digits)) digits = `${digits.slice(0, -2)}:${digits.slice(-2)}`;
  const hits = all.filter((slot) => {
    const [hh, mm] = slot.split(":") as [string, string];
    const h = Number(hh);
    const h12 = ((h + 11) % 12) + 1;
    const period = formatTime(slot, locale).toLowerCase().replace(/[\d:\s\u202f.]/g, "");
    if (letters && !(period.startsWith(letters) || (letters[0] === "a" && h < 12) || (letters[0] === "p" && h >= 12))) return false;
    if (!digits) return true;
    const [qh, qm = ""] = digits.split(":");
    if (qh === "" || Number.isNaN(Number(qh))) return false;
    const hourOk = twelve && !(Number(qh) === 0 || Number(qh) > 12) ? h12 === Number(qh) : h === Number(qh);
    return hourOk && (!digits.includes(":") || mm.startsWith(qm));
  });
  const exact = parseTime(typed, locale);
  if (exact && !hits.includes(exact)) hits.unshift(exact);
  return hits;
}

/* ---------- which locale ---------- */

/**
 * The locale a live form writes dates in: its language, with the visitor's own
 * region when their browser speaks the same language (a British visitor to an
 * English form gets 24/10/2026, an American one 10/24/2026).
 */
export function localeForLang(lang: string, browser: readonly string[] = []): string {
  const own = browser.find((b) => b.toLowerCase().split("-")[0] === lang.toLowerCase());
  return own ?? lang;
}
