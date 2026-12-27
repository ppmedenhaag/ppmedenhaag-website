/**
 * Prayer-time schedule for Den Haag: data access, Amsterdam-time helpers and
 * the nl/id/en strings shared by the homepage island and the yearly page.
 *
 * Replaces the stand-alone Remix app that used to be embedded as an iframe
 * (sholat.ppmedenhaag.nl). Pure TS, no Node/DOM-only APIs, so it is safe to
 * import from both `.astro` files and React islands.
 *
 * Source of the times is switchable, see `prayer/config.ts`:
 *  - "generated" (default): winter-time base table + DST rule (`prayer/generate.ts`), every year from 2025,
 *    except years in PRINTED_YEARS: their transcribed printed calendar wins (the base table drifts ±1 min between years).
 *  - "manual": hand-maintained `prayer/gebedstijden-<year>.json`, registered in MANUAL_SCHEDULES below
 *    (shape: `{ year, months: [ [ [fadjr, shoroeq, dhohr, asr, maghrib, isha] × days ] × 12 ] }`, zero-padded "HH:MM").
 */
import schedule2026 from "./prayer/gebedstijden-2026.json";
import schedule2027 from "./prayer/gebedstijden-2027.json";
import { PRAYER_SOURCE, MIN_GENERATED_YEAR } from "./prayer/config";
import { generateYear, lastSunday, type Times } from "./prayer/generate";
import type { LangOptions } from "./i18n";

export { lastSunday, type Times };
export { PRAYER_SOURCE };

export const TIME_ZONE = "Europe/Amsterdam";

/** Column order of every day row in the JSON files. */
export const PRAYER_NAMES = ["Fadjr", "Shoroeq", "Dhohr", "Asr", "Maghrib", "Isha"] as const;

/** The same columns in Arabic script (table headers of the yearly page, as on the printed Den Haag calendar). */
export const PRAYER_NAMES_AR = ["الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"] as const;

export interface YearSchedule {
  year: number;
  /** months[0..11][day - 1] */
  months: Times[][];
}

/** BCP-47 tags for Intl. (`locales` in i18n.ts has the non-existent "en-UK".) */
export const INTL_TAG: Record<LangOptions, string> = {
  nl: "nl-NL",
  id: "id-ID",
  en: "en-GB",
};

/** Slug is Dutch in every locale, like the other /ibadah/ pages. */
export const PRAYER_PAGE_SLUG = "ibadah/gebedstijden/";

// ---------------------------------------------------------------------------
// Time helpers — everything is evaluated in Europe/Amsterdam, never in the
// visitor's own time zone (a visitor in Jakarta must still see Den Haag times).
// ---------------------------------------------------------------------------

const amsterdamFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export interface AmsterdamNow {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  minutes: number; // minutes since local midnight
  seconds: number; // 0-59
}

export function amsterdamNow(date: Date = new Date()): AmsterdamNow {
  const p: Record<string, string> = {};
  for (const part of amsterdamFormat.formatToParts(date)) p[part.type] = part.value;
  return {
    year: +p.year,
    month: +p.month,
    day: +p.day,
    minutes: +p.hour * 60 + +p.minute,
    seconds: +p.second,
  };
}

/**
 * The instant of an Amsterdam wall-clock time (month 1-12; day may overflow, e.g. day + 1 for tomorrow).
 * Never minutes arithmetic across midnight: on DST nights the next Fadjr is 23 or 25 hours after the same wall time.
 * Prayer times never fall in the 02:00-03:00 DST gap/overlap, so the result is unambiguous for them.
 */
export function amsterdamInstant(year: number, month: number, day: number, minutes: number): Date {
  const wallAsUtc = Date.UTC(year, month - 1, day, 0, minutes);
  let t = wallAsUtc;
  for (let i = 0; i < 2; i++) {
    const a = amsterdamNow(new Date(t));
    const shownAsUtc = Date.UTC(a.year, a.month - 1, a.day, 0, a.minutes, a.seconds);
    t += wallAsUtc - shownAsUtc;
  }
  return new Date(t);
}

export interface NextPrayer {
  /** Index into PRAYER_NAMES (after Isha: 0 = tomorrow's Fadjr). */
  index: number;
  /** "HH:MM" as printed in the schedule. */
  time: string;
  tomorrow: boolean;
  /** Milliseconds from `now` until that time (> 0). */
  ms: number;
}

/**
 * The next time in the schedule (Shoroeq included) and how long until it, at any moment of the day.
 * After Isha it is tomorrow's Fadjr (also across 31 Dec → 1 Jan). Undefined when a day has no schedule.
 * The homepage widget keeps using `prayerState().minutesLeft` (under an hour only).
 */
