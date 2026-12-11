// Every number the site shows is Latin. The admin accepts Arabic input and converts it on
// save, so products.json is Latin no matter which keyboard he used.
import { test } from "node:test";
import assert from "node:assert/strict";
import { toLatinDigits, latinizeDeep } from "../public/digits.js";

test("digits: Arabic-Indic digits become Latin", () => {
  assert.equal(toLatinDigits("١٢٠٠"), "1200");
  assert.equal(toLatinDigits("منتج ٢ × ٣"), "منتج 2 × 3");
  assert.equal(toLatinDigits("٠"), "0");
});

test("digits: Persian digits become Latin", () => {
  assert.equal(toLatinDigits("۱۲۳۴۵۶۷۸۹"), "123456789");
});

test("digits: mixed Arabic, Persian and Latin come out all Latin", () => {
  assert.equal(toLatinDigits("1٢۳4"), "1234");
});

test("digits: a decimal and a percent keep their marks", () => {
  assert.equal(toLatinDigits("١٢.٥"), "12.5");
  assert.equal(toLatinDigits("١٠٪"), "10٪");
});

test("digits: Latin text and empty values pass through untouched", () => {
  assert.equal(toLatinDigits("BIO FILLER 1 لتر"), "BIO FILLER 1 لتر");
  assert.equal(toLatinDigits(""), "");
  assert.equal(toLatinDigits(null), "");
  assert.equal(toLatinDigits(undefined), "");
});

test("digits: the whole document is converted, keys are not", () => {
  const before = {
    products: [{ id: 7, name: "كافيار ١ لتر", size: "١ لتر", price: 1600, features: ["٢ عبوة", "تركيز ٣٪"] }],
    categories: ["البروتينات"],
    activity: { on: true, text: "آخر ٥ قطع" },
    campaigns: [{ id: "c١", title: "خصم ١٠٪", value: 10 }],
  };
  const after = latinizeDeep(before);
  assert.deepEqual(after.products[0], {
    id: 7,
    name: "كافيار 1 لتر",
    size: "1 لتر",
    price: 1600,
    features: ["2 عبوة", "تركيز 3٪"],
  });
  assert.equal(after.activity.text, "آخر 5 قطع");
  assert.equal(after.campaigns[0].title, "خصم 10٪");
  assert.equal(after.campaigns[0].id, "c1", "an id that is a string is a value too");
  assert.deepEqual(after.categories, ["البروتينات"]);
});

test("digits: numbers, booleans and null survive the walk unchanged", () => {
  const before = { a: 12, b: true, c: null, d: [1, 2], e: { f: false } };
  assert.deepEqual(latinizeDeep(before), before);
});

test("digits: the original document is not mutated", () => {
  const before = { name: "منتج ١" };
  latinizeDeep(before);
  assert.equal(before.name, "منتج ١");
});
