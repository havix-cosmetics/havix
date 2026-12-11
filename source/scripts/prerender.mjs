// Renders the home page from products.json at build time and writes it into index.html.
// Nothing here is hand-written HTML: the markup comes from the app itself, so a new product,
// a price change, a new category or a campaign shows up on the next build with no code change.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(process.argv[2] || "dist");
const ssrFile = path.resolve(process.argv[3] || "dist-ssr/entry-server.js");
const indexFile = path.join(root, "index.html");
if (!fs.existsSync(indexFile)) { console.log("prerender: no index.html"); process.exit(0); }
if (!fs.existsSync(ssrFile)) { console.log("prerender: no server bundle, left as built"); process.exit(0); }

const data = JSON.parse(fs.readFileSync(path.join(root, "products.json"), "utf8"));
const origin = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, "site.json"), "utf8")).origin; } catch { return "https://havix-cosmetics.vercel.app"; } })();

// the browser globals the app touches, enough to render one static page
const noop = () => {};
globalThis.window = {
  __HV_CATALOG__: data, __HV_PRODUCT__: 0, history: { length: 1, pushState: noop, replaceState: noop },
  location: { hash: "", origin: origin.replace(/\/$/, ""), href: origin, pathname: "/", search: "" },
  addEventListener: noop, removeEventListener: noop, scrollTo: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
  innerWidth: 390, innerHeight: 844, devicePixelRatio: 2, requestAnimationFrame: (f) => 0, cancelAnimationFrame: noop,
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  document: { documentElement: { style: {}, lang: "ar", dir: "rtl", classList: { add: noop, remove: noop, contains: () => false } }, querySelector: () => null, querySelectorAll: () => [], addEventListener: noop, createElement: () => ({ setAttribute: noop, appendChild: noop, style: {} }), head: { appendChild: noop } },
};
globalThis.document = globalThis.window.document;
globalThis.location = globalThis.window.location;
globalThis.localStorage = globalThis.window.localStorage;
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
globalThis.requestAnimationFrame = (f) => 0;
globalThis.matchMedia = globalThis.window.matchMedia;

const { render } = await import(pathToFileURL(ssrFile).href);
const body = render();
let html = fs.readFileSync(indexFile, "utf8");
const start = "<!--skeleton:start-->";
const end = "<!--skeleton:end-->";
const a = html.indexOf(start), b = html.indexOf(end);
if (a === -1 || b === -1) { console.log("prerender: no skeleton markers"); process.exit(0); }
const fonts = (() => { try { const as = fs.readdirSync(path.join(root, "assets")); const out = []; for (const re of [/^plex-400-arabic.*\.woff2$/, /^reem-arabic.*\.woff2$/]) { const f = as.find((x) => re.test(x)); if (f) out.push(`<link rel="preload" as="font" type="font/woff2" href="./assets/${f}" crossorigin>`); } return out.join(""); } catch { return ""; } })();
const catTag = `<script>window.__HV_CATALOG__=${JSON.stringify(data).replace(/</g, "\\u003c")};</script>`;
html = html.slice(0, a + start.length) + body + html.slice(b);
html = html.replace("</head>", fonts + catTag + "</head>");
// The hover shot is the same file as the card image, shipped as a CSS custom property. In the
// static HTML that means every card asks for its photo twice before anyone hovers; React puts
// the property back on hydration, so the first paint does not need it.
html = html.replace(/ style="--shot:[^"]*"/g, "");
// the renderer runs from a folder on disk, so relative asset paths come out as file:// URLs.
// On the site they have to be relative to the page.
html = html.replace(/file:\/\/[^"\s)]*?\/products\//g, "./products/").replace(/file:\/\/[^"\s)]*?\/assets\//g, "./assets/");
// Only the cards a reader can actually see are in the first paint; the rest are rendered by
// the app on hydration. This is what keeps the initial weight near the old page instead of
// shipping every card photo before anyone scrolls.
let seen = 0;
html = html.replace(/<article class="hv-card">[\s\S]*?<\/article>/g, (m) => (++seen <= 8 ? m : ""));
fs.writeFileSync(indexFile, html);
console.log("prerender: rendered " + body.length + " bytes from the catalogue");
