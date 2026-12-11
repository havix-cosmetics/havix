// Regenerates the static product pages (p/N.html), sitemap.xml and robots.txt sitemap line
// from products.json. Usage: node scripts/gen-pages.mjs <site-root>
// <site-root> is the folder that holds products.json, index.html and p/ (the deployed files).
// Pages point at the bundle named in <site-root>/index.html, so run it after every build and
// after every admin save. Safe to run repeatedly.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || ".");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const data = JSON.parse(read("products.json"));
const index = read("index.html");

// Public origin used in canonical / og / sitemap. Set in site.json so it is one decision, one place.
let origin = "https://havixcosmetics.pages.dev";
try { origin = JSON.parse(read("site.json")).origin.replace(/\/$/, ""); } catch {}
const wa = String(data.whatsapp || "201555036015");

const js = (index.match(/src="\.\/(assets\/index-[^"]+\.js)"/) || [])[1];
const css = (index.match(/href="\.\/(assets\/index-[^"]+\.css)"/) || [])[1];
if (!js || !css) throw new Error("index.html has no bundle reference; build first");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const arDigits = (s) => String(s);
const money = (n) => arDigits(n.toLocaleString("en-US"));
const hasOffer = (p) => typeof p.price === "number" && typeof p.offer === "number" && p.offer > 0 && p.offer < p.price;
const effective = (p) => (hasOffer(p) ? p.offer : p.price);

function page(p) {
  const size = p.size ? ` ${p.size}` : "";
  const sizeComma = p.size ? `، ${p.size}` : "";
  const price = effective(p);
  const priceText = price != null ? ` السعر ${money(price)} جنيه.` : "";
  const desc = `HAVIX — ${p.name}${sizeComma}. ${p.cat}.${priceText} توصيل لكل محافظات مصر والطلب على واتساب.`;
  const title = `${p.name}${size} | HAVIX`;
  const url = `${origin}/p/${p.id}`;
  const img = `${origin}/${p.img}`;
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: `${p.name}${size}`, category: p.cat,
    brand: { "@type": "Brand", name: "HAVIX" }, image: [img], description: desc,
    ...(price != null ? { offers: { "@type": "Offer", price, priceCurrency: "EGP", availability: p.stock === "خلص" ? "https://schema.org/OutOfStock" : p.stock === "آخر قطعة" ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock", url } } : {}),
  };
  const waText = encodeURIComponent(`أهلاً HAVIX، عايز أطلب ${p.name}${p.size ? ` — ${p.size}` : ""}${hasOffer(p) ? ` — السعر ${money(p.offer)} ج.م بدل ${money(p.price)} ج.م` : ""}`);
  const priceHtml = price != null
    ? `<p class="hv-pdp-price">${money(price)} ج.م${p.size ? `<i> · ${esc(p.size)}</i>` : ""}${hasOffer(p) ? `<s>${money(p.price)} ج.م</s>` : ""}</p>`
    : `<p class="hv-pdp-price">السعر على واتساب</p>`;
  return `<!doctype html>
<html lang="ar" dir="rtl">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <title>${esc(title)}</title>
        <meta name="description" content="${esc(desc)}" />
        <meta name="theme-color" content="#0a0909" />
        <meta name="robots" content="index,follow" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="HAVIX" />
        <meta property="og:locale" content="ar_EG" />
        <meta property="og:title" content="${esc(title)}" />
        <meta property="og:description" content="${esc(desc)}" />
        <meta property="og:image" content="${esc(img)}" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta property="og:url" content="${url}" />
    <link rel="canonical" href="${url}" />
      <script>window.__HV_PRODUCT__=${p.id};</script>
        <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
        <script type="module" crossorigin src="../${js}"></script>
      <link rel="stylesheet" crossorigin href="../${css}">
    </head>
    <body>
        <div id="root">
            <!-- First paint, before the bundle runs: a skeleton in the real card geometry so
                 the shop looks like it is loading, not missing. React replaces it on mount. -->
            <div class="hv"><section class="hv-section hv-route"><div class="hv-pdp"><div class="hv-pdp-grid"><div class="hv-pdp-media"><img src="../${esc(p.img)}" alt="عبوة ${esc(p.name)}${esc(sizeComma)}" width="680" height="900" /></div><div class="hv-pdp-info"><p class="hv-eyebrow">${esc(p.cat)}</p><h1 class="hv-pdp-title">${esc(p.name)}</h1>${priceHtml}<p class="hv-pdp-lede">${esc(p.cat)} من كتالوج HAVIX. التوصيل لكل محافظات مصر، والطلب على واتساب.</p><p style="margin:22px 0 0"><a class="hv-btn hv-btn-solid" href="https://wa.me/${wa}?text=${waText}">اطلب على واتساب</a></p><p style="margin:14px 0 0"><a class="hv-pdp-wa" href="../">كل منتجات HAVIX</a></p></div></div></div></section></div>
        </div>
    </body>
</html>
`;
}

fs.mkdirSync(path.join(root, "p"), { recursive: true });
const wanted = new Set();
let written = 0;
for (const p of data.products) {
  if (typeof p.id !== "number") continue;
  const file = `${p.id}.html`;
  wanted.add(file);
  const out = page(p);
  const target = path.join(root, "p", file);
  if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== out) { fs.writeFileSync(target, out); written++; }
}
let removed = 0;
for (const f of fs.readdirSync(path.join(root, "p"))) {
  if (f.endsWith(".html") && !wanted.has(f)) { fs.unlinkSync(path.join(root, "p", f)); removed++; }
}
const urls = [`<url><loc>${origin}/</loc><priority>1.0</priority></url>`, ...data.products.map((p) => `<url><loc>${origin}/p/${p.id}</loc><priority>0.7</priority></url>`)];
fs.writeFileSync(path.join(root, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(root, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`pages: ${data.products.length}, rewritten: ${written}, removed: ${removed}, origin: ${origin}`);
