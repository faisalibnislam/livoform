import { describe, expect, it } from "vitest";
import {
  datePattern,
  formatDate,
  formatTime,
  localeForLang,
  matchingTimes,
  monthNames,
  parseDate,
  parseTime,
  shiftDate,
  uses12Hour,
  weekStart,
  weekdayNames,
} from "./dateFormat";
import { LANGS } from "../../convex/model/langs";

const NOW = new Date(2026, 9, 24);
const ISO = "2026-10-24";

describe("dates in each locale", () => {
  const written: Record<string, string> = {
    "en-US": "10/24/2026",
    "en-GB": "24/10/2026",
    de: "24.10.2026",
    fr: "24/10/2026",
    es: "24/10/2026",
    pt: "24/10/2026",
    it: "24/10/2026",
    nl: "24-10-2026",
    ja: "2026/10/24",
    zh: "2026/10/24",
    ar: "24/10/2026",
    hi: "24/10/2026",
    bn: "24/10/2026",
  };

  it("writes a stored date the way the locale does, in Latin figures", () => {
    for (const [locale, text] of Object.entries(written)) {
      expect(formatDate(ISO, datePattern(locale)), locale).toBe(text);
    }
  });

  it("reads back what it wrote, for every language a form can be in", () => {
    for (const lang of [...LANGS, "en-US", "en-GB"]) {
      const p = datePattern(lang);
      expect(parseDate(formatDate(ISO, p), p, NOW), lang).toBe(ISO);
      expect(parseDate(formatDate("2024-02-29", p), p, NOW), lang).toBe("2024-02-29");
    }
  });

  it("spells the pattern out for a placeholder", () => {
    expect(datePattern("en-US").hint).toBe("MM/DD/YYYY");
    expect(datePattern("en-GB").hint).toBe("DD/MM/YYYY");
    expect(datePattern("de").hint).toBe("TT.MM.JJJJ");
    expect(datePattern("fr").hint).toBe("JJ/MM/AAAA");
    expect(datePattern("ja").hint).toBe("YYYY/MM/DD");
  });

  it("reads typed dates leniently, in the locale's order", () => {
    const us = datePattern("en-US");
    const gb = datePattern("en-GB");
    const de = datePattern("de");
    const ja = datePattern("ja");
    expect(parseDate("3/4/2026", us, NOW)).toBe("2026-03-04");
    expect(parseDate("3/4/2026", gb, NOW)).toBe("2026-04-03");
    expect(parseDate("3-4-26", gb, NOW)).toBe("2026-04-03");
    expect(parseDate("03.04.26", de, NOW)).toBe("2026-04-03");
    expect(parseDate("3 4 1999", de, NOW)).toBe("1999-04-03");
    expect(parseDate("2026.4.3", ja, NOW)).toBe("2026-04-03");
    expect(parseDate("2026年4月3日", ja, NOW)).toBe("2026-04-03");
    expect(parseDate("24102026", gb, NOW)).toBe(ISO);
    expect(parseDate("102426", us, NOW)).toBe(ISO);
    // An ISO date is read as one whatever the locale.
    expect(parseDate("2026-10-24", us, NOW)).toBe(ISO);
    // Figures from other scripts.
    expect(parseDate("٢٤/١٠/٢٠٢٦", datePattern("ar"), NOW)).toBe(ISO);
    expect(parseDate("২৪/১০/২০২৬", datePattern("bn"), NOW)).toBe(ISO);
    expect(parseDate("२४/१०/२०२६", datePattern("hi"), NOW)).toBe(ISO);
  });

  it("takes a two-digit year as the nearest one, never far in the future", () => {
    const gb = datePattern("en-GB");
    expect(parseDate("1/1/30", gb, NOW)).toBe("2030-01-01");
    expect(parseDate("1/1/60", gb, NOW)).toBe("1960-01-01");
  });

  it("refuses what is not a real day", () => {
    const gb = datePattern("en-GB");
    for (const bad of ["", "hello", "31/02/2026", "29/02/2025", "1/13/2026", "1/1/202", "1/1", "123/1/2026", "1/1/2026/1"]) {
      expect(parseDate(bad, gb, NOW), bad).toBeNull();
    }
    expect(parseDate("13/1/2026", datePattern("en-US"), NOW)).toBeNull();
  });

  it("starts the week where the locale does", () => {
    expect(weekStart("en-US")).toBe(0);
    expect(weekStart("en-GB")).toBe(1);
    expect(weekStart("de")).toBe(1);
    expect(weekStart("fr")).toBe(1);
    expect(weekStart("ja")).toBe(0);
  });

  it("names months and weekdays in the language", () => {
    expect(monthNames("de")[2]).toBe("März");
    expect(monthNames("fr")[0]).toBe("janvier");
    expect(weekdayNames("en-US", 0)[0]).toBe("Sun");
    expect(weekdayNames("en-GB", 1)[0]).toBe("Mon");
    expect(weekdayNames("en-GB", 1)[6]).toBe("Sun");
  });

  it("moves through the calendar", () => {
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftDate("2026-01-31", 0, 1)).toBe("2026-02-28");
    expect(shiftDate("2026-01-15", 0, -13)).toBe("2024-12-15");
  });
});

