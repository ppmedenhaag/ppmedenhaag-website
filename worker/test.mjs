// Unit test for the edge Worker (no wrangler needed): node worker/test.mjs  (npm run test:worker)
import worker from "./index.js";
const env = { ASSETS: { fetch: async (r) => { const p = new URL(r.url).pathname; return p.startsWith("/__ppme_not_found__") ? new Response("404 page", { status: 404 }) : new Response("ok " + p, { status: 200, headers: { "content-type": "text/html" } }); } } };
const cases = [
  ["http://ppmedenhaag.nl/x/?a=1", 301, "https://www.ppmedenhaag.nl/x/?a=1"],
  ["http://ppmedenhaag.nl/x?a=1", 301, "https://www.ppmedenhaag.nl/x/?a=1"],
  ["https://ppmedenhaag.nl/", 301, "https://www.ppmedenhaag.nl/"],
  ["http://www.ppmedenhaag.nl/event", 301, "https://www.ppmedenhaag.nl/event/"],
  ["http://www.ppmedenhaag.nl/event/", 301, "https://www.ppmedenhaag.nl/event/"],
  ["https://www.ppmedenhaag.nl/event", 301, "https://www.ppmedenhaag.nl/event/"],
  ["https://www.ppmedenhaag.nl/event//", 301, "https://www.ppmedenhaag.nl/event/"],
  ["https://www.ppmedenhaag.nl/event/index.html", 301, "https://www.ppmedenhaag.nl/event/"],
  ["https://www.ppmedenhaag.nl/404/", 404, null],
  ["https://www.ppmedenhaag.nl/404", 404, null],
  ["https://www.ppmedenhaag.nl/404.html", 404, null],
  ["https://www.ppmedenhaag.nl/sitemap.xml", 200, null],
  ["https://www.ppmedenhaag.nl/event/", 200, null],
  ["https://www.ppmedenhaag.nl/nl/sitemap.xml", 200, null],
  ["https://www.ppmedenhaag.nl/nl/", 301, "https://www.ppmedenhaag.nl/"],
  ["https://www.ppmedenhaag.nl/nl", 301, "https://www.ppmedenhaag.nl/"],
  ["http://ppmedenhaag.nl/nl/event?a=1", 301, "https://www.ppmedenhaag.nl/event/?a=1"],
  ["https://website-v2.ppmedenhaag.nl/event/", 200, null],
  ["https://website-v2.ppmedenhaag.nl/robots.txt", 200, null],
  ["https://website-v2.ppmedenhaag.nl/404/", 404, null],
  // sholat.ppmedenhaag.nl (prayer-times PWA, docs/sholat-app.md): 4th column = asset path served (mock body "ok <path>")
  ["http://sholat.ppmedenhaag.nl/", 301, "https://sholat.ppmedenhaag.nl/"],
  ["https://sholat.ppmedenhaag.nl/", 200, null, "/sholat/"],
  ["https://sholat.ppmedenhaag.nl/?lang=nl", 200, null, "/sholat/"],
  ["https://sholat.ppmedenhaag.nl/sw.js", 200, null, "/sholat/sw.js"],
  ["https://sholat.ppmedenhaag.nl/manifest.webmanifest", 200, null, "/sholat/manifest.webmanifest"],
  ["https://sholat.ppmedenhaag.nl/icon-192.png", 200, null, "/sholat/icon-192.png"],
  ["https://sholat.ppmedenhaag.nl/icon-maskable-512.png", 200, null, "/sholat/icon-maskable-512.png"],
  ["https://sholat.ppmedenhaag.nl/screenshot-wide.png", 200, null, "/sholat/screenshot-wide.png"],
  ["https://sholat.ppmedenhaag.nl/favicon.svg", 200, null, "/favicon.svg"],
  ["https://sholat.ppmedenhaag.nl/ppme-logo.svg", 200, null, "/ppme-logo.svg"],
  ["https://sholat.ppmedenhaag.nl/robots.txt", 200, null],
  ["https://sholat.ppmedenhaag.nl/full", 301, "https://www.ppmedenhaag.nl/id/ibadah/gebedstijden/"],
  ["https://sholat.ppmedenhaag.nl/full/", 301, "https://www.ppmedenhaag.nl/id/ibadah/gebedstijden/"],
  ["http://sholat.ppmedenhaag.nl/full", 301, "https://www.ppmedenhaag.nl/id/ibadah/gebedstijden/"],
  ["https://sholat.ppmedenhaag.nl/full?utm_source=x", 301, "https://www.ppmedenhaag.nl/id/ibadah/gebedstijden/"],
  ["https://sholat.ppmedenhaag.nl/Full", 301, "https://www.ppmedenhaag.nl/id/ibadah/gebedstijden/"],
  ["http://sholat.ppmedenhaag.nl/nl/", 301, "https://sholat.ppmedenhaag.nl/?lang=nl"],
  ["https://sholat.ppmedenhaag.nl/nl", 301, "https://sholat.ppmedenhaag.nl/?lang=nl"],
  ["https://sholat.ppmedenhaag.nl/id/", 301, "https://sholat.ppmedenhaag.nl/?lang=id"],
  ["https://sholat.ppmedenhaag.nl/en", 301, "https://sholat.ppmedenhaag.nl/?lang=en"],
  ["https://sholat.ppmedenhaag.nl/d/2026-01-01", 404, null],
  ["https://sholat.ppmedenhaag.nl/index.html", 301, "https://sholat.ppmedenhaag.nl/"],
  ["https://sholat.ppmedenhaag.nl/sholat/", 301, "https://sholat.ppmedenhaag.nl/"],
  ["https://sholat.ppmedenhaag.nl/event/", 301, "https://sholat.ppmedenhaag.nl/"],
  ["https://www.ppmedenhaag.nl/sholat/", 301, "https://sholat.ppmedenhaag.nl/"],
  ["https://www.ppmedenhaag.nl/sholat", 301, "https://sholat.ppmedenhaag.nl/"],
  ["https://www.ppmedenhaag.nl/sholat/sw.js", 301, "https://sholat.ppmedenhaag.nl/sw.js"],
  ["http://ppmedenhaag.nl/sholat/?lang=en", 301, "https://sholat.ppmedenhaag.nl/?lang=en"],
  ["https://website-v2.ppmedenhaag.nl/sholat/", 200, null, "/sholat/"],
  ["https://ppme-website.ppme-registration.workers.dev/sholat/sw.js", 200, null, "/sholat/sw.js"],
];
// Indexable hosts: www and the sholat app. Everything else must carry X-Robots-Tag: noindex.
const INDEXABLE = new Set(["www.ppmedenhaag.nl", "sholat.ppmedenhaag.nl"]);
let fail = 0;
for (const [u, st, loc, assetPath] of cases) {
  const r = await worker.fetch(new Request(u), env);
  const got = r.headers.get("location");
  const xr = r.headers.get("x-robots-tag");
  const body = assetPath ? await r.text() : "";
  const robotsOk = r.status === 301 || !xr === INDEXABLE.has(new URL(u).hostname);
  const ok = r.status === st && (loc === null || got === loc) && (!assetPath || body === "ok " + assetPath) && robotsOk;
  if (!ok) fail++;
  console.log(ok ? "PASS" : "FAIL", r.status, u, got ?? "", xr ? "[noindex]" : "");
}
process.exit(fail ? 1 : 0);
