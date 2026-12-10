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

// ---- the four scopes he asked for: one product, a picked set, a category, everything ----
import { inScope, campaignRecord, productPrices, cartTotals, lineTotal, discountLabel, discountPercent } from "../public/pricing.js";

test("scope: a single product", () => {
  const c = { title: "خصم", type: "percent", value: 10, scope: "product", id: 2 };
  assert.deepEqual(validateCampaign(c, ["A", "B"], prods()), []);
  const r = applyCampaign(prods(), c);
  assert.equal(r.changed, 1);
  assert.equal(r.products.find((p) => p.id === 2).offer, 14);   // 15 -> 14
  assert.equal(r.products.find((p) => p.id === 1).offer, null);
  assert.equal(campaignRecord(c).id, 2);
  assert.ok(validateCampaign({ ...c, id: 99 }, ["A"], prods()).length, "unknown product is refused");
  assert.ok(validateCampaign({ ...c, id: null }, ["A"], prods()).length, "no product picked is refused");
});

test("scope: a picked set of products", () => {
  const c = { title: "خصم", type: "fixed", value: 100, scope: "products", ids: [1, 5] };
  assert.deepEqual(validateCampaign(c, ["A", "B"], prods()), []);
  const r = applyCampaign(prods(), c);
  assert.equal(r.changed, 2);
  assert.equal(r.products.find((p) => p.id === 1).offer, 900);
  assert.equal(r.products.find((p) => p.id === 5).offer, 100);
  assert.equal(r.products.find((p) => p.id === 2).offer, null);
  assert.deepEqual(campaignRecord(c).ids, [1, 5]);
});

test("scope: inScope matches only what it says", () => {
  const p = { id: 7, cat: "B", price: 100 };
  assert.equal(inScope(p, { scope: "product", id: 7 }), true);
  assert.equal(inScope(p, { scope: "product", id: 8 }), false);
  assert.equal(inScope(p, { scope: "products", ids: [7] }), true);
  assert.equal(inScope(p, { scope: "products", ids: [8] }), false);
  assert.equal(inScope(p, { scope: "category", category: "B" }), true);
  assert.equal(inScope(p, { scope: "category", category: "A" }), false);
  assert.equal(inScope(p, { scope: "all" }), true);
});

// ---- one resolver: every surface reads the price through it ----
test("productPrices: base price is the truth, the offer is only a discount on it", () => {
  const campaign = { active: true, type: "percent", value: 5 };
  const p = productPrices({ price: 1100, offer: 1045, offerBy: "campaign" }, campaign);
  assert.deepEqual(p, { base: 1100, final: 1045, offer: 1045, hasOffer: true, fromCampaign: true });
  const hand = productPrices({ price: 1100, offer: 900 }, campaign);
  assert.equal(hand.final, 900);
  assert.equal(hand.fromCampaign, false);
  const none = productPrices({ price: 1100 }, campaign);
  assert.deepEqual(none, { base: 1100, final: 1100, offer: null, hasOffer: false, fromCampaign: false });
  const noPrice = productPrices({ price: null }, campaign);
  assert.deepEqual(noPrice, { base: null, final: null, offer: null, hasOffer: false, fromCampaign: false });
});

test("a campaign offer stops counting the moment the campaign is switched off", () => {
  const p = { price: 1100, offer: 1045, offerBy: "campaign" };
  assert.equal(productPrices(p, { active: true, type: "percent", value: 5 }).final, 1045);
  assert.equal(productPrices(p, { active: false, type: "percent", value: 5 }).final, 1100);
  assert.equal(productPrices(p, null).final, 1100);
  // a hand-typed offer is the product's own and stays
  assert.equal(productPrices({ price: 1100, offer: 900 }, null).final, 900);
});

test("an offer that is not below the price is not a discount", () => {
  assert.equal(productPrices({ price: 500, offer: 500 }, null).hasOffer, false);
  assert.equal(productPrices({ price: 500, offer: 600 }, null).hasOffer, false);
  assert.equal(productPrices({ price: 500, offer: 0 }, null).hasOffer, false);
});