export function nextPrayer(now: Date = new Date()): NextPrayer | undefined {
  const a = amsterdamNow(now);
  const today = timesFor(a.year, a.month, a.day);
  if (!today) return undefined;
  const t = today.map(toMinutes);
  const i = t.findIndex((m) => m > a.minutes);
  if (i !== -1) {
    const at = amsterdamInstant(a.year, a.month, a.day, t[i]);
    return { index: i, time: today[i], tomorrow: false, ms: at.getTime() - now.getTime() };
  }
  const d = new Date(Date.UTC(a.year, a.month - 1, a.day + 1));
  const [y, m, day] = [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
  const tomorrow = timesFor(y, m, day);
  if (!tomorrow) return undefined;
  const at = amsterdamInstant(y, m, day, toMinutes(tomorrow[0]));
  return { index: 0, time: tomorrow[0], tomorrow: true, ms: at.getTime() - now.getTime() };
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":");
  return +h * 60 + +m;
}

/** Hand-maintained files, used when PRAYER_SOURCE === "manual". */
const MANUAL_SCHEDULES: Record<number, YearSchedule> = {
  2026: schedule2026 as unknown as YearSchedule,
  2027: schedule2027 as unknown as YearSchedule,
};

/**
 * Years transcribed from the printed Den Haag prayer calendar: their file is used in "generated" mode as well.
 * 2027: transcribed Dec 2026 from the owner's printed calendar (172 of 2190 times differ by 1 minute from the base table).
 * (2026 is not listed: that file is identical to the generated times.)
 */
const PRINTED_YEARS = new Set([2027]);

const generatedCache = new Map<number, YearSchedule>();

export function getSchedule(year: number): YearSchedule | undefined {
  if (PRAYER_SOURCE === "manual" || PRINTED_YEARS.has(year)) return MANUAL_SCHEDULES[year];
  if (!Number.isInteger(year) || year < MIN_GENERATED_YEAR) return undefined;
  let cached = generatedCache.get(year);
  if (!cached) {
    cached = { year, months: generateYear(year) };
    generatedCache.set(year, cached);
  }
  return cached;
}

const manualYears = Object.keys(MANUAL_SCHEDULES).map(Number);

/**
 * Year shown on the yearly page: the current Amsterdam year at build time (generated), or in manual mode
 * that year if it has a file, else the newest file. Rebuild on 1 January to roll over.
 */
export const LATEST_YEAR =
  PRAYER_SOURCE === "manual"
    ? manualYears.includes(amsterdamNow().year)
      ? amsterdamNow().year
      : Math.max(...manualYears)
    : Math.max(amsterdamNow().year, MIN_GENERATED_YEAR);

/** First year with its own page at /ibadah/gebedstijden/<year>/ (year pages added Dec 2026; 2026 included so it stays
 * reachable after the main page rolls over to 2027). */
export const FIRST_YEAR_PAGE = 2026;

/**
 * Years with their own /ibadah/gebedstijden/<year>/ page: FIRST_YEAR_PAGE through the year after the build year,
 * so a published year URL keeps existing after later rebuilds, and next year's page exists from the build onwards.
 * Years without data (manual source without a file) are skipped.
 */
export const YEAR_PAGES: number[] = Array.from(
  { length: Math.max(0, LATEST_YEAR + 2 - FIRST_YEAR_PAGE) },
  (_, i) => FIRST_YEAR_PAGE + i,
).filter((y) => getSchedule(y));

/**
 * The homepage widget links next year's page only from this month (1-12, Amsterdam date in the browser) to 31 December.
 * So on 1 January the old year's link disappears by itself, with no rebuild.
 */
export const NEXT_YEAR_LINK_FROM_MONTH = 12;

/** Locale-less slug of a year page, for getRelativeLocaleUrl(). */
export const yearPageSlug = (year: number) => `${PRAYER_PAGE_SLUG}${year}/`;

export function timesFor(year: number, month: number, day: number): Times | undefined {
  return getSchedule(year)?.months[month - 1]?.[day - 1];
}

export interface PrayerState {
  /** Index into PRAYER_NAMES of the prayer to highlight, or -1 (between sunrise and Dhohr). */
  active: number;
  /** Index into PRAYER_NAMES of the upcoming time, or -1 after Isha. */
  next: number;
  /** Minutes until `next`, only when it is under an hour (else undefined). */
  minutesLeft?: number;
}

/**
 * Which prayer is current, given today's times and the minutes since midnight.
 *
 * - Before Fadjr (incl. just after midnight) Isha of the previous night is
 *   still current. The old app highlighted nothing between 00:00 and Fadjr.
 * - Between Shoroeq and Dhohr no obligatory prayer is highlighted (sunrise → noon; optional prayers such as Dhuha fall here).
 */
