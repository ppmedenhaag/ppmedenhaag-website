# sholat.ppmedenhaag.nl v2: the prayer-times PWA

Replaces the Remix/Netlify app (`C:\Users\rosti\remix\sholat.ppmedenhaag.nl`, repo `r0stiars0/sholat.ppmedenhaag.nl`)
with an installable, offline PWA that lives **as one route of this repo** (`/sholat/`). The Worker serves that route at
the root of `sholat.ppmedenhaag.nl`. Status: **built 2026-12-27, not cut over yet** (see section 7).

## 1. Scope

**In:** today's six times for Den Haag (Shoroeq shown muted: sunrise, not a prayer); a live Europe/Amsterdam clock
with seconds; the current prayer highlighted and "next + countdown" (`h:mm:ss`, at all times); rolls over at
Amsterdam midnight by itself; id / nl / en switch (remembered on the device); a link to the website's full-year
schedule; installable on Android and fully offline; 360 px phone up to a TV in the masjid.

**Out (possible later additions, section 9):** year tables (the website has them), Hijri dates, adhan notifications,
Play Store packaging, a backend.

## 2. Old app and what changes

| Old (Remix 1.16 on Netlify Functions) | New |
|---|---|
| `/`: today, Indonesian only, SSR per hit | `/`: today, id/nl/en, static and offline |
| `/nl` `/id` `/en`: compact iframe widget (embedded by the Hugo homepage) | 301 to `/?lang=nl` etc.: the app with that language preset |
| `/full`: bilingual year table (Indonesian first), **~124 Google clicks / 3 months** | 301 to `https://www.ppmedenhaag.nl/id/ibadah/gebedstijden/` |
| `/d/:date`: JSON loader | 404 |
| One hand-edited TSX file per year | `src/data/prayer.ts`, imported directly |

Old bugs fixed by design: times built in the visitor's time zone; the `/` loader's month-key mismatch ("not found" on
first render); four overlapping `setInterval`s; nothing highlighted between 00:00 and Fadjr; a code edit per year.

## 3. How it fits into this repo

- **Client:** one vanilla TS module (`src/scripts/sholat/app.ts`), no React island. It imports `amsterdamNow`,
  `timesFor`, `prayerState`, `nextPrayer`, `PRAYER_NAMES(_AR)`, `INTL_TAG`, `prayerStrings` from `src/data/prayer.ts`:
  generated years, printed years (2027) and every later year work with no copy.
- **`nextPrayer(now)`** (new in `prayer.ts`, next to `prayerState`): the next time and the milliseconds until it, at any
  moment; after Isha it is tomorrow's Fadjr (also 31 Dec → 1 Jan). It converts Amsterdam wall time to an instant
  (`amsterdamInstant`), never minutes arithmetic, so the night before a DST change counts 1 h less/more correctly.
  `amsterdamNow()` now also returns `seconds`. The homepage widget is unchanged (`minutesLeft`, under an hour only).
  Tests: `tests/prayer.test.ts` (`npm test`, vitest): boundaries, 00:00-Fadjr, after Isha, New Year, the DST Sundays
  of 2026/2027, 29 Feb 2028, each in Europe/Amsterdam, Asia/Jakarta and America/New_York.
- **Own minimal layout** `src/layouts/AppLayout.astro`: no navbar, footer, search or `<Seo>` block. Reuses `global.css`
  (tokens, `.btn*`, `.eyebrow`, `.arabic`, `.app-backdrop`) and `PageBackground` (map; the "Den Haag" text label is
  hidden in the app, the pulsing dot stays).
- **Languages without a flash:** all three languages are in the HTML (`components/sholat/T.astro` → `<span data-l>`),
  CSS shows the one in `<html lang>`, and an inline `<head>` script sets it before first paint: `?lang=` (saved) >
  `localStorage` > browser language (`nl*` → nl, `en*` → en) > **id**. The script only fills the live parts.
- **SEO (differs from the first plan, which used `unlisted-pages.json`):** unlisted pages must be noindex, but the
  sholat host should stay in Google (it ranks for "jadwal sholat den haag"). So:
  - `/sholat/` is filtered out of the website sitemap (`astro.config.mjs`), has no `data-pagefind-body`, and
    `scripts/seo-audit.mjs` checks it with its own rules (`checkSholatApp`: title, description, canonical
    `https://sholat.ppmedenhaag.nl/`, indexable, manifest + icons, `sw.js` generated, not searchable) instead of the
    website rules (registry, hreflang, JSON-LD).
  - The Worker does **not** add `X-Robots-Tag: noindex` on the sholat host (it still does on website-v2/workers.dev).
  - og:image = the share card of `/id/ibadah/gebedstijden/` (website origin).
