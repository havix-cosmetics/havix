import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { haystack, matchesQuery, normalizeArabic } from "../src/catalog/search.js";
const products = JSON.parse(fs.readFileSync("public/products.json", "utf8")).products;
const find = (q) => products.filter((p) => matchesQuery(haystack(p), q)).map((p) => p.id);
test("normalisation", () => {
  assert.equal(normalizeArabic("أحمد إبراهيم آمن"), "احمد ابراهيم امن");
  assert.equal(normalizeArabic("مَدرسة"), "مدرسه");
  assert.equal(normalizeArabic("كـــافيار"), "كافيار");
  assert.equal(normalizeArabic("على ومنى"), "علي ومني");
  assert.equal(normalizeArabic("١٠٠٠"), "1000");
});
test("بروتين finds every protein", () => {
  const proteins = products.filter((p) => p.cat === "البروتينات").map((p) => p.id);
  const got = find("بروتين");
  for (const id of proteins) assert.ok(got.includes(id), "missing " + id);
});
test("spelling variants and partial words", () => {
  const base = find("بروتين").length;
  assert.equal(find("بروتينات").length >= 12, true);
  assert.equal(find("البروتين").length, base);
  assert.equal(find("بُروتِين").length, base);
  assert.ok(find("بروت").length >= base);
  assert.ok(find("كافيار").includes(2));
  assert.ok(find("كولاجين").length >= 3);
  assert.deepEqual(find("caviar").sort(), find("CAVIAR").sort());
});
test("multiple words must all match; empty query matches all", () => {
  assert.ok(find("بروتين كافيار").length < find("بروتين").length);
  assert.equal(find("").length, products.length);
  assert.equal(find("xyzxyz").length, 0);
});