export function prayerState(times: Times, minutes: number): PrayerState {
  const t = times.map(toMinutes);
  let current = -1;
  for (let i = 0; i < t.length; i++) if (minutes >= t[i]) current = i;

  const next = current === t.length - 1 ? -1 : current + 1;
  const left = next === -1 ? undefined : t[next] - minutes;
  return {
    active: current === -1 ? t.length - 1 : current === 1 ? -1 : current,
    next,
    minutesLeft: left !== undefined && left > 0 && left < 60 ? left : undefined,
  };
}

// ---------------------------------------------------------------------------
// Strings
// ---------------------------------------------------------------------------

export interface PrayerStrings {
  widgetTitle: string;
  next: string;
  /** Shown while Fadjr is current: the Fadjr period ends at sunrise (Shoroeq). */
  fadjrEnds: string;
  fullSchedule: string; // "{year}" placeholder
  /** Homepage link to the current year while a next-year link ("fullSchedule") is shown. "{year}" placeholder */
  yearSchedule: string;
  /** Label of the year switcher on the schedule pages. */
  year: string;
  unavailable: string;
  pageTitle: string; // "{year}" placeholder
  pageIntro: string;
  date: string;
  jumuah: string;
  dstStart: string;
  dstEnd: string;
  months: string;
  note: string;
  verse: string;
  verseSource: string;
}

export const prayerStrings: Record<LangOptions, PrayerStrings> = {
  nl: {
    widgetTitle: "Gebedstijden voor de regio Den Haag",
    next: "Volgende",
    fadjrEnds: "Fadjr eindigt bij zonsopgang (Shoroeq)",
    fullSchedule: "Volledig rooster {year}",
    yearSchedule: "Rooster {year}",
    year: "Jaar",
    unavailable: "De gebedstijden van vandaag zijn nog niet beschikbaar.",
    pageTitle: "Gebedstijden Den Haag {year}",
    pageIntro:
      "Het volledige jaarrooster van de gebedstijden voor de regio Den Haag, per dag en in Nederlandse tijd (CET/CEST).",
    date: "Datum",
    jumuah: "Vrijdag (Djoemoea)",
    dstStart: "Zomertijd begint",
    dstEnd: "Wintertijd begint",
    months: "Maanden",
    note: "Tijden gelden voor Den Haag en omgeving. Shoroeq is zonsopgang.",
    verse:
      "“Voorwaar, het gebed is voor de gelovigen een voorgeschreven plicht op vastgestelde tijden.”",
    verseSource: "An-Nisa 4:103",
  },
  id: {
    widgetTitle: "Jadwal Sholat Area Den Haag",
    next: "Berikutnya",
    fadjrEnds: "Waktu Shubuh berakhir saat terbit matahari (Shoroeq)",
    fullSchedule: "Jadwal lengkap {year}",
    yearSchedule: "Jadwal {year}",
    year: "Tahun",
    unavailable: "Jadwal sholat hari ini belum tersedia.",
    pageTitle: "Jadwal Sholat Den Haag {year}",
    pageIntro:
      "Jadwal sholat lengkap setahun untuk area Den Haag, per hari dan dalam waktu Belanda (CET/CEST).",
    date: "Tanggal",
    jumuah: "Jumat",
    dstStart: "Waktu musim panas dimulai",
    dstEnd: "Waktu musim dingin dimulai",
    months: "Bulan",
    note: "Waktu berlaku untuk Den Haag dan sekitarnya. Shoroeq adalah waktu terbit matahari.",
    verse:
      "“Sungguh, sholat itu adalah kewajiban yang ditentukan waktunya atas orang-orang yang beriman.”",
    verseSource: "An-Nisa 4:103",
  },
  en: {
    widgetTitle: "Prayer Times for The Hague Area",
    next: "Next",
    fadjrEnds: "Fadjr ends at sunrise (Shoroeq)",
    fullSchedule: "Full {year} schedule",
    yearSchedule: "{year} schedule",
    year: "Year",
    unavailable: "Today's prayer times are not available yet.",
    pageTitle: "Prayer Times The Hague {year}",
    pageIntro:
      "The full-year prayer timetable for The Hague area, day by day, in Dutch time (CET/CEST).",
    date: "Date",
    jumuah: "Friday (Jumu'ah)",
    dstStart: "Daylight saving time starts",
    dstEnd: "Daylight saving time ends",
    months: "Months",
    note: "Times apply to The Hague and surroundings. Shoroeq is sunrise.",
    verse:
      "“Indeed, prayer has been decreed upon the believers at specified times.”",
    verseSource: "An-Nisa 4:103",
  },
};

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}