- **`/full` is protected by the build:** the old-URL map lives in `worker/sholat-legacy.js`; `seo-audit` imports it and
  fails when a target is not an indexable page in the sitemap. Change the target there, never only in the Worker.

### Files

```
src/pages/sholat/index.astro        the page (markup + scoped layout CSS: rows on phones, 6 tiles from 640 px/landscape)
src/layouts/AppLayout.astro         minimal <head>: manifest, theme-color, icons, viewport-fit=cover, language script
src/components/sholat/T.astro       static copy in id/nl/en
src/scripts/sholat/app.ts           clock loop, render, language switch, install prompt, SW registration + update bar
src/scripts/sholat/i18n.ts          app-only strings; prayer wording reuses prayerStrings
public/sholat/                      manifest.webmanifest, icon-192/512, icon-maskable-512, icon-mono-512, icon-apple-180
scripts/make-sholat-icons.mjs       one-off: icons from public/favicon.svg (white logo on brand blue)
integrations/sholat-sw.mjs          astro:build:done → dist/sholat/sw.js (precache list + content hash)
worker/index.js, worker/sholat-legacy.js, worker/test.mjs   sholat host rules + tests
public/_headers                     /sholat/sw.js and manifest: no-cache; icons a day
tests/prayer.test.ts                countdown helpers (vitest)
```

The app's files sit flat in `public/sholat/`, **not** in `/icons/`: `/icons/*`, `/images/*` etc. skip the Worker
(`run_worker_first`), so on the sholat host those paths would serve the website's files instead of being remapped.

## 4. Serving it on sholat.ppmedenhaag.nl (Worker, `sholat()` in `worker/index.js`)

The page is built once at `dist/sholat/`. All its own URLs are relative (`./manifest.webmanifest`, `./sw.js`,
`./icon-192.png`; precache entries are relative to `sw.js`), so the same files work at `/` on the sholat host and at
`/sholat/` on workers.dev, website-v2 and `astro dev`/`preview`.

| Request on sholat host | Result |
|---|---|
| `/full`, `/full/`, `/FULL`, with a query, also via `http://` | ONE 301 to `https://www.ppmedenhaag.nl/id/ibadah/gebedstijden/` |
| `/nl`, `/id`, `/en` (± slash, also via `http://`) | 301 to `/?lang=<xx>` |
| `http://…` (anything else) | 301 to `https://` |
| `/` (any query) | the assets' `/sholat/` page (internal rewrite, URL stays `/`) |
| `/sw.js`, `/manifest.webmanifest`, `/icon-*.png`, `/screenshot-*.png` | the assets' `/sholat/<file>` |
| `/ppme-logo.svg`, favicons | the website's root files |
| `/robots.txt` | `Allow: /`, no sitemap line |
| `/d/…` | 404 |
| anything else (`/index.html`, `/sholat/`, typos) | 301 to `/` |
| `/_astro/*` and other static folders | straight from assets (skip the Worker), shared with the website |

On `www`/apex, `/sholat/…` 301s to the sholat host (one hop). On non-production hosts `/sholat/` stays reachable,
noindexed. `npm run test:worker` covers every row.

## 5. UI

