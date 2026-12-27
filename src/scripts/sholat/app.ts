// Client side of the sholat PWA (docs/sholat-app.md): clock loop, live times, language switch, install prompt,
// service worker. Vanilla TS, no framework. All time logic is Europe/Amsterdam (src/data/prayer.ts), never the
// visitor's own zone. Static copy is switched by CSS (<html lang>, AppLayout); this file only fills the live parts.
import { INTL_TAG, NEXT_YEAR_LINK_FROM_MONTH, PRAYER_NAMES, TIME_ZONE, amsterdamNow, fill, nextPrayer, prayerState, prayerStrings, timesFor, toMinutes } from "../../data/prayer";
import type { LangOptions } from "../../data/i18n";
import { APP_LANGS, LANG_STORAGE_KEY, appStrings } from "./i18n";

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string) => [...document.querySelectorAll<T>(sel)];

const el = {
  clock: $("[data-clock]")!,
  date: $("[data-date]")!,
  current: $("[data-current]")!,
  nextLabel: $("[data-next-label]")!,
  countdown: $("[data-countdown]")!,
  list: $("[data-times]")!,
  unavailable: $("[data-unavailable]")!,
  todayLabel: $("[data-today-label]")!,
  rows: $$("[data-row]"),
  years: $$("[data-year]"),
  nextYears: $$("[data-next-year]"),
  nextYearLinks: $$<HTMLAnchorElement>("[data-next-year-link]"),
  labelsFull: $$("[data-label-full]"),
  labelsShort: $$("[data-label-short]"),
  yearPages: new Set(($("[data-year-pages]")?.dataset.yearPages ?? "").split(",").map(Number)),
  langButtons: $$<HTMLButtonElement>("[data-set-lang]"),
  install: $<HTMLButtonElement>("[data-install]")!,
  iosHint: $("[data-ios-hint]")!,
  update: $("[data-update]")!,
  reload: $<HTMLButtonElement>("[data-reload]")!,
};

// ---- language ---------------------------------------------------------------------------------------------

const isLang = (v: string | null | undefined): v is LangOptions => APP_LANGS.includes(v as (typeof APP_LANGS)[number]);
let lang: LangOptions = isLang(document.documentElement.lang) ? document.documentElement.lang : APP_LANGS[0];

const dateFormats = new Map<LangOptions, Intl.DateTimeFormat>();
const dateFormat = (l: LangOptions) => {
  let f = dateFormats.get(l);
  if (!f) {
    f = new Intl.DateTimeFormat(INTL_TAG[l], { timeZone: TIME_ZONE, weekday: "long", day: "numeric", month: "long", year: "numeric" });
    dateFormats.set(l, f);
  }
  return f;
};

function applyLang(next: LangOptions, save: boolean) {
  lang = next;
  document.documentElement.lang = next;
  document.title = appStrings[next].title;
  el.todayLabel.setAttribute("aria-label", appStrings[next].today);
  el.langButtons[0]?.parentElement?.setAttribute("aria-label", appStrings[next].langLabel);
  for (const b of el.langButtons) b.setAttribute("aria-pressed", String(b.dataset.setLang === next));
  if (save) {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      /* private mode: the choice lasts for this page only */
    }
  }
  render();
}

for (const b of el.langButtons) b.addEventListener("click", () => isLang(b.dataset.setLang) && applyLang(b.dataset.setLang, true));

// ?lang= was saved by the inline <head> script; drop it from the address so the saved choice wins from now on
// (keeps ?source=pwa, which only marks launches from the installed app).
const params = new URLSearchParams(location.search);
if (params.has("lang")) {
  params.delete("lang");
  const q = params.toString();
  history.replaceState(null, "", location.pathname + (q ? `?${q}` : "") + location.hash);
}

// ---- clock ------------------------------------------------------------------------------------------------