describe("times in each locale", () => {
  it("uses the locale's clock", () => {
    expect(uses12Hour("en-US")).toBe(true);
    expect(uses12Hour("en-GB")).toBe(false);
    expect(uses12Hour("de")).toBe(false);
    expect(uses12Hour("ja")).toBe(false);
    expect(formatTime("14:30", "en-US")).toBe("2:30 PM");
    expect(formatTime("09:05", "en-US")).toBe("9:05 AM");
    expect(formatTime("14:30", "en-GB")).toBe("14:30");
    expect(formatTime("14:30", "de")).toBe("14:30");
    expect(formatTime("14:30", "fr")).toBe("14:30");
    expect(formatTime("14:30", "es")).toBe("14:30");
    expect(formatTime("14:30", "ja")).toBe("14:30");
  });

  it("reads back what it wrote, for every language a form can be in", () => {
    for (const lang of [...LANGS, "en-US", "en-GB"]) {
      for (const t of ["00:00", "09:05", "12:00", "14:30", "23:45"]) {
        expect(parseTime(formatTime(t, lang), lang), `${lang} ${t}`).toBe(t);
      }
    }
  });

  it("reads typed times leniently", () => {
    expect(parseTime("2:30 pm", "en-US")).toBe("14:30");
    expect(parseTime("2:30PM", "en-US")).toBe("14:30");
    expect(parseTime("2.30 p.m.", "en-GB")).toBe("14:30");
    expect(parseTime("2p", "en-US")).toBe("14:00");
    expect(parseTime("12 am", "en-US")).toBe("00:00");
    expect(parseTime("12pm", "en-US")).toBe("12:00");
    expect(parseTime("1430", "de")).toBe("14:30");
    expect(parseTime("14h30", "fr")).toBe("14:30");
    expect(parseTime("9", "de")).toBe("09:00");
    expect(parseTime("午後2:30", "ja")).toBe("14:30");
    expect(parseTime("٢:٣٠ م", "ar")).toBe("14:30");
  });

  it("refuses what is not a time", () => {
    for (const bad of ["", "abc", "25:00", "12:60", "13 pm", "0 am", "1:2"]) expect(parseTime(bad, "en-US"), bad).toBeNull();
  });

  it("offers the quarter hours that match what is typed", () => {
    expect(matchingTimes("", "en-US")).toHaveLength(96);
    expect(matchingTimes("2", "en-US")).toEqual(["02:00", "02:15", "02:30", "02:45", "14:00", "14:15", "14:30", "14:45"]);
    expect(matchingTimes("2p", "en-US")).toEqual(["14:00", "14:15", "14:30", "14:45"]);
    expect(matchingTimes("14", "de")).toEqual(["14:00", "14:15", "14:30", "14:45"]);
    expect(matchingTimes("14:3", "de")).toEqual(["14:30"]);
    expect(matchingTimes("1410", "de")).toEqual(["14:10"]);
  });
});

describe("which locale a live form uses", () => {
  it("keeps the visitor's region when their browser speaks the form's language", () => {
    expect(localeForLang("en", ["en-GB", "en"])).toBe("en-GB");
    expect(localeForLang("en", ["de-DE"])).toBe("en");
    expect(localeForLang("de", ["en-US", "de-AT"])).toBe("de-AT");
  });
});