Website visual language (`.claude/skills/ppme-visual-design`): flat, thin slate-200 borders, brand `#034EA2`, map
backdrop, eyebrow date, no shadows/indigo/emoji, light only. Sticky glass header (logo, title, ID|NL|EN segmented
switch); eyebrow date; clock `clamp(3rem, min(18vw, 22vh), 14rem)`; "current · time" and "next in h:mm:ss"
(while Fadjr is current: "Fadjr ends at sunrise (Shoroeq): 08:45 · countdown"; before Fadjr the current one is last
night's Isha without a time); six rows on phones (Arabic + Latin name, time), six tiles from 640 px and in landscape
(vw/vh-scaled for a wall TV; Shoroeq's "sunrise" note sits under its time so all times line up); active = brand
background, next = brand edge; website link + "Install app" (in December also a bold link to next year's page
`/ibadah/gebedstijden/<year+1>/` if the build has it, as on the homepage widget: "Jadwal 2026 → · **Jadwal lengkap 2027 →**";
the year labels follow the browser date, so it appears on 1 December and rolls over on 1 January without a rebuild); the An-Nisa 4:103 verse; dark footer with address and IBAN.
Clock loop: one `setTimeout` aligned to the second, DOM written only on change, resync on `visibilitychange`.
`aria-current="time"` on the active prayer, `aria-live` on the next-prayer label only (not the seconds).

## 6. PWA

- `manifest.webmanifest`: `id "/"`, `start_url "./?source=pwa"`, `scope "./"`, `standalone`, `orientation any`,
  `theme_color #034ea2`, icons 192/512 `any`, 512 `maskable`, 512 `monochrome`. No screenshots yet (optional: they
  only enable Chrome's richer install sheet; add `screenshot-narrow.png`/`screenshot-wide.png` to `public/sholat/` and
  the manifest, the Worker already maps `/screenshot-*.png`).
- `sw.js` (generated): precache = page, own files, `/ppme-logo.svg`, and every `/_astro/` file reachable from the HTML
  through CSS/JS (Inter latin + latin-ext only; other subsets are cached at runtime). Cache `sholat-<hash of all of it>`.
  Navigations to the app page: network first, precached page after 3 s/offline (the network copy is not stored, so
  page and assets stay one version). Other navigations (`/full`, `/nl` …) are **not intercepted**: they always reach
  the Worker's 301. Everything else: cache first. A new version waits; the page shows a "new version" bar with a
  Reload button (and checks hourly, for wall displays). Registered in production builds only.
- Install button from `beforeinstallprompt`, hidden once installed; a one-line hint on iOS Safari.
- Any deploy that changes shared CSS/JS yields a new SW hash, so the app updates a bit more often than needed. Harmless.
- Lighthouse 12 removed the PWA category: check installability in DevTools → Application → Manifest instead.

Verified locally 2026-12-27 (`astro preview`, headless Chrome): SW active with scope `/sholat/`, 14 files cached;
offline reload renders the clock, countdown, fonts and styles; install prompt offered; no horizontal scroll at 360 px.

## 7. Deployment and cutover

Nothing new to set up: `deploy.yml` (now also runs `npm test` and `npm run test:worker`), the existing Cloudflare
secrets, local wrangler login. Today `sholat.ppmedenhaag.nl` is a CNAME to `sholat-ppmedenhaag.netlify.app`.

1. Merge without the new `routes` entry. Test at `https://ppme-website.ppme-registration.workers.dev/sholat/`, incl.
   an install on a real Android phone (scope `/sholat/` on workers.dev; uninstall after testing). Owner review.
2. Pick a quiet moment (not near a prayer time). In Cloudflare DNS, **delete the `sholat` CNAME**.
3. Add `{ "pattern": "sholat.ppmedenhaag.nl", "custom_domain": true }` to `wrangler.jsonc` `routes` and push (or run
   the deploy workflow). Cloudflare creates the record and certificate. Expect a few minutes of downtime (CI build).
4. Verify:
   - `curl -sI https://sholat.ppmedenhaag.nl/` → 200, no `x-robots-tag`.
   - `curl -sI https://sholat.ppmedenhaag.nl/full` and `http://sholat.ppmedenhaag.nl/full` → one 301 to
     `https://www.ppmedenhaag.nl/id/ibadah/gebedstijden/`, which returns 200 with its own canonical.
   - `/nl` → 301 to `/?lang=nl`; `www.ppmedenhaag.nl/sholat/` → 301 to the sholat host.
   - DevTools → Application: manifest without errors, SW active with scope `https://sholat.ppmedenhaag.nl/`.
   - Install on Android, airplane-mode test. Main site unchanged: `npm run seo:diff` → 0 missing.
5. **Search Console (keeps the `/full` traffic):**
   - Make sure the sholat host is covered by a property (a Domain property `ppmedenhaag.nl` covers it; otherwise add
     the URL-prefix property `https://sholat.ppmedenhaag.nl/`).
   - URL Inspection → `https://sholat.ppmedenhaag.nl/full` → "Test live URL": it should report the redirect. Also
     inspect `https://sholat.ppmedenhaag.nl/` and request indexing (new title "Jadwal Sholat Den Haag").
   - Do **not** use the Change of Address tool: the host itself stays, only one URL moved.
   - Over the following weeks, watch `/id/ibadah/gebedstijden/` pick up the "jadwal sholat den haag" queries
     (Performance → Pages) while `/full` fades out.
6. Keep the Netlify site and the old repo for at least 2 weeks as rollback (recreate the CNAME, remove the route).
   Then remove the domain from Netlify and archive the repo.

## 8. Decisions taken (confirm with the owner)

1. Default language: browser language (nl → nl, en → en), else **id**. (The first plan sent English browsers to id.)
2. Old `/nl` `/id` `/en` iframe embeds: no compact embed mode. Only the Hugo homepage embedded them, and it is retired;
   `X-Frame-Options: DENY` applies to the sholat host too.
3. Countdown shown at all times.
4. `/full` goes to the **Indonesian** yearly page (the first plan said the Dutch one): the old page was Indonesian
   first and its search queries are Indonesian.
5. App icon: the PPME logo in white on brand blue (the website's icon inverted), so the two differ on a home screen.

## 9. Possible later additions

Hijri date under the date (`src/data/hijri.ts`); Screen Wake Lock toggle for a wall display; adhan reminders via Web
Push (needs a Worker cron + KV, the only feature that needs a backend); Play Store listing via a Trusted Web Activity.