const pad = (n: number) => String(n).padStart(2, "0");
/** h:mm:ss, rounded up so the last second reads 0:00:01 and the next time takes over at :00. */
function duration(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 3600)}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
}
/** Writes only on change: the per-second loop touches the DOM as little as possible (and aria-live stays quiet). */
function setText(node: Element, text: string) {
  if (node.textContent !== text) node.textContent = text;
}
function setAttr(node: Element, name: string, value: string | null) {
  if (value === null) node.removeAttribute(name);
  else if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

function render() {
  const now = new Date();
  const a = amsterdamNow(now);
  const s = prayerStrings[lang];
  const app = appStrings[lang];

  setText(el.clock, `${pad(Math.floor(a.minutes / 60))}:${pad(a.minutes % 60)}:${pad(a.seconds)}`);
  setText(el.date, dateFormat(lang).format(now));
  for (const y of el.years) setText(y, String(a.year));
  // December: next year's page too (if this build has it), as on the homepage widget. Rolls over on 1 January by itself.
  const nextYear = a.month >= NEXT_YEAR_LINK_FROM_MONTH && el.yearPages.has(a.year + 1) ? a.year + 1 : undefined;
  for (const link of el.nextYearLinks) {
    if (link.hidden !== !nextYear) link.hidden = !nextYear;
    const href = nextYear ? (link.dataset.hrefTemplate ?? "").replace("{year}", String(nextYear)) : "";
    if (nextYear && link.getAttribute("href") !== href) link.setAttribute("href", href);
  }
  for (const y of el.nextYears) setText(y, String(nextYear ?? a.year + 1));
  for (const l of el.labelsFull) if (l.hidden !== !!nextYear) l.hidden = !!nextYear;
  for (const l of el.labelsShort) if (l.hidden !== !nextYear) l.hidden = !nextYear;

  const times = timesFor(a.year, a.month, a.day);
  el.list.hidden = !times;
  el.unavailable.hidden = !!times;
  if (!times) {
    setText(el.current, "");
    setText(el.nextLabel, "");
    setText(el.countdown, "");
    return;
  }

  const state = prayerState(times, a.minutes);
  const next = nextPrayer(now);
  el.rows.forEach((row, i) => {
    setText(row.querySelector("[data-time]")!, times[i]);
    setAttr(row, "aria-current", state.active === i ? "time" : null);
    setAttr(row, "data-next", next && !next.tomorrow && next.index === i && state.active !== i ? "" : null);
  });

  // Current: before Fadjr it is still last night's Isha (no time shown: today's Isha is this evening).
  const beforeFadjr = a.minutes < toMinutes(times[0]);
  setText(
    el.current,
    state.active === -1 ? "" : beforeFadjr ? PRAYER_NAMES[state.active] : `${PRAYER_NAMES[state.active]} · ${times[state.active]}`,
  );

  if (!next) {
    setText(el.nextLabel, "");
    setText(el.countdown, "");
  } else if (state.active === 0) {
    // Fadjr's period ends at sunrise: say so, with the countdown to Shoroeq.
    setText(el.nextLabel, `${s.fadjrEnds}: ${times[1]} · `);
    setText(el.countdown, duration(next.ms));
  } else {
    const name = next.tomorrow ? `${PRAYER_NAMES[next.index]} (${app.tomorrow})` : PRAYER_NAMES[next.index];
    const [before, after = ""] = fill(app.inTime, { name, time: "\u0000" }).split("\u0000");
    setText(el.nextLabel, before);
    setText(el.countdown, duration(next.ms) + after);
  }
}

// One timer aligned to the second boundary (the old app ran four overlapping setIntervals).
let timer: ReturnType<typeof setTimeout> | undefined;
function loop() {
  render();
  timer = setTimeout(loop, 1000 - (Date.now() % 1000) + 10);
}
// Timers are throttled in background tabs and frozen while a phone sleeps: resync as soon as the page is visible.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  clearTimeout(timer);
  render();
  loop();
});
applyLang(lang, false);
loop();

// ---- install (Android/desktop Chrome) and the iOS hint -----------------------------------------------------

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
const standalone =
  matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
let deferredPrompt: BeforeInstallPromptEvent | null = null;

addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e as BeforeInstallPromptEvent;
  el.install.hidden = false;
});
el.install.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  await deferredPrompt.prompt();
  await deferredPrompt.userChoice.catch(() => undefined);
  deferredPrompt = null;
  el.install.hidden = true;
});
addEventListener("appinstalled", () => {
  deferredPrompt = null;
  el.install.hidden = true;
});
const iOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
el.iosHint.hidden = !(iOS && !standalone);

// ---- service worker (production builds only: dist/sholat/sw.js is written by integrations/sholat-sw.mjs) -------

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  let userAskedReload = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // Only after "Reload" was pressed: the very first install also fires controllerchange (clients.claim()).
    if (userAskedReload) location.reload();
  });
  navigator.serviceWorker
    .register("./sw.js", { scope: "./" })
    .then((reg) => {
      const offerUpdate = () => {
        if (reg.waiting && navigator.serviceWorker.controller) el.update.hidden = false;
      };
      offerUpdate();
      reg.addEventListener("updatefound", () => {
        const worker = reg.installing;
        worker?.addEventListener("statechange", () => worker.state === "installed" && offerUpdate());
      });
      el.reload.addEventListener("click", () => {
        userAskedReload = true;
        if (reg.waiting) reg.waiting.postMessage("skipWaiting");
        else location.reload();
      });
      // A wall display may stay open for weeks: look for a new version every hour and when the page comes back.
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") reg.update().catch(() => {});
      });
    })
    .catch(() => {
      /* no SW (e.g. private mode): the app still works online */
    });
}
