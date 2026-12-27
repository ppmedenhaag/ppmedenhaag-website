import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, resolve } from "node:path";
import mdx from "@astrojs/mdx";
import icon from "astro-icon";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

import { defineConfig, envField } from "astro/config";
import { defaultLocale } from "./src/data/i18n";
import { DEFAULT_SITE_URL, SHOLAT_PATH } from "./src/data/seo";
import sholatSw from "./integrations/sholat-sw.mjs";
import sitemapSplit from "./scripts/sitemap-split.mjs";
import unlistedPages from "./src/data/unlisted-pages.json";
import { satteri } from "@astrojs/markdown-satteri";
import { headingLevels } from "./src/plugins/heading-levels.mjs";

// Dev only: serve the Pagefind index that `npm run build` wrote to dist/pagefind, so the search box
// works under `npm run dev` too. The index is a snapshot of the last build (rebuild to refresh it).
const PAGEFIND_DIR = resolve("dist/pagefind");
const PAGEFIND_MIME = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".wasm": "application/wasm",
};
function pagefindDev() {
  return {
    name: "pagefind-dev",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/pagefind", (req, res, next) => {
        const rel = decodeURIComponent((req.url ?? "").split("?")[0]);
        const file = resolve(PAGEFIND_DIR, "." + rel);
        if (!file.startsWith(PAGEFIND_DIR) || !existsSync(file) || !statSync(file).isFile()) {
          return next();
        }
        res.setHeader("Content-Type", PAGEFIND_MIME[extname(file)] ?? "application/octet-stream");
        createReadStream(file).pipe(res);
      });
    },
  };
}

// https://astro.build/config
export default defineConfig({
  // Origin of every absolute URL (canonical, og:*, hreflang, JSON-LD, sitemap, RSS).
  // Until the cutover this is the staging host; the cutover sets PUBLIC_SITE_URL=https://www.ppmedenhaag.nl
  // (GitHub repo variable `PUBLIC_SITE_URL`). See docs/seo/PROGRESS.md.
  site: (process.env.PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, ""),
  // Markdown content: sequential heading levels (h2, h3 ... without gaps) for screen readers and SEO; each renumbered
  // heading keeps its authored look through a .md-hN class (src/plugins/heading-levels.mjs, global.css).
  markdown: {
    processor: satteri({ hastPlugins: [headingLevels()] }),
  },
  i18n: {
    defaultLocale: "nl",
    locales: ["nl", "id", "en"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    mdx(),
    sitemap({
      // hreflang values must match the <head> alternates (plain language codes; `locales` maps nl-NL/id-ID/en-UK for Intl).
      i18n: {
        locales: { nl: "nl", id: "id", en: "en" },
        defaultLocale,
      },
      // The 404 page and unlisted (link-only, noindex) pages are not indexable URLs. The sholat app is indexed on its own
      // host (sholat.ppmedenhaag.nl), never as www.../sholat/ (docs/sholat-app.md).
      filter: (page) =>
        !/\/404\/?$/.test(page) && !unlistedPages.includes(new URL(page).pathname) && new URL(page).pathname !== SHOLAT_PATH,
    }),
    // After the sitemap integration: lastmod + Hugo-identical /sitemap.xml and /nl|id|en/sitemap.xml.
    sitemapSplit(),
    react(),
    // Writes dist/sholat/sw.js (service worker of the prayer-times PWA) once the pages are built.
    sholatSw(),
    // Build-time inline SVG icons (no client JS). Heroicons outline = same set as the registration app; Tabler only for gaps.
    icon({
      include: {
        heroicons: ["*"],
        // Gap-fillers Heroicons lacks (see .claude/skills/ppme-visual-design: Icons).
        tabler: ["hourglass", "building-mosque", "moon-stars", "pray", "brand-whatsapp", "qrcode"],
      },
    }),
  ],
  // Cloudflare Pages serves the static `dist/` output directly — no adapter needed.
  // See .migration/07-deploy-hosting.md in ppmedenhaag-website for why Pages over Workers/Vercel.
  output: "static",
  // Build-time page background: PUBLIC_BACKGROUND=none | pattern | night | leaves | map (default).
  // e.g. PowerShell: $env:PUBLIC_BACKGROUND="night"; npm run build   (bash: PUBLIC_BACKGROUND=night npm run build)
  env: {
    schema: {
      PUBLIC_BACKGROUND: envField.enum({
        context: "client",
        access: "public",
        values: ["none", "pattern", "night", "leaves", "map"],
        default: "map",
      }),
    },
  },
  trailingSlash: "always",
  // Inline component CSS into each page: with the separate Layout.*.css chunk, Astro did not emit a <link> for it (map/scoped styles missing in production).
  build: { inlineStylesheets: "always" },
  vite: {
    plugins: [tailwindcss(), pagefindDev()],
    // Pre-bundle the navbar's React deps up front. Otherwise Vite discovers them lazily,
    // re-optimizes mid-session, and serves 504 "Outdated Optimize Dep" for the old hashes,
    // which makes the Navbar island fail to hydrate (dead menu).
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react/jsx-dev-runtime",
        "@headlessui/react",
        "@heroicons/react/24/outline",
        "@heroicons/react/20/solid",
      ],
    },
  },
});
