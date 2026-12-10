// Every <select> must stay readable when open: dark scheme, dark option background, light text.
// Static guard: the global rule must exist in the storefront CSS and in admin.html, and a select
// must never be given its own colours without the global rule being present.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const css = fs.readFileSync("src/styles.css", "utf8");
const admin = fs.readFileSync("public/admin.html", "utf8");
const need = [/select\s*\{[^}]*color-scheme:\s*dark/, /select option[^{]*\{[^}]*background-color:\s*#1b1618/, /select option:checked\s*\{/, /select option:disabled\s*\{/];
test("storefront has the global dropdown rule", () => { for (const r of need) assert.match(css, r); });
test("admin has the global dropdown rule", () => { for (const r of need) assert.match(admin, r); });
test("no select is hidden from the global rule by an inline colour override", () => {
  const src = fs.readFileSync("src/main.js", "utf8");
  assert.equal(/"select"[^)]*style:/.test(src), false);
  assert.equal(/<select[^>]*style=/.test(admin), false);
});
test("inventory: number of selects (update the list below when you add one)", () => {
  const src = fs.readFileSync("src/main.js", "utf8");
  const storefront = (src.match(/jsxs?\("select"/g) || []).length;
  const adminSel = (admin.match(/<select\b/g) || []).length;
  assert.equal(storefront, 3, "storefront: price filter, sort, governorate");
  assert.equal(adminSel, 7, "admin: fCat, fStock, cType, cScope, cCat, cDur, cOffer");
});
