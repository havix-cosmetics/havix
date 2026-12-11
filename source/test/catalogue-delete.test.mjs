// Deleting a product must not leave anything pointing at it: the featured strip, a campaign
// aimed at that product, a picked list, or a line inside an offer. The photos stay on disk.
import test from "node:test";
import assert from "node:assert/strict";
import { removeProduct } from "../public/catalogue-edit.js";

const base = () => ({
  lastId: 3,
  products: [
    { id: 1, name: "أ", price: 1000, img: "products/full/a.jpg", thumb: "products/thumbs/a.webp" },
    { id: 2, name: "ب", price: 2000, img: "products/full/b.jpg", thumb: "products/thumbs/b.webp" },
    { id: 3, name: "ج", price: 3000, img: "products/full/c.jpg", thumb: "products/thumbs/c.webp" },
  ],
  featured: [3, 1, 2],
  campaigns: [
    { id: "c-one", active: true, scope: "product", productId: 1, type: "percent", value: 10, title: "واحد" },
    { id: "c-pick", active: true, scope: "products", ids: [1, 2], type: "percent", value: 5, title: "مجموعة" },
    { id: "c-all", active: true, scope: "all", type: "percent", value: 3, title: "كل الموقع" },
  ],
  offers: [
    { id: "o1", name: "عرض", active: true, rules: [{ id: "r1", scope: "product", productId: 1, type: "percent", value: 9, active: true }] },
    { id: "o2", name: "عرض تاني", active: true, rules: [{ id: "r2", scope: "all", type: "percent", value: 4, active: true }] },
  ],
});

test("delete: the product is gone and the rest keep their place", () => {
  const out = removeProduct(base(), 1);
  assert.deepEqual(out.products.map((p) => p.id), [2, 3]);
});

test("delete: the photos of the other products are untouched, and the deleted one is not edited", () => {
  const before = base();
  const out = removeProduct(before, 1);
  assert.equal(out.products.find((p) => p.id === 2).img, "products/full/b.jpg");
  assert.equal(out.products.find((p) => p.id === 3).thumb, "products/thumbs/c.webp");
  // the deleted product object still carries its image paths, so it can be put back as it was
  assert.equal(before.products.find((p) => p.id === 1).img, "products/full/a.jpg");
});

test("delete: the featured strip loses it and keeps its order", () => {
  assert.deepEqual(removeProduct(base(), 1).featured, [3, 2]);
});

test("delete: a campaign aimed at that one product is removed", () => {
  const out = removeProduct(base(), 1);
  assert.equal(out.campaigns.some((c) => c.id === "c-one"), false);
});

test("delete: a picked list loses the id, and the campaign goes if it was the only one", () => {
  const out = removeProduct(base(), 1);
  assert.deepEqual(out.campaigns.find((c) => c.id === "c-pick").ids, [2]);
  const single = base();
  single.campaigns = [{ id: "only", active: true, scope: "products", ids: [1], type: "percent", value: 5 }];
  assert.deepEqual(removeProduct(single, 1).campaigns, []);
});

test("delete: a whole-site campaign is left alone", () => {
  assert.ok(removeProduct(base(), 1).campaigns.some((c) => c.id === "c-all"));
});

test("delete: an offer line for that product goes, and an empty offer goes with it", () => {
  const out = removeProduct(base(), 1);
  assert.equal(out.offers.some((o) => o.id === "o1"), false);
  assert.ok(out.offers.some((o) => o.id === "o2"));
});

test("delete: the remaining prices are recomputed without the lost lines", () => {
  const out = removeProduct(base(), 1);
  const p2 = out.products.find((p) => p.id === 2);
  // 5٪ from the picked campaign and 4٪ from the offer: the bigger single one wins, never a stack
  assert.equal(p2.offer, 1900);
  assert.equal(p2.offerBy, "campaign");
});

test("delete: an id that is not there changes nothing", () => {
  const before = base();
  const out = removeProduct(before, 999);
  assert.deepEqual(out.products.map((p) => p.id), [1, 2, 3]);
  assert.deepEqual(out.featured, [3, 1, 2]);
  assert.deepEqual(out.campaigns.map((c) => c.id), ["c-one", "c-pick", "c-all"]);
});