test("cart totals are the sum of the resolved line prices", () => {
  const campaign = { active: true, type: "percent", value: 10 };
  const lines = [
    { qty: 2, product: { price: 1000, offer: 900, offerBy: "campaign" } },
    { qty: 1, product: { price: 500, offer: 450 } },
    { qty: 3, product: { price: 200 } },
  ];
  assert.equal(lineTotal(lines[0].product, 2, campaign), 1800);
  assert.deepEqual(cartTotals(lines, campaign), { subtotal: 1800 + 450 + 600, before: 2000 + 500 + 600, saved: 250 });
  assert.deepEqual(cartTotals([], campaign), { subtotal: 0, before: 0, saved: 0 });
});

test("the badge text follows the campaign type and the real percentage", () => {
  const pct = { active: true, type: "percent", value: 10 };
  const fixed = { active: true, type: "fixed", value: 50 };
  assert.equal(discountLabel({ price: 1000, offer: 900, offerBy: "campaign" }, pct), "خصم ١٠٪");
  assert.equal(discountLabel({ price: 1000, offer: 950, offerBy: "campaign" }, fixed), "خصم ٥٠ ج.م");
  assert.equal(discountLabel({ price: 1200, offer: 1000 }, pct), "خصم ١٧٪");
  assert.equal(discountPercent({ price: 1200, offer: 1000 }, pct), 17);
  assert.equal(discountLabel({ price: 1200 }, pct), "");
});

// ---- the guard: no surface may compute a price on its own ----
import fs from "node:fs";

const ROOT = new URL("../", import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8");
const SURFACES = ["src/main.js", "src/Hero.jsx", "src/Rail.jsx", "src/Band.jsx", "src/search.js", "public/admin.js"];
const ARITHMETIC = [
  [/\.price\s*[-*/]\s*[0-9(]/, "arithmetic on .price"],
  [/[0-9)]\s*[-*/]\s*[A-Za-z_$][\w.$]*\.price\b/, "arithmetic on .price"],
  [/\.offer\s*[-+*/]\s*[0-9(]/, "arithmetic on .offer"],
  [/[0-9)]\s*[-+*/]\s*[A-Za-z_$][\w.$]*\.offer\b/, "arithmetic on .offer"],
  [/\bqty\b\s*\*/, "arithmetic on qty"],
  [/\*\s*[A-Za-z_$][\w.$]*\bqty\b/, "arithmetic on qty"],
  [/\(1\s*-\s*[A-Za-z0-9_.$]+\s*\/\s*[A-Za-z0-9_.$]+\)/, "the percentage formula"],
];

test("guard: no file outside public/pricing.js does price arithmetic", () => {
  const offenders = [];
  for (const file of SURFACES) {
    read(file).split("\n").forEach((line, i) => {
      for (const [re, what] of ARITHMETIC) {
        if (re.test(line)) offenders.push(`${file}:${i + 1} ${what}: ${line.trim()}`);
      }
    });
  }
  assert.deepEqual(offenders, [], "a surface is computing a price itself; call public/pricing.js instead");
});

test("guard: the site's four price helpers only forward to the pricing module", () => {
  const src = read("src/main.js");
  assert.match(src, /function priceOf\(product\) \{\s*return productPrices\(product, Gs\(\)\.campaign\);\s*\}/);
  assert.match(src, /function hasOffer\(product\) \{\s*return priceOf\(product\)\.hasOffer;\s*\}/);
  assert.match(src, /function effectivePrice\(product\) \{\s*return priceOf\(product\)\.final;\s*\}/);
  assert.match(src, /function offerLabel\(product\) \{\s*return discountLabel\(product, Gs\(\)\.campaign\);\s*\}/);
  assert.equal(src.match(/function effectivePrice/g).length, 1, "only one definition of the final price");
});

test("guard: the admin imports the rules instead of keeping its own copy", () => {
  const admin = read("public/admin.js");
  assert.match(admin, /from "\.\/pricing\.js"/);
  for (const name of ["computeOffer", "applyCampaign", "clearCampaign", "repriceCampaignOffer"]) {
    assert.equal(new RegExp("function\\s+" + name + "\\b").test(admin), false, `admin.js defines its own ${name}`);
  }
});

test("guard: every surface file that shows a price imports the pricing module", () => {
  for (const file of ["src/main.js", "public/admin.js"]) {
    assert.match(read(file), /pricing\.js/, `${file} does not use the shared pricing module`);
  }
});
