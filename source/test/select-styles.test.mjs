// Every <select> must stay readable when open: dark scheme, dark option background, light text.
// Static guard: the global rule must exist in the storefront CSS and in admin.html, and a select
// must never be given its own colours without the global rule being present.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const css = fs.readFileSync("src/styles.css", "utf8");
// the storefront is more than one file now, so every select in src/ counts
const srcFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = dir + "/" + e.name;
    if (e.isDirectory()) walk(p);
    else if (/\.(js|jsx)$/.test(e.name)) srcFiles.push(p);
  }
})("src");
const storefrontSrc = () => srcFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");
const admin = fs.readFileSync("public/admin.html", "utf8");
const need = [/select\s*\{[^}]*color-scheme:\s*dark/, /select option[^{]*\{[^}]*background-color:\s*#1b1618/, /select option:checked\s*\{/, /select option:disabled\s*\{/];
test("storefront has the global dropdown rule", () => { for (const r of need) assert.match(css, r); });
test("admin has the global dropdown rule", () => { for (const r of need) assert.match(admin, r); });
test("no select is hidden from the global rule by an inline colour override", () => {
  const src = storefrontSrc();
  assert.equal(/"select"[^)]*style:/.test(src), false);
  assert.equal(/<select[^>]*style=/.test(admin), false);
});
test("inventory: number of selects (update the list below when you add one)", () => {
  const src = storefrontSrc();
  const storefront = (src.match(/jsxs?\("select"/g) || []).length;
  const adminSel = (admin.match(/<select\b/g) || []).length;
  assert.equal(storefront, 3, "storefront: price filter, sort, governorate");
  assert.equal(adminSel, 7, "admin: fCat, fStock, cType, cScope, cCat, cDur, cOffer");
});
