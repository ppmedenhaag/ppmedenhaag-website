// Strings of the sholat app (docs/sholat-app.md). Prayer-related wording that the website already has (verse, "next",
// "Fadjr ends at sunrise", "Full {year} schedule", "not available") comes from `prayerStrings` in src/data/prayer.ts.
import type { LangOptions } from "../../data/i18n";

/** Order of the language switch; also the app's default (`id`) first. */
export const APP_LANGS = ["id", "nl", "en"] as const satisfies readonly LangOptions[];
export const LANG_STORAGE_KEY = "sholat-lang";

export interface AppStrings {
  /** App name: header, <title>. */
  title: string;
  /** Under the clock: the clock always shows Den Haag time, also for a visitor in Indonesia. */
  zone: string;
  /** Countdown sentence: "{name} in {time}". */
  inTime: string;
  /** Appended to Fadjr's name after Isha. */
  tomorrow: string;
  /** Second line of the Shoroeq row. */
  sunrise: string;
  langLabel: string;
  install: string;
  iosHint: string;
  updateReady: string;
  reload: string;
  donate: string;
  /** Short label for the section with the six times (screen readers). */
  today: string;
}

export const appStrings: Record<LangOptions, AppStrings> = {
  id: {
    title: "Jadwal Sholat Den Haag",
    zone: "Waktu Den Haag (CET/CEST)",
    inTime: "{name} dalam {time}",
    tomorrow: "besok",
    sunrise: "terbit matahari",
    langLabel: "Bahasa",
    install: "Pasang aplikasi",
    iosHint: "Di iPhone: ketuk Bagikan, lalu “Tambahkan ke Layar Utama”.",
    updateReady: "Versi baru tersedia.",
    reload: "Muat ulang",
    donate: "Infaq",
    today: "Jadwal hari ini",
  },
  nl: {
    title: "Gebedstijden Den Haag",
    zone: "Tijd in Den Haag (CET/CEST)",
    inTime: "{name} over {time}",
    tomorrow: "morgen",
    sunrise: "zonsopgang",
    langLabel: "Taal",
    install: "App installeren",
    iosHint: "Op iPhone: tik op Delen en dan ‘Zet op beginscherm’.",
    updateReady: "Er is een nieuwe versie.",
    reload: "Vernieuwen",
    donate: "Doneren",
    today: "Tijden van vandaag",
  },
  en: {
    title: "Prayer Times The Hague",
    zone: "Time in The Hague (CET/CEST)",
    inTime: "{name} in {time}",
    tomorrow: "tomorrow",
    sunrise: "sunrise",
    langLabel: "Language",
    install: "Install app",
    iosHint: "On iPhone: tap Share, then “Add to Home Screen”.",
    updateReady: "A new version is available.",
    reload: "Reload",
    donate: "Donate",
    today: "Today's times",
  },
};
