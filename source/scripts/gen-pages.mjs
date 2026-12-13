// Regenerates every page that is a function of the catalogue: p/<id>.html for each product,
// c/<slug>.html for each category, 404.html, sitemap.xml and robots.txt.
// Usage: node scripts/gen-pages.mjs <site-root>
// <site-root> is the folder that holds products.json, index.html and p/ (the deployed files).
// Pages point at the bundle named in <site-root>/index.html, so run it after every build and
// after every admin save. Safe to run repeatedly, and it is the only thing that writes these
// files: a product added in admin gets its page and its sitemap line, a deleted one loses both.
import fs from "node:fs";
import path from "node:path";
import { categoryPath, categorySlug } from "../src/catalog/slug.js";
import {
  categoryCopy,
  categoryDescription,
  categoryTitle,
  productCountLabel,
} from "../src/catalog/category-copy.js";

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
const money = (n) => String(n).toLocaleString("en-US");
const hasOffer = (p) => typeof p.price === "number" && typeof p.offer === "number" && p.offer > 0 && p.offer < p.price;
const effective = (p) => (hasOffer(p) ? p.offer : p.price);
const ldTag = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

const products = (Array.isArray(data.products) ? data.products : []).filter(
  (p) => p && typeof p.id === "number" && typeof p.name === "string",
);

// The categories that get a page: the ones the shop lists plus any a product names, minus the
// ones with nothing behind them (the same rule the chips use — a page with no product on it is
// a page that leads nowhere). Derived, never typed: a category added in admin shows up here on
// the next build.
const declared = Array.isArray(data.categories) ? data.categories.filter((c) => typeof c === "string" && c.trim()) : [];
const names = [];
for (const c of [...declared, ...products.map((p) => p.cat)]) {
  if (typeof c === "string" && c.trim() && !names.includes(c)) names.push(c);
}
const categories = names.filter((c) => products.some((p) => p.cat === c));

// One address per category. Two names that slug the same would overwrite each other's page, so
// the build fails loudly instead of shipping a page nobody can find.
const bySlug = new Map();
for (const c of categories) {
  const s = categorySlug(c);
  if (!s) throw new Error("category with no usable address: " + c);
  if (bySlug.has(s)) throw new Error(`two categories share the address "${s}": "${bySlug.get(s)}" and "${c}"`);
  bySlug.set(s, c);
}

const head = ({ title, desc, url, img, imgW, imgH, imgAlt, robots, extra = "", bundle = "../" }) => `<!doctype html>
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
        <meta name="robots" content="${robots || "index,follow"}" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="HAVIX" />
        <meta property="og:locale" content="ar_EG" />
        <meta property="og:title" content="${esc(title)}" />
        <meta property="og:description" content="${esc(desc)}" />
        <meta property="og:image" content="${esc(img)}" />${imgW ? `\n        <meta property="og:image:width" content="${imgW}" />\n        <meta property="og:image:height" content="${imgH}" />` : ""}
        <meta property="og:image:alt" content="${esc(imgAlt)}" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="${esc(img)}" />
        <meta name="twitter:image:alt" content="${esc(imgAlt)}" />
        <meta property="og:url" content="${esc(url)}" />
${url ? `    <link rel="canonical" href="${esc(url)}" />\n` : ""}${extra}        <script type="module" crossorigin src="${bundle}${js}"></script>
      <link rel="stylesheet" crossorigin href="${bundle}${css}">
    </head>`;

const crumbs = (parts) =>
  `<nav class="hv-eyebrow hv-crumbs" aria-label="مسار التنقل">${parts
    .map((p) => (p.href ? `<a href="${esc(p.href)}">${esc(p.name)}</a>` : `<span aria-current="page">${esc(p.name)}</span>`))
    .join('<span aria-hidden="true"> / </span>')}</nav>`;

const card = (p, eager) => {
  const price = effective(p);
  return `<article class="hv-card"><a class="hv-card-media" href="/p/${p.id}"><img src="../${esc(p.thumb || p.img)}" alt="عبوة ${esc(p.name)}${p.size ? "، " + esc(p.size) : ""}" width="360" height="480"${eager ? "" : ' loading="lazy"'} decoding="async" /></a><div class="hv-card-body"><h3 class="hv-card-name"><a href="/p/${p.id}">${esc(p.name)}</a></h3><p class="hv-card-cat">${esc(p.cat)}${p.size ? " · " + esc(p.size) : ""}</p><div class="hv-card-foot"><span class="hv-price">${price != null ? money(price) + " <i>ج.م</i>" : "اسأل على السعر"}</span></div></div></article>`;
};

