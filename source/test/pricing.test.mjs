import { activityRecord, validateActivity } from "../public/pricing.js";
import test from "node:test";
import assert from "node:assert/strict";
import { computeOffer, validateCampaign, applyCampaign, clearCampaign } from "../public/pricing.js";

const prods = () => [
  { id: 1, cat: "A", price: 1000, offer: null },
  { id: 2, cat: "A", price: 15, offer: null },
  { id: 3, cat: "B", price: 500, offer: 400 },       // hand-typed offer
  { id: 4, cat: "B", price: null, offer: null },     // price on WhatsApp
  { id: 5, cat: "B", price: 200, offer: null },
];

test("percent and fixed rounding", () => {
  assert.equal(computeOffer(1100, "percent", 20), 880);
  assert.equal(computeOffer(15, "percent", 10), 14);       // 13.5 rounds to 14
  assert.equal(computeOffer(100, "fixed", 30), 70);
});
test("never produces offer >= price or <= 0", () => {
  assert.equal(computeOffer(100, "fixed", 100), null);
  assert.equal(computeOffer(100, "fixed", 250), null);
  assert.equal(computeOffer(1, "percent", 10), null);      // rounds back to 1: no effect
  assert.equal(computeOffer(null, "percent", 10), null);
  assert.equal(computeOffer(0, "percent", 10), null);
});
test("validation", () => {
  const ok = { title: "x", type: "percent", value: 20, scope: "all" };
  assert.deepEqual(validateCampaign(ok, ["A"], prods()), []);
  assert.ok(validateCampaign({ ...ok, value: 0 }).length);
  assert.ok(validateCampaign({ ...ok, value: 95 }).length);
  assert.ok(validateCampaign({ ...ok, title: "  " }).length);
  assert.ok(validateCampaign({ ...ok, scope: "category", category: "Z" }, ["A"]).length);
  assert.ok(validateCampaign({ ...ok, scope: "products", ids: [] }, [], prods()).length);
  assert.ok(validateCampaign({ ...ok, scope: "products", ids: [99] }, [], prods()).length);
  assert.ok(validateCampaign({ ...ok, type: "bogus" }).length);
});
test("scope all keeps price, skips manual offers and no-price products", () => {
  const r = applyCampaign(prods(), { scope: "all", type: "percent", value: 10 });
  const by = Object.fromEntries(r.products.map((p) => [p.id, p]));
  assert.equal(by[1].offer, 900); assert.equal(by[1].price, 1000); assert.equal(by[1].offerBy, "campaign");
  assert.equal(by[3].offer, 400); assert.equal(by[3].offerBy, undefined);
  assert.equal(by[4].offer, null);
  assert.equal(r.changed, 3);
  assert.deepEqual(r.skipped.map((s) => s.id).sort(), [3, 4]);
});
test("scope category and products", () => {
  let r = applyCampaign(prods(), { scope: "category", category: "A", type: "fixed", value: 100 });
  assert.equal(r.products[0].offer, 900);
  assert.equal(r.products[1].offer, null);     // 15 - 100 <= 0
  assert.equal(r.products[4].offer, null);     // other category
  r = applyCampaign(prods(), { scope: "products", ids: [5], type: "percent", value: 50 });
  assert.equal(r.products[4].offer, 100); assert.equal(r.products[0].offer, null);
});
test("re-applying a different campaign replaces the old campaign offers only", () => {
  const first = applyCampaign(prods(), { scope: "all", type: "percent", value: 10 }).products;
  const second = applyCampaign(first, { scope: "category", category: "A", type: "percent", value: 50 }).products;
  const by = Object.fromEntries(second.map((p) => [p.id, p]));
  assert.equal(by[1].offer, 500); assert.equal(by[5].offer, null); assert.equal(by[3].offer, 400);
});
test("clear removes only campaign offers", () => {
  const applied = applyCampaign(prods(), { scope: "all", type: "percent", value: 10 }).products;
  const cleared = clearCampaign(applied);
  assert.equal(cleared[0].offer, null); assert.equal("offerBy" in cleared[0], false);
  assert.equal(cleared[2].offer, 400);
});

import { test as t2 } from "node:test";
t2("activity: off or empty renders nothing; text kept verbatim", () => {
  assert.deepEqual(activityRecord(false, "x"), { on: false, text: "x" });
  assert.deepEqual(activityRecord(true, "   "), { on: false, text: "" });
  assert.deepEqual(activityRecord(true, "  اتباع النهارده ٣ علب  "), { on: true, text: "اتباع النهارده ٣ علب" });
  assert.equal(activityRecord(true, "a\nb").text, "a b");
  assert.equal(validateActivity(true, ""), "اكتب السطر الأول أو اقفل الزرار.");
  assert.equal(validateActivity(false, ""), "");
  assert.equal(activityRecord(true, "x".repeat(300)).text.length, 140);
});

// ---- discounts are always a function of the product's own original price ----
import { repriceCampaignOffer } from "../public/pricing.js";

const baseProduct = { id: 1, name: "ميكس كوفي", cat: "البروتينات", price: 1100 };

test("editing the original price recalculates a fixed-amount campaign discount", () => {
  const applied = applyCampaign([baseProduct], { scope: "all", type: "fixed", value: 50 }).products[0];
  assert.equal(applied.offer, 1050);
  const edited = repriceCampaignOffer({ ...applied, price: 1200 }, { type: "fixed", value: 50 });
  assert.equal(edited.price, 1200, "the base price is what he typed, never the discounted price");
  assert.equal(edited.offer, 1150);
  // saving again with the same price changes nothing
  assert.equal(repriceCampaignOffer({ ...edited }, { type: "fixed", value: 50 }).offer, 1150);
});

test("editing the original price recalculates a percentage campaign discount", () => {
  const applied = applyCampaign([baseProduct], { scope: "all", type: "percent", value: 15 }).products[0];
  assert.equal(applied.offer, 935);
  assert.equal(repriceCampaignOffer({ ...applied, price: 1200 }, { type: "percent", value: 15 }).offer, 1020);
});

test("a hand-typed offer is never recalculated or replaced", () => {
  const hand = { ...baseProduct, offer: 900 };
  assert.equal(repriceCampaignOffer({ ...hand, price: 1200 }, { type: "fixed", value: 50 }).offer, 900);
});

test("a fixed amount that would not lower the price leaves no offer behind", () => {
  const applied = applyCampaign([baseProduct], { scope: "all", type: "fixed", value: 50 }).products[0];
  const tiny = repriceCampaignOffer({ ...applied, price: 40 }, { type: "fixed", value: 50 });
  assert.equal(tiny.offer, null);
  assert.equal(tiny.offerBy, undefined);
});

test("re-applying or switching campaigns never compounds", () => {
  let products = [baseProduct];
  for (let i = 0; i < 4; i++) {
    products = applyCampaign(products, { scope: "all", type: "percent", value: 5 }).products;
    products = applyCampaign(products, { scope: "all", type: "fixed", value: 50 }).products;
  }
  assert.equal(products[0].offer, 1050, "50 off 1100, computed from 1100 every time");
  assert.equal(products[0].price, 1100);
});
