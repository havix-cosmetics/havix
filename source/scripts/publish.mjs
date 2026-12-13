// Copies the built site (dist/) into the repository root, which is what the host serves.
// Run `npm run build` first. Removes old bundle files so assets/ only holds the current build.
//
// products.json and products/ belong to the admin panel (it edits them straight on the repo).
// The build carries a snapshot of them in public/ only so the dev server and tests have data.
// Publishing must NEVER overwrite the live copies with that snapshot, so this script:
//   * never copies them, and
//   * FAILS (before changing anything) if the snapshot differs from what is in the target.
// To bring a deliberate data change into the snapshot, copy the target's files into public/ first.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
export const OWNED = ["products.json", "products"];
const dist = path.resolve(process.env.PUBLISH_DIST || "dist");
const target = path.resolve(process.argv[2] || "..");
if (!fs.existsSync(path.join(dist, "index.html"))) throw new Error("run npm run build first");

function listFiles(root, rel = "") {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) return [];
  if (!fs.statSync(abs).isDirectory()) return [rel];
  return fs.readdirSync(abs).flatMap((n) => listFiles(root, path.join(rel, n)));
}
const hash = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

const problems = [];
for (const owned of OWNED) {
  const snap = new Set(listFiles(dist, owned));
  const live = new Set(listFiles(target, owned));
  for (const f of new Set([...snap, ...live])) {
    if (!snap.has(f)) problems.push(`${f}: exists in the repo but not in the build snapshot`);
    else if (!live.has(f)) problems.push(`${f}: exists in the build snapshot but not in the repo`);
    else if (hash(path.join(dist, f)) !== hash(path.join(target, f)))
      problems.push(`${f}: differs between the build snapshot and the repo`);
  }
}
if (problems.length) {
  console.error(
    "PUBLISH REFUSED. products.json / products/ are owned by the admin panel and the build snapshot is out of date.\n" +
      "Nothing was copied. Fix by syncing the repo's copies into public/ (do NOT overwrite the repo):\n  - " +
      problems.slice(0, 25).join("\n  - ") +
      (problems.length > 25 ? `\n  ... and ${problems.length - 25} more` : ""),
  );
  process.exit(1);
}
for (const dir of ["assets", "p"]) fs.rmSync(path.join(target, dir), { recursive: true, force: true });
for (const entry of fs.readdirSync(dist)) {
  if (entry === ".vite" || OWNED.includes(entry)) continue;
  fs.cpSync(path.join(dist, entry), path.join(target, entry), { recursive: true });
}
console.log("published dist ->", target, "(products.json and products/ left untouched)");

// The order function has to sit at the repository root: that is the only place the host turns a
// file into /api/order. It is copied from source/api/, with its pricing import pointed at the
// repo's copy of the pricing module, and the catalogue it prices from placed next to it.
const apiOut = path.join(target, "api");
fs.rmSync(apiOut, { recursive: true, force: true });
fs.mkdirSync(apiOut, { recursive: true });
fs.writeFileSync(
  path.join(apiOut, "order.js"),
  fs.readFileSync("api/order.js", "utf8").replace('"../public/pricing.js"', '"../source/public/pricing.js"'),
);
fs.copyFileSync("api/catalogue.json", path.join(apiOut, "catalogue.json"));
if (fs.existsSync(path.join(dist, "api", "categories.json")))
  fs.copyFileSync(path.join(dist, "api", "categories.json"), path.join(apiOut, "categories.json"));
fs.writeFileSync(path.join(apiOut, "package.json"), JSON.stringify({ type: "module" }, null, 2) + "\n");
console.log("published api/order.js, api/catalogue.json, api/package.json ->", apiOut);

// The published assets folder is created here, once: the emblem below writes into it and the
// small photo copies live in it. A catalogue with no thumbs must still leave a clean publish.
fs.mkdirSync(path.join(target, "assets"), { recursive: true });

// Two smaller copies of every product photo. The host has no image tools, so they are made here,
// at publish time: 96px for a cart line, 256px for a card or a strip. The product page keeps the
// 360px photo, and a product with no small copy falls back to it in the browser.
const thumbsSrc = path.join(target, "products", "thumbs");
if (fs.existsSync(thumbsSrc)) {
  const { execFileSync } = await import("node:child_process");
  for (const [dir, px] of [["96", 96], ["256", 256]]) {
    const out = path.join(target, "assets", "thumbs", dir);
    fs.mkdirSync(out, { recursive: true });
    let n = 0;
    for (const f of fs.readdirSync(thumbsSrc).filter((x) => x.endsWith(".webp"))) {
      execFileSync("magick", [path.join(thumbsSrc, f), "-resize", px + "x", "-quality", "82", path.join(out, f)]);
      n++;
    }
    console.log("thumbs " + px + "px: " + n + " ->", out);
  }
}

// The header and footer draw the emblem at 64-84px: a 128px copy is published beside the 320px one.
const emblem = path.join("src", "photos", "havix-emblem.webp");
if (fs.existsSync(emblem)) {
  const { execFileSync } = await import("node:child_process");
  execFileSync("magick", [emblem, "-resize", "128x", "-quality", "85", path.join(target, "assets", "emblem-128.webp")]);
  console.log("emblem-128.webp ->", path.join(target, "assets"));
}