function page(p) {
  const size = p.size ? ` ${p.size}` : "";
  const sizeComma = p.size ? `، ${p.size}` : "";
  const price = effective(p);
  const priceText = price != null ? ` السعر ${money(price)} جنيه.` : "";
  const desc = `HAVIX — ${p.name}${sizeComma}. ${p.cat}.${priceText} توصيل لكل محافظات مصر والطلب على واتساب.`;
  const title = `${p.name}${size} | HAVIX`;
  const url = `${origin}/p/${p.id}`;
  const catUrl = origin + categoryPath(p.cat);
  const img = `${origin}/${p.img}`;
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: `${p.name}${size}`, category: p.cat,
    brand: { "@type": "Brand", name: "HAVIX" }, image: [img], description: desc,
    ...(price != null ? { offers: { "@type": "Offer", price, priceCurrency: "EGP", availability: p.stock === "خلص" ? "https://schema.org/OutOfStock" : p.stock === "آخر قطعة" ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock", url } } : {}),
  };
  const trail = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "HAVIX", item: `${origin}/` },
      { "@type": "ListItem", position: 2, name: p.cat, item: catUrl },
      { "@type": "ListItem", position: 3, name: p.name, item: url },
    ],
  };
  const waText = encodeURIComponent(`أهلاً HAVIX، عايز أطلب ${p.name}${p.size ? ` — ${p.size}` : ""}${hasOffer(p) ? ` — السعر ${money(p.offer)} ج.م بدل ${money(p.price)} ج.م` : ""}`);
  const priceHtml = price != null
    ? `<p class="hv-pdp-price">${money(price)} ج.م${p.size ? `<i> · ${esc(p.size)}</i>` : ""}${hasOffer(p) ? `<s>${money(p.price)} ج.م</s>` : ""}</p>`
    : `<p class="hv-pdp-price">السعر على واتساب</p>`;
  return `${head({ title, desc, url, img, imgAlt: `${p.name} | HAVIX`, extra: `      <script>window.__HV_PRODUCT__=${p.id};</script>\n      ${ldTag(ld)}\n      ${ldTag(trail)}\n` })}
    <body>
        <div id="root">
            <!-- First paint, before the bundle runs: a skeleton in the real card geometry so
                 the shop looks like it is loading, not missing. React replaces it on mount. -->
            <div class="hv"><section class="hv-section hv-route"><div class="hv-pdp"><div class="hv-pdp-grid"><div class="hv-pdp-media"><img src="../${esc(p.img)}" alt="عبوة ${esc(p.name)}${esc(sizeComma)}" width="680" height="900" /></div><div class="hv-pdp-info">${crumbs([{ name: "HAVIX", href: "/" }, { name: p.cat, href: categoryPath(p.cat) }, { name: p.name }])}<h1 class="hv-pdp-title">${esc(p.name)}</h1>${priceHtml}<p class="hv-pdp-lede">${esc(p.cat)} من كتالوج HAVIX. التوصيل لكل محافظات مصر، والطلب على واتساب.</p><p style="margin:22px 0 0"><a class="hv-btn hv-btn-solid" href="https://wa.me/${wa}?text=${waText}">اطلب على واتساب</a></p><p style="margin:14px 0 0"><a class="hv-pdp-wa" href="/c/${encodeURI(categorySlug(p.cat))}">كل منتجات ${esc(p.cat)}</a></p><p style="margin:10px 0 0"><a class="hv-pdp-wa" href="/">كل منتجات HAVIX</a></p></div></div></div></section></div>
        </div>
    </body>
</html>
`;
}

