// Old sholat.ppmedenhaag.nl URLs (the Remix app) that move to the website, used by worker/index.js. Keys: lower case,
// no trailing slash (the Worker normalises /FULL/ and the like, and redirects http:// in the same single hop).
//
// /full was a bilingual year table with Indonesian first ("Jadwal Sholat Den Haag {year}"), and Search Console's
// queries for it are Indonesian ("jadwal sholat den haag"), so it goes to the Indonesian page; Google shows nl/en
// searchers their own version through that page's hreflang set.
// scripts/seo-audit.mjs imports this and fails the build when a target is not an indexable page in the sitemap.
export const SHOLAT_LEGACY = {
  "/full": "https://www.ppmedenhaag.nl/id/ibadah/gebedstijden/",
};
