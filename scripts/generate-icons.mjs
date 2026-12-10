// Regenerates app icons + splash art from the brand mark.
// Usage: npm i --no-save sharp && node scripts/generate-icons.mjs assets/brand-out
// (then copy the PNGs into assets/images). Sizes follow Apple (1024 opaque master,
// light/dark/tinted) and Android adaptive icon (108dp canvas, 66dp safe zone) specs.
// eslint-disable-next-line import/no-unresolved -- sharp is installed on demand (see usage)
import sharp from "sharp";
import fs from "node:fs";
import { Buffer } from "node:buffer";
const OUT = process.argv[2] || "out";
fs.mkdirSync(OUT, { recursive: true });

const C = { brand: "#16A34A", deep: "#0B6B30", deeper: "#07461F", lime: "#C8F169", ink: "#0B1210", white: "#FFFFFF" };

// The mark: a road-like "A" (two converging lanes) with a lime pickup dot as the crossbar.
// Drawn on a 1024 grid, bbox centre ≈ (512, 510).
const glyph = ({ stroke = C.white, dot = C.lime, scale = 1, cx = 512, cy = 512, hole = null } = {}) => `
  <g transform="translate(${cx} ${cy}) scale(${scale}) translate(-512 -522)">
    <path d="M296 790 L512 254 L728 790" fill="none" stroke="${stroke}" stroke-width="150"
          stroke-linecap="round" stroke-linejoin="round"/>
    <!-- map pin as the crossbar: circle head + point, with a cut-out ring -->
    <g transform="translate(0 -34) translate(512 640) scale(1.08) translate(-512 -640)">
    ${hole ? `<path d="M512 760 C470 700 432 668 432 612 A80 80 0 1 1 592 612 C592 668 554 700 512 760 Z" fill="${hole}" transform="translate(512 640) scale(1.25) translate(-512 -640)"/>` : ""}
    <path d="M512 760 C470 700 432 668 432 612 A80 80 0 1 1 592 612 C592 668 554 700 512 760 Z" fill="${dot}"/>
    <circle cx="512" cy="610" r="30" fill="${hole ?? "none"}"/>
    </g>
  </g>`;

const bgGradient = `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.brand}"/>
      <stop offset="0.6" stop-color="${C.deep}"/>
      <stop offset="1" stop-color="${C.deeper}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.3" cy="0.2" r="0.8">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect width="1024" height="1024" fill="url(#glow)"/>`;

const svg = (body, size = 1024) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">${body}</svg>`;

const files = {
  // iOS: full-bleed, opaque, no rounded corners (the OS applies the mask).
  "icon.svg": svg(bgGradient + glyph({ scale: 0.84, hole: C.deep })),
  // iOS 18 dark appearance: transparent background, the system draws dark.
  "icon-dark.svg": svg(glyph({ scale: 0.84, stroke: "#4ADE80", dot: C.lime, hole: "#000000" })),
  // iOS 18 tinted: grayscale, system applies the tint.
  "icon-tinted.svg": svg(`<rect width="1024" height="1024" fill="#000"/>` + glyph({ scale: 0.84, stroke: "#FFFFFF", dot: "#9A9A9A", hole: "#000000" })),
  // Android adaptive foreground: glyph inside the 66/108 safe zone (≈ 61% circle).
  "android-icon-foreground.svg": svg(glyph({ scale: 0.64, hole: C.deep })),
  "android-icon-background.svg": svg(bgGradient),
  "android-icon-monochrome.svg": svg(glyph({ scale: 0.64, stroke: "#FFFFFF", dot: "#FFFFFF", hole: "rgba(0,0,0,0)" })),
  // Splash: mark only (Android 12+ shows icon-only splashes), transparent.
  "splash-icon.svg": svg(glyph({ scale: 0.92, hole: C.deep })),
  "favicon.svg": svg(`<rect width="1024" height="1024" rx="230" fill="${C.deep}"/>` + glyph({ scale: 0.8, hole: C.deep })),
};

const opaque = new Set(["icon.svg", "android-icon-background.svg"]);
for (const [name, content] of Object.entries(files)) {
  fs.writeFileSync(`${OUT}/${name}`, content);
  const size = name === "favicon.svg" ? 48 : 1024;
  let img = sharp(Buffer.from(content), { density: 72 * (size / 1024) * 4 }).resize(size, size);
  if (opaque.has(name)) img = img.flatten({ background: C.brand }).removeAlpha();
  await img.png({ compressionLevel: 9 }).toFile(`${OUT}/${name.replace(".svg", ".png")}`);
}

// Preview sheet: iOS mask, Android circle/squircle masks, small sizes, splash.
const prev = async () => {
  const icon = fs.readFileSync(`${OUT}/icon.png`);
  const fg = fs.readFileSync(`${OUT}/android-icon-foreground.png`);
  const bg = fs.readFileSync(`${OUT}/android-icon-background.png`);
  const mask = (shape) => Buffer.from(svg(shape));
  const ios = await sharp(icon).composite([{ input: mask(`<rect width="1024" height="1024" rx="230" fill="#fff"/>`), blend: "dest-in" }]).png().toBuffer();
  const adaptive = await sharp(bg).composite([{ input: fg }]).png().toBuffer();
  const circle = await sharp(adaptive).composite([{ input: mask(`<circle cx="512" cy="512" r="512" fill="#fff"/>`), blend: "dest-in" }]).png().toBuffer();
  const splash = await sharp({ create: { width: 1024, height: 1024, channels: 4, background: C.deep } })
    .composite([{ input: await sharp(fs.readFileSync(`${OUT}/splash-icon.png`)).resize(400, 400).toBuffer(), gravity: "center" }]).png().toBuffer();
  const tile = (b, s) => sharp(b).resize(s, s).toBuffer();
  await sharp({ create: { width: 1400, height: 520, channels: 4, background: "#EEF1EF" } })
    .composite([
      { input: await tile(ios, 300), left: 20, top: 20 },
      { input: await tile(circle, 300), left: 340, top: 20 },
      { input: await tile(splash, 300), left: 660, top: 20 },
      { input: await tile(await sharp(fs.readFileSync(`${OUT}/icon-dark.png`)).flatten({background:"#111"}).toBuffer(), 300), left: 980, top: 20 },
      { input: await tile(ios, 120), left: 20, top: 360 },
      { input: await tile(ios, 60), left: 160, top: 390 },
      { input: await tile(ios, 29), left: 240, top: 405 },
      { input: await tile(circle, 96), left: 340, top: 370 },
      { input: await tile(circle, 48), left: 460, top: 395 },
    ]).png().toFile(`${OUT}/preview.png`);
};
await prev();
console.log("done");