function categoryPage(cat, items) {
  const title = categoryTitle(cat);
  const desc = categoryDescription(cat, items.length);
  const url = origin + categoryPath(cat);
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description: desc,
    url,
    inLanguage: "ar",
    isPartOf: { "@type": "WebSite", name: "HAVIX", url: `${origin}/` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.slice(0, 40).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${origin}/p/${p.id}`,
        name: p.name,
      })),
    },
  };
  const trail = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "HAVIX", item: `${origin}/` },
      { "@type": "ListItem", position: 2, name: cat, item: url },
    ],
  };
  return `${head({ title, desc, url, img: `${origin}/og/havix-2026.jpg`, imgW: 1200, imgH: 630, imgAlt: `${cat} | HAVIX`, extra: `      ${ldTag(ld)}\n      ${ldTag(trail)}\n` })}
    <body>
        <div id="root">
            <div class="hv"><section class="hv-section hv-route"><div class="hv-cat">${crumbs([{ name: "HAVIX", href: "/" }, { name: cat }])}<div class="hv-section-head hv-cat-head"><h1 class="hv-section-title">${esc(cat)}</h1><p class="hv-section-lede">${esc(categoryCopy(cat))}</p><p class="hv-cat-count">${productCountLabel(items.length)} في القسم</p></div><div class="hv-grid">${items.map((p, i) => card(p, i < 8)).join("")}</div><p class="hv-cat-more"><a href="/">شوف كل منتجات HAVIX</a></p></div></section></div>
        </div>
    </body>
</html>
`;
}

function notFoundPage() {
  const title = "الصفحة مش موجودة | HAVIX";
  const desc = "الصفحة اللي بتدور عليها مش موجودة في HAVIX. كل المنتجات على الصفحة الرئيسية.";
  // No canonical: this page has no address of its own, it is whatever path was asked for and
  // does not exist. The bundle is loaded from the root, because this file is served at any depth.
  return `${head({ title, desc, url: "", img: `${origin}/og/havix-2026.jpg`, imgW: 1200, imgH: 630, imgAlt: "HAVIX", robots: "noindex,follow", bundle: "/" })}
    <body>
        <div id="root">
            <div class="hv"><section class="hv-section hv-route"><div class="hv-notfound"><p class="hv-eyebrow">404</p><h1 class="hv-section-title">الصفحة مش موجودة</h1><p class="hv-section-lede">يمكن اللينك قديم، أو المنتج اتشال من الكتالوج.</p><p class="hv-cat-more"><a href="/">كل منتجات HAVIX</a></p><p style="margin:18px 0 0"><a class="hv-btn hv-btn-solid" href="https://wa.me/${wa}">اطلب على واتساب</a></p></div></section></div>
        </div>
    </body>
</html>
`;
}

const write = (rel, body) => {
  const target = path.join(root, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== body) fs.writeFileSync(target, body);
};

// ---- product pages ---------------------------------------------------------------
fs.mkdirSync(path.join(root, "p"), { recursive: true });
const wanted = new Set();
let written = 0;
for (const p of products) {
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

// ---- category pages --------------------------------------------------------------
// Rebuilt from nothing every time: a category that is gone from the catalogue leaves no page
// behind, so its address answers the real 404 instead of a page nobody links to.
const catDir = path.join(root, "c");
fs.rmSync(catDir, { recursive: true, force: true });
fs.mkdirSync(catDir, { recursive: true });
for (const cat of categories) {
  const items = products.filter((p) => p.cat === cat);
  fs.writeFileSync(path.join(catDir, categorySlug(cat) + ".html"), categoryPage(cat, items));
}

// ---- the 404 ---------------------------------------------------------------------
write("404.html", notFoundPage());

// ---- cache policy ------------------------------------------------------------------
// Every page here is a function of products.json, so none of it may sit in a cache: a product
// the owner deletes has to stop being served, and a price he just saved has to show. The bundle
// is content-hashed by the build, so a new build is a new file name and those can be kept for
// ever. Without this file the host is free to keep its own copy of a page it served once, and a
// deleted product kept answering 200 from the edge.
write(
  "_headers",
  [
    "# Generated by scripts/gen-pages.mjs on every build.",
    "/*",
    "  Cache-Control: public, max-age=0, s-maxage=0, must-revalidate",
    "",
    "# content-hashed by the build: a new build is a new name",
    "/assets/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
  ].join("\n"),
);

// ---- the category addresses, for the 404 route --------------------------------------
// functions/c/[slug].js needs to know which categories exist. Written here, from the same list
// the pages were just generated from, so it can never disagree with them.
write("api/categories.json", JSON.stringify(categories.map((c) => categorySlug(c))) + "\n");

// ---- sitemap ---------------------------------------------------------------------
const urls = [
  `<url><loc>${origin}/</loc><priority>1.0</priority></url>`,
  ...categories.map((c) => `<url><loc>${origin}${categoryPath(c)}</loc><priority>0.8</priority></url>`),
  ...products.map((p) => `<url><loc>${origin}/p/${p.id}</loc><priority>0.7</priority></url>`),
];
fs.writeFileSync(path.join(root, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(root, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`products: ${products.length} (rewritten ${written}, removed ${removed}), categories: ${categories.length}, sitemap urls: ${urls.length}, origin: ${origin}`);
