// The Cloudflare Pages build command.
//
// The shop's data lives in `products.json` at the repo root and is written by /admin. Everything
// that is *generated* from it (index.html's inlined catalogue and first cards, every p/<id>.html
// with its title, meta description and JSON-LD, sitemap.xml, robots.txt, and api/catalogue.json that
// the order function prices from) has to be rebuilt on every deploy, or an admin edit reaches the
// browser but not the search engines.
//
// So: sync the live catalogue into the source tree, run the real build, then copy the generated
// files over the repo root (which is what Pages serves). The two things the admin owns at the root —
// `products.json` and `products/` (its uploaded photos) — are never overwritten.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const src = path.join(root, "source");
const dist = path.join(src, "dist");
const log = (m) => console.log("[cf-build] " + m);

// 1. The build reads source/public/products.json. Make it the live one, so a price or a product the
//    owner just saved is what gets rendered.
fs.copyFileSync(path.join(root, "products.json"), path.join(src, "public", "products.json"));
const catalogue = JSON.parse(fs.readFileSync(path.join(root, "products.json"), "utf8"));
log("catalogue synced: " + (catalogue.products || []).length + " products, updated " + (catalogue.updated || "?"));

// 2. The real build: vite -> prerender -> gen-pages.
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
execFileSync(npm, ["ci", "--no-audit", "--no-fund"], { cwd: src, stdio: "inherit" });
execFileSync(npm, ["run", "build"], { cwd: src, stdio: "inherit" });

// 3. Publish the generated files to the repo root, which is the deployed output directory.
const publish = ["index.html", "p", "c", "404.html", "sitemap.xml", "robots.txt", "_headers", "api/categories.json", "og"];
for (const entry of publish) {
  const from = path.join(dist, entry);
  if (!fs.existsSync(from)) {
    log("missing in dist, left alone: " + entry);
    continue;
  }
  const to = path.join(root, entry);
  if (entry === "p" || entry === "og" || entry === "c") fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
}
// assets: add the new bundles, drop the previous ones, keep the small photos (assets/thumbs) that
// are committed because the build image has no image tools to make them.
const assets = path.join(root, "assets");
fs.mkdirSync(assets, { recursive: true });
for (const f of fs.readdirSync(assets)) {
  if (/^index-.*\.(js|css)$/.test(f)) fs.rmSync(path.join(assets, f), { force: true });
}
fs.cpSync(path.join(dist, "assets"), assets, { recursive: true });

// 4. The order function's catalogue, from the same file the shop shows.
execFileSync(process.execPath, [path.join("source", "scripts", "gen-catalogue-root.mjs")], { cwd: root, stdio: "inherit" });

const pages = fs.existsSync(path.join(root, "p")) ? fs.readdirSync(path.join(root, "p")).length : 0;
const cats = fs.existsSync(path.join(root, "c")) ? fs.readdirSync(path.join(root, "c")).length : 0;
const sitemap = fs.existsSync(path.join(root, "sitemap.xml")) ? fs.readFileSync(path.join(root, "sitemap.xml"), "utf8") : "";
log("published: " + pages + " product pages, " + cats + " category pages, " + (sitemap.match(/<loc>/g) || []).length + " sitemap urls");
