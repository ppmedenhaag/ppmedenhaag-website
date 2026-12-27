// One-off: icons of the sholat PWA (docs/sholat-app.md) from public/favicon.svg (the PPME logo mark).
// The app icon is the logo in white on brand blue: the inverse of the website's icon, so the two are told apart on
// a home screen. Outputs are committed in public/sholat/; rerun only if the logo changes.
//   node scripts/make-sholat-icons.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const SVG = "public/favicon.svg";
const OUT = "public/sholat";
const BRAND = { r: 3, g: 78, b: 162, alpha: 1 };
mkdirSync(OUT, { recursive: true });

/** The logo as a white silhouette, `size` px wide (the mark's alpha channel over white). */
async function whiteLogo(size) {
  const alpha = await sharp(SVG, { density: 600 })
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extractChannel("alpha")
    .toBuffer();
  return sharp({ create: { width: size, height: size, channels: 3, background: "#ffffff" } })
    .joinChannel(alpha)
    .png()
    .toBuffer();
}

/** Logo (scaled to `scale` of the icon) centred on a square background. */
async function icon(size, scale, background) {
  const inner = Math.round(size * scale);
  return sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: await whiteLogo(inner), gravity: "centre" }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

// "any": the favicon artwork already has a margin, so it can fill the square.
writeFileSync(`${OUT}/icon-192.png`, await icon(192, 1, BRAND));
writeFileSync(`${OUT}/icon-512.png`, await icon(512, 1, BRAND));
// "maskable": launchers crop to a circle/squircle; keep the logo inside the 80 % safe zone.
writeFileSync(`${OUT}/icon-maskable-512.png`, await icon(512, 0.82, BRAND));
// "monochrome": only the alpha channel is used (Android themed icons).
writeFileSync(`${OUT}/icon-mono-512.png`, await icon(512, 0.82, { r: 0, g: 0, b: 0, alpha: 0 }));
// iOS home screen (no transparency).
writeFileSync(`${OUT}/icon-apple-180.png`, await icon(180, 1, BRAND));
console.log("sholat icons written to", OUT);
