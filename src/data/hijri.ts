/**
 * Hijri dates for the prayer-time schedule, read from the static `hijri/hijri.json` only (month starts, names, key days).
 * No calendar library and no Intl calendar at build or run time: a date's Hijri day is plain arithmetic from the month
 * start that precedes it. Extend / correct the data in the JSON (see its `_readme` and scripts/build-hijri-json.mjs).
 * Pure TS: safe in .astro files and React islands.
 */
import data from "./hijri/hijri.json";
import type { LangOptions } from "./i18n";

/** First Gregorian year that shows Hijri dates in the schedule. */
export const HIJRI_FROM_YEAR = 2027;

export interface HijriMonthStart {
  year: number;
  month: number; // 1-12
  start: string; // YYYY-MM-DD, Gregorian date of day 1
  /** umm-al-qura = calculated; calendar = checked against the printed Den Haag prayer calendar; announced = officially announced. */
  source: "umm-al-qura" | "calendar" | "announced";
}

export interface HijriDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-30
  /** Days in this month (29/30). */
  length: number;
  /** Month start is only calculated (moon-sighted month not announced yet). */
  expected: boolean;
}

export interface KeyDay {
  month: number;
  day: number;
  name: Record<LangOptions, string>;
}

const MONTHS = data.months as HijriMonthStart[];
const SIGHTED = new Set<number>(data.sightedMonths);
const DAY = 86_400_000;
const toDays = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY;
const STARTS = MONTHS.map((m) => toDays(m.start));

/** Hijri date of a Gregorian day (YYYY-MM-DD; the daytime date), or undefined outside the JSON's range. */
export function hijriFor(iso: string): HijriDate | undefined {
  const t = toDays(iso);
  // The last entry only closes the month before it, so a date needs a following start.
  for (let i = STARTS.length - 2; i >= 0; i--) {
    if (t >= STARTS[i]) {
      if (t >= STARTS[i + 1]) return undefined;
      const m = MONTHS[i];
      return {
        year: m.year,
        month: m.month,
        day: t - STARTS[i] + 1,
        length: STARTS[i + 1] - STARTS[i],
        expected: SIGHTED.has(m.month) && m.source !== "announced",
      };
    }
  }
  return undefined;
}

// --- Arabic script ---------------------------------------------------------------------------------
export const monthNameAr = (month: number) => data.monthNames.ar[month - 1];
export const monthShortAr = (month: number) => data.monthShort.ar[month - 1];
/** Arabic-Indic digits: 16 → ١٦ */
export const arabicDigits = (n: number | string) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
/** Day numbers next to Arabic month names in Arabic-Indic digits (١٦)? Years always stay "1448" (owner's choice). */
export const ARABIC_DIGITS_FOR_DAYS = false;
export const hijriDayAr = (day: number) => (ARABIC_DIGITS_FOR_DAYS ? arabicDigits(day) : String(day));
/** "16 رجب 1448" (no year suffix, by choice: neither H/AH nor هـ; the year in normal digits). */
export const formatHijriAr = (h: HijriDate) => `${hijriDayAr(h.day)} ${monthNameAr(h.month)} ${h.year}`;

export const KEY_DAYS = data.keyDays as KeyDay[];
export const keyDayFor = (h: HijriDate | undefined) =>
  h ? KEY_DAYS.find((k) => k.month === h.month && k.day === h.day) : undefined;

export const hijriStrings: Record<
  LangOptions,
  { expected: string; note: string }
> = {
  nl: {
    expected: "verwacht",
    note: "De Hijri-data (onder elke datum) zijn indicatief. Begin en einde van Ramadan en de feestdagen volgen de officiële aankondiging. Een islamitische dag begint bij Maghrib op de avond ervoor.",
  },
  id: {
    expected: "perkiraan",
    note: "Tanggal Hijriah (di bawah setiap tanggal) bersifat perkiraan. Awal dan akhir Ramadhan serta hari raya mengikuti pengumuman resmi. Hari dalam Islam dimulai saat Maghrib pada malam sebelumnya.",
  },
  en: {
    expected: "expected",
    note: "The Hijri dates (under each date) are indicative. The start and end of Ramadan and the Eid days follow the official announcement. An Islamic day begins at Maghrib the evening before.",
  },
};
