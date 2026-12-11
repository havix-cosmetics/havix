// The link preview image for HAVIX.
//
// It is drawn here, at build time, from the shop's own colours and the emblem the site already
// ships, so it can never go stale and can never be a supplier's bottle with their logo on it.
// Output: <outDir>/og/havix-2026.jpg (1200x630). A dated path, so WhatsApp and Facebook stop
// showing a cached picture from the old address.
//
// If the image library is not installed in the build image, the committed
// source/public/og/havix-2026.jpg is copied instead, so a deploy never loses its preview.
import fs from "node:fs";
import path from "node:path";

const outDir = process.argv[2] || "dist";
const here = path.dirname(new URL(import.meta.url).pathname);
const pub = path.join(here, "..", "public");
const fallback = path.join(pub, "og", "havix-2026.jpg");
const target = path.join(outDir, "og", "havix-2026.jpg");

const W = 1200;
const H = 630;

function svg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="glow" cx="50%" cy="34%" r="62%">
      <stop offset="0%" stop-color="#2a1418"/>
      <stop offset="55%" stop-color="#140c0d"/>
      <stop offset="100%" stop-color="#0a0808"/>
    </radialGradient>
    <linearGradient id="rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#e6b6a6" stop-opacity="0"/>
      <stop offset="50%" stop-color="#e6b6a6" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#e6b6a6" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" fill="none" stroke="#3a2a2a" stroke-width="3" rx="28"/>
  <text x="${W / 2}" y="330" text-anchor="middle" font-family="DejaVu Sans, Noto Sans, sans-serif"
        font-size="92" letter-spacing="18" fill="#f3ece7" font-weight="600">HAVIX</text>
  <rect x="${W / 2 - 190}" y="366" width="380" height="2" fill="url(#rule)"/>
  <text x="${W / 2}" y="432" text-anchor="middle" font-family="DejaVu Sans, Noto Sans Arabic, sans-serif"
        font-size="40" fill="#e8c6ba">كتالوج بروتينات وأجهزة ومستلزمات صالونات</text>
  <text x="${W / 2}" y="548" text-anchor="middle" font-family="DejaVu Sans, Noto Sans, sans-serif"
        font-size="28" letter-spacing="1" fill="#8d7c78">havixcosmetics.pages.dev</text>
</svg>`;
}

async function main() {
  fs.mkdirSync(path.join(outDir, "og"), { recursive: true });
  let sharp;
  try {
    sharp = (await import("sharp")).default;
  } catch {
    sharp = null;
  }
  if (!sharp) {
    fs.copyFileSync(fallback, target);
    console.log("[og] sharp not installed: copied the committed og/havix-2026.jpg");
    return;
  }
  const size = 168;
  // the emblem is composited as its own layer: the SVG renderer here does not fetch data URIs
  // the emblem file is a square with a black background: cut it to a circle so the glow shows
  const circle = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`,
  );
  const emblem = await sharp(path.join(pub, "emblem.webp"))
    .resize(size, size, { fit: "cover" })
    .composite([{ input: circle, blend: "dest-in" }])
    .png()
    .toBuffer();
  await sharp(Buffer.from(svg()))
    .composite([{ input: emblem, top: 64, left: Math.round((W - size) / 2) }])
    .jpeg({ quality: 90, chromaSubsampling: "4:4:4" })
    .toFile(target);
  const { width, height } = await sharp(target).metadata();
  console.log(`[og] wrote ${target} (${width}x${height})`);
}

main().catch((error) => {
  console.error("[og] failed: " + error.message);
  try {
    fs.copyFileSync(fallback, target);
    console.log("[og] copied the committed og/havix-2026.jpg instead");
  } catch {
    process.exitCode = 1;
  }
});
