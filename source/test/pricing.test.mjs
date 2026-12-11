import { activityRecord, validateActivity } from "../public/pricing.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  computeOffer,
  validateCampaign,
  resolveProducts,
  resolveProduct,
  bestCampaignOffer,
  bestRealPercent,
  bannerText,
  campaignsOf,
  campaignOn,
  campaignRecord,
  autoTitle,
  campaignLive,
  scheduleOn,
  durationWindow,
  fixedApplies,
  offersOf,
  linesOf,
  inScope,
  productPrices,
  cartTotals,
  lineTotal,
  discountLabel,
  discountPercent,
} from "../public/pricing.js";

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
test("validation: nothing is mandatory but a scope and a value", () => {
  const ok = { type: "percent", value: 20, scope: "all" };
  assert.deepEqual(validateCampaign(ok, ["A"], prods()), [], "a campaign needs no name, no date");
  assert.deepEqual(validateCampaign({ ...ok, title: "  " }, ["A"], prods()), []);
  assert.ok(validateCampaign({ ...ok, value: 0 }).length);
  assert.ok(validateCampaign({ ...ok, value: 95 }).length);
  assert.ok(validateCampaign({ ...ok, scope: "category", category: "Z" }, ["A"]).length);
  assert.ok(validateCampaign({ ...ok, scope: "products", ids: [] }, [], prods()).length);
  assert.ok(validateCampaign({ ...ok, scope: "products", ids: [99] }, [], prods()).length);
  assert.ok(validateCampaign({ ...ok, type: "bogus" }).length);
});

// ---- several campaigns run at once; each product takes the single biggest one ----
const C = (over) => ({ id: "c1", active: true, title: "t", type: "percent", value: 10, scope: "all", ...over });
const at = (list, id) => list.find((p) => p.id === id);

test("a campaign record gets a stable id and needs no name", () => {
  const r = campaignRecord({ type: "percent", value: 10, scope: "all" });
  assert.equal(typeof r.id, "string");
  assert.equal(r.active, true);
  assert.equal(r.title, autoTitle({ type: "percent", value: 10, scope: "all" }));
  assert.equal(r.title, "خصم 10٪ على كل الموقع");
  assert.equal(autoTitle({ type: "fixed", value: 50, scope: "category", category: "البروتينات" }), "خصم 50 ج.م على البروتينات");
});

test("legacy single campaign still reads as a one-item list", () => {
  const one = C();
  assert.deepEqual(campaignsOf({ campaign: one }), [one]);
  assert.deepEqual(campaignsOf({ campaigns: [one, one] }).length, 2);
  assert.deepEqual(campaignsOf({}), []);
  assert.equal(campaignOn([one]), true);
  assert.equal(campaignOn([C({ active: false })]), false);
  assert.equal(campaignOn([]), false);
});

test("scope all: every priced product is discounted, hand offers and no-price products are not", () => {
  const r = resolveProducts(prods(), [C({ value: 10 })]);
  assert.equal(at(r, 1).offer, 900);
  assert.equal(at(r, 1).price, 1000, "the original price is never touched");
  assert.equal(at(r, 3).offer, 400);
  assert.equal(at(r, 3).offerBy, undefined, "his own offer stays his own");
  assert.equal(at(r, 4).offer, undefined);
});

test("scope category, picked set and single product", () => {
  let r = resolveProducts(prods(), [C({ scope: "category", category: "A", type: "fixed", value: 100 })]);
  assert.equal(at(r, 1).offer, 900);
  assert.equal(at(r, 2).offer, undefined, "15 - 100 leaves nothing");
  assert.equal(at(r, 5).offer, undefined);

  r = resolveProducts(prods(), [C({ scope: "products", ids: [5], value: 50 })]);
  assert.equal(at(r, 5).offer, 100);
  assert.equal(at(r, 1).offer, undefined);

  r = resolveProducts(prods(), [C({ scope: "product", productId: 2, value: 10 })]);
  assert.equal(at(r, 2).offer, 14);
  assert.equal(at(r, 1).offer, undefined);
});

test("scope: inScope matches only what it says", () => {
  const p = { id: 7, cat: "B", price: 100 };
  assert.equal(inScope(p, { scope: "product", productId: 7 }), true);
  assert.equal(inScope(p, { scope: "product", productId: 8 }), false);
  assert.equal(inScope(p, { scope: "products", ids: [7] }), true);
  assert.equal(inScope(p, { scope: "products", ids: [8] }), false);
  assert.equal(inScope(p, { scope: "category", category: "B" }), true);
  assert.equal(inScope(p, { scope: "category", category: "A" }), false);
  assert.equal(inScope(p, { scope: "all" }), true);
});

test("THE OLD FAILURE: 15% on a category plus 10% on all site", () => {
  const products = [
    { id: 1, cat: "A", price: 1000 },
    { id: 2, cat: "A", price: 500 },
    { id: 3, cat: "B", price: 800 },
  ];
  const list = [C({ id: "wide", scope: "all", value: 10 }), C({ id: "narrow", scope: "category", category: "A", value: 15 })];
  const r = resolveProducts(products, list);
  assert.equal(at(r, 1).offer, 850, "category product keeps the bigger 15%");
  assert.equal(at(r, 1).offerCampaign, "narrow");
  assert.equal(at(r, 2).offer, 425);
  assert.equal(at(r, 3).offer, 720, "everything else stays at 10%");
  assert.equal(at(r, 3).offerCampaign, "wide");
});

test("a narrow campaign does not strip a wider one, in either order", () => {
  const products = [{ id: 1, cat: "A", price: 1000 }, { id: 2, cat: "B", price: 1000 }];
  const wide = C({ id: "wide", scope: "all", value: 10 });
  const narrow = C({ id: "narrow", scope: "category", category: "A", value: 5 });
  for (const list of [[wide, narrow], [narrow, wide]]) {
    const r = resolveProducts(products, list);
    assert.equal(at(r, 1).offer, 900, "the 5% campaign does not replace the 10% one on its own category");
    assert.equal(at(r, 1).offerCampaign, "wide");
    assert.equal(at(r, 2).offer, 900, "and the 10% still covers the other category");
  }
});

test("stopping one campaign leaves the others running and reprices only its products", () => {
  const products = [{ id: 1, cat: "A", price: 1000 }, { id: 2, cat: "B", price: 1000 }];
  const wide = C({ id: "wide", scope: "all", value: 10 });
  const narrow = C({ id: "narrow", scope: "category", category: "A", value: 15 });
  const both = resolveProducts(products, [wide, narrow]);
  const stopped = resolveProducts(both, [wide]);
  assert.equal(at(stopped, 1).offer, 900, "back to the 10% that is still running");
  assert.equal(at(stopped, 1).offerCampaign, "wide");
  assert.equal(at(stopped, 2).offer, 900, "untouched");
});

test("three campaigns on one product: the biggest single discount wins, never a stack", () => {
  const p = [{ id: 1, cat: "A", price: 1000 }];
  const list = [
    C({ id: "a", scope: "all", value: 10 }),
    C({ id: "b", scope: "category", category: "A", value: 20 }),
    C({ id: "c", scope: "product", productId: 1, type: "fixed", value: 350 }),
  ];
  const r = resolveProducts(p, list);
  assert.equal(at(r, 1).offer, 650, "35% off beats 20% and 10%; 10% then 20% then 35% would be 468");
  assert.equal(at(r, 1).offerCampaign, "c");
});

test("a price he typed by hand is a pin: it wins over any campaign, more or less", () => {
  const products = [{ id: 1, cat: "A", price: 1000, offer: 800, handOffer: 800 }];
  // a campaign that gives less
  let r = resolveProducts(products, [C({ scope: "all", value: 5 })]);
  assert.equal(at(r, 1).offer, 800, "his 800 stands, not the campaign's 950");
  assert.equal(at(r, 1).offerBy, undefined);
  // and a campaign that gives more: the pin still stands, because he set it deliberately
  r = resolveProducts(products, [C({ scope: "all", value: 30 })]);
  assert.equal(at(r, 1).offer, 800, "his pin beats the bigger 30% campaign too");
  assert.equal(at(r, 1).offerBy, undefined);
  assert.equal(at(r, 1).handOffer, 800);
  // one click clears the pin and the product goes back under the campaign
  const unpinned = { ...at(r, 1) };
  delete unpinned.handOffer; delete unpinned.offer; delete unpinned.offerBy; delete unpinned.offerCampaign;
  const back = resolveProducts([unpinned], [C({ id: "c9", scope: "all", value: 30 })]);
  assert.equal(at(back, 1).offer, 700);
  assert.equal(at(back, 1).offerBy, "campaign");
  assert.equal(at(back, 1).offerCampaign, "c9");
});

test("a campaign offer stops counting the moment its campaign is switched off", () => {
  const p = { price: 1100, offer: 1045, offerBy: "campaign", offerCampaign: "c1" };
  assert.equal(productPrices(p, [C({ id: "c1", value: 5 })]).final, 1045);
  assert.equal(productPrices(p, [C({ id: "c1", active: false, value: 5 })]).final, 1100);
  assert.equal(productPrices(p, [C({ id: "other", value: 5 })]).final, 1100, "its own campaign is gone");
  assert.equal(productPrices(p, []).final, 1100);
  assert.equal(productPrices({ price: 1100, offer: 900 }, []).final, 900, "his own offer stays");
});

test("editing the original price reprices the campaign off the new price", () => {
  const list = [C({ id: "c1", type: "fixed", value: 50 })];
  const first = resolveProducts([{ id: 1, cat: "A", price: 1100 }], list)[0];
  assert.equal(first.offer, 1050);
  const edited = resolveProducts([{ ...first, price: 1200 }], list)[0];
  assert.equal(edited.price, 1200, "the base price is what he typed, never the discounted price");
  assert.equal(edited.offer, 1150);
  const pct = resolveProducts([{ id: 1, cat: "A", price: 1100 }], [C({ id: "c2", value: 15 })])[0];
  assert.equal(pct.offer, 935);
  assert.equal(resolveProducts([{ ...pct, price: 1200 }], [C({ id: "c2", value: 15 })])[0].offer, 1020);
  const gone = resolveProducts([{ ...first, price: 40 }], list)[0];
  assert.equal(gone.offer, undefined, "50 off 40 is nothing, so no offer is left behind");
});

test("re-resolving again and again never compounds", () => {
  const list = [C({ id: "a", scope: "all", value: 5 }), C({ id: "b", scope: "all", type: "fixed", value: 50 })];
  let products = [{ id: 1, cat: "A", price: 1100 }];
  for (let i = 0; i < 4; i++) products = resolveProducts(products, list);
  assert.equal(products[0].offer, 1045, "5% of 1100 beats 50 off; computed from 1100 every time");
  assert.equal(products[0].price, 1100);
});

// ---- the banner is read off the resolved prices ----
test("banner: the highest real percentage anywhere, written by the module", () => {
  const products = [{ id: 1, cat: "A", price: 1000 }, { id: 2, cat: "B", price: 250 }];
  const list = [C({ id: "a", scope: "all", value: 10 }), C({ id: "b", scope: "category", category: "B", type: "fixed", value: 100 })];
  const r = resolveProducts(products, list);
  assert.equal(bestRealPercent(r, list), 40, "100 off 250 is a real 40%");
  // the banner speaks for the percentage line he typed, not for a fixed amount converted
  assert.equal(bannerText(r, list), "خصومات تصل لحد 10٪");
});

test("banner: a fixed amount is converted to the real percentage on each product's own price", () => {
  const products = [{ id: 1, cat: "A", price: 400 }, { id: 2, cat: "A", price: 1000 }];
  const list = [C({ id: "a", type: "fixed", value: 200 })];
  const r = resolveProducts(products, list);
  assert.equal(bestRealPercent(r, list), 50, "200 off 400 is the most a fixed amount may take");
  assert.equal(at(r, 2).offer, 800);
});

test("banner: nothing running, or no product to buy, means no banner", () => {
  const products = [{ id: 1, cat: "A", price: 1000 }];
  assert.equal(bannerText(products, []), "");
  assert.equal(bannerText(products, [C({ active: false })]), "");
  assert.equal(bannerText([{ id: 1, cat: "A", price: null }], [C()]), "");
});

test("banner: it can never promise more than the cards give", () => {
  const products = [{ id: 1, cat: "A", price: 1000 }, { id: 2, cat: "A", price: 15 }];
  const list = [C({ id: "a", scope: "all", value: 10 }), C({ id: "b", scope: "product", productId: 2, value: 90 })];
  const r = resolveProducts(products, list);
  const shown = Number(bannerText(r, list).replace(/[^٠-٩0-9]/g, "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const biggest = Math.max(...r.map((p) => (p.offer != null ? Math.round((1 - p.offer / p.price) * 100) : 0)));
  assert.ok(shown <= biggest, "the banner never promises more than the biggest real card discount");
});

test("banner: it prints the typed percentage, never the rounded overshoot", () => {
  // 90% off 15 leaves 1.5, which rounds to 1, so the card really saves 93%; the banner
  // must still say 90, the number he typed, and never 93
  const list = [C({ id: "b", scope: "product", productId: 2, value: 90 })];
  const r = resolveProducts([{ id: 2, cat: "A", price: 15 }], list);
  assert.equal(at(r, 2).offer, 1);
  assert.equal(bestRealPercent(r, list), 93);
  assert.equal(bannerText(r, list), "خصومات تصل لحد 90٪");
});

test("productPrices: base price is the truth, the offer is only a discount on it", () => {
  const list = [C({ id: "c1", value: 5 })];
  const p = productPrices({ price: 1100, offer: 1045, offerBy: "campaign", offerCampaign: "c1" }, list);
  assert.deepEqual(p, { base: 1100, final: 1045, offer: 1045, hasOffer: true, fromCampaign: true });
  assert.equal(productPrices({ price: 1100, offer: 900 }, list).fromCampaign, false);
  assert.deepEqual(productPrices({ price: 1100 }, list), { base: 1100, final: 1100, offer: null, hasOffer: false, fromCampaign: false });
  assert.deepEqual(productPrices({ price: null }, list), { base: null, final: null, offer: null, hasOffer: false, fromCampaign: false });
  assert.equal(productPrices({ price: 500, offer: 500 }, list).hasOffer, false);
  assert.equal(productPrices({ price: 500, offer: 600 }, list).hasOffer, false);
  assert.equal(productPrices({ price: 500, offer: 0 }, list).hasOffer, false);
});

test("cart totals are the sum of the resolved line prices", () => {
  const list = [C({ id: "c1", value: 10 })];
  const lines = [
    { qty: 2, product: { price: 1000, offer: 900, offerBy: "campaign", offerCampaign: "c1" } },
    { qty: 1, product: { price: 500, offer: 450 } },
    { qty: 3, product: { price: 200 } },
  ];
  assert.equal(lineTotal(lines[0].product, 2, list), 1800);
  assert.deepEqual(cartTotals(lines, list), { subtotal: 1800 + 450 + 600, before: 2000 + 500 + 600, saved: 250 });
  assert.deepEqual(cartTotals([], list), { subtotal: 0, before: 0, saved: 0 });
});

test("the badge text follows the winning campaign's type", () => {
  const list = [C({ id: "pct", value: 10 }), C({ id: "fix", type: "fixed", value: 50 })];
  assert.equal(discountLabel({ price: 1000, offer: 900, offerBy: "campaign", offerCampaign: "pct" }, list), "خصم 10٪");
  assert.equal(discountLabel({ price: 1000, offer: 950, offerBy: "campaign", offerCampaign: "fix" }, list), "خصم 50 ج.م");
  assert.equal(discountLabel({ price: 1200, offer: 1000 }, list), "خصم 17٪");
  assert.equal(discountPercent({ price: 1200, offer: 1000 }, list), 17);
  assert.equal(discountLabel({ price: 1200 }, list), "");
});

test("activity: off or empty renders nothing; text kept verbatim", () => {
  assert.deepEqual(activityRecord(false, "x"), { on: false, text: "x" });
  assert.deepEqual(activityRecord(true, "   "), { on: false, text: "" });
  assert.deepEqual(activityRecord(true, "  اتباع النهارده ٣ علب  "), { on: true, text: "اتباع النهارده ٣ علب" });
  assert.equal(activityRecord(true, "a\nb").text, "a b");
  assert.equal(validateActivity(true, ""), "اكتب السطر الأول أو اقفل الزرار.");
  assert.equal(validateActivity(false, ""), "");
  assert.equal(activityRecord(true, "x".repeat(300)).text.length, 140);
});

// ---- the guard: no surface may compute a price on its own ----
import fs from "node:fs";

const ROOT = new URL("../", import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8");
const SURFACES = ["src/main.js", "src/Hero.jsx", "src/Rail.jsx", "src/Band.jsx", "src/catalog/search.js", "src/catalog/price-view.js", "src/lib/order-message.js", "src/lib/shot-loaded.js", "src/lib/format.js", "src/lib/phone.js", "src/app/settings.js", "public/admin.js"];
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

test("guard: the site's price helpers only forward to the pricing module", () => {
  const src = read("src/catalog/price-view.js");
  assert.match(src, /function priceOf\(product\) \{\s*return productPrices\(product, getSettings\(\)\.campaigns\);\s*\}/);
  assert.match(src, /function hasOffer\(product\) \{\s*return priceOf\(product\)\.hasOffer;\s*\}/);
  assert.match(src, /function effectivePrice\(product\) \{\s*return priceOf\(product\)\.final;\s*\}/);
  assert.match(src, /function offerLabel\(product\) \{\s*return discountLabel\(product, getSettings\(\)\.campaigns\);\s*\}/);
  assert.equal(src.match(/function effectivePrice/g).length, 1, "only one definition of the final price");
});

test("guard: the admin imports the rules instead of keeping its own copy", () => {
  const admin = read("public/admin.js");
  assert.match(admin, /from "\.\/pricing\.js"/);
  for (const name of ["computeOffer", "applyCampaign", "clearCampaign", "repriceCampaignOffer", "resolveProducts"]) {
    assert.equal(new RegExp("function\\s+" + name + "\\b").test(admin), false, `admin.js defines its own ${name}`);
  }
});

test("guard: every surface file that shows a price imports the pricing module", () => {
  // the storefront shows prices in its pages, and they all go through the price view module
  for (const file of ["src/pages/Catalog.jsx", "src/pages/Product.jsx", "src/pages/Cart.jsx", "src/pages/Checkout.jsx"]) {
    assert.match(read(file), /price-view\.js|pricing\.js/, `${file} does not use the shared pricing module`);
  }
  assert.match(read("src/catalog/price-view.js"), /pricing\.js/, "the price view must forward to the pricing module");
  assert.match(read("public/admin.js"), /pricing\.js/, "public/admin.js does not use the shared pricing module");
});

test("guard: the site has no second copy of the campaign rules", () => {
  const src = read("src/main.js");
  assert.equal(/applyCampaign|clearCampaign|repriceCampaignOffer/.test(src), false);
  const banner = read("src/components/CampaignBanner.jsx");
  assert.match(banner, /bannerText\(/, "the banner figure must come from the module");
  assert.equal(/campaign\.title/.test(banner), false, "the banner never shows a typed title");
});

// ---- the schedule is a toggle: off by default, and off means no dates at all ----
const T = (h) => new Date("2026-12-10T" + h + ":00Z").getTime();

test("schedule: a campaign with no schedule is live and carries no dates", () => {
  const c = campaignRecord({ type: "percent", value: 10, scope: "all" });
  assert.equal("schedule" in c, false);
  assert.equal(scheduleOn(c), false);
  assert.equal(campaignLive(c), true);
  assert.equal(campaignLive(c, T("12:00")), true);
});

test("schedule: it only counts inside its own window", () => {
  const c = campaignRecord({ type: "percent", value: 10, scope: "all",
    schedule: { on: true, from: "2026-12-10T10:00", to: "2026-12-10T14:00" } });
  assert.deepEqual(c.schedule, { on: true, to: "2026-12-10T14:00", from: "2026-12-10T10:00" });
  const at = (h) => campaignLive(c, new Date("2026-12-10T" + h + ":00").getTime());
  assert.equal(at("09:59"), false, "not started yet");
  assert.equal(at("10:00"), true);
  assert.equal(at("13:59"), true);
  assert.equal(at("14:01"), false, "already ended");
});

test("schedule: a campaign outside its window discounts nothing and never reaches the banner", () => {
  const list = [campaignRecord({ id: "c1", type: "percent", value: 50, scope: "all",
    schedule: { on: true, from: "2026-12-11T10:00", to: "2026-12-11T14:00" } })];
  const products = [{ id: 1, cat: "A", price: 1000 }];
  const now = new Date("2026-12-10T10:00").getTime();       // the day before
  assert.equal(resolveProducts(products, list, now)[0].offer, undefined);
  assert.equal(bestRealPercent(resolveProducts(products, list, now), list), 0);
  assert.equal(bannerText(resolveProducts(products, list, now), list, now), "");
  // and on the day itself it does
  const later = new Date("2026-12-11T12:00").getTime();
  assert.equal(resolveProducts(products, list, later)[0].offer, 500);
  assert.equal(bannerText(resolveProducts(products, list, later), list, later), "خصومات تصل لحد 50٪");
});

test("schedule: he can pick any end date, and a start is optional", () => {
  // the shortcut only fills the date in; he may then set any date he likes
  const c = campaignRecord({ type: "percent", value: 10, scope: "all", schedule: { on: true, to: "2026-12-30T23:59" } });
  assert.deepEqual(c.schedule, { on: true, to: "2026-12-30T23:59" });
  assert.equal(campaignLive(c, new Date("2026-12-11T09:00").getTime()), true, "no start means it runs now");
  assert.equal(campaignLive(c, new Date("2026-12-31T00:01").getTime()), false);
  // an end date in the past is a campaign that is over, never one that runs forever
  assert.equal(campaignLive(campaignRecord({ type: "percent", value: 10, scope: "all", schedule: { on: true, to: "2026-12-01T00:00" } }), new Date("2026-12-11T09:00").getTime()), false);
});

test("schedule: switching it off clears the dates instead of leaving a hidden expiry", () => {
  const c = campaignRecord({ type: "percent", value: 10, scope: "all", schedule: { on: false, from: "2026-12-10T10:00", to: "2026-12-10T14:00" } });
  assert.equal("schedule" in c, false);
  assert.equal(campaignLive(c), true);
  const bad = validateCampaign({ type: "percent", value: 10, scope: "all", schedule: { on: true, from: "", to: "" } }, [], []);
  assert.ok(bad.length >= 1, "a date is required once the toggle is on");
  assert.deepEqual(validateCampaign({ type: "percent", value: 10, scope: "all", schedule: { on: true, to: "2026-12-30T23:59" } }, [], []), [], "a start is optional");
  assert.ok(validateCampaign({ type: "percent", value: 10, scope: "all", schedule: { on: true, from: "2026-12-10T14:00", to: "2026-12-10T10:00" } }, [], []).length);
});

test("duration presets: يدوي has no end, a preset sets the real end from the moment he starts", () => {
  const now = new Date("2026-12-10T21:00").getTime();
  assert.deepEqual(durationWindow("manual", now), { on: false });
  const one = durationWindow("1", now);
  assert.equal(one.on, true);
  assert.equal(Date.parse(one.to) - Date.parse(one.from), 24 * 60 * 60 * 1000);
  assert.equal(one.from, "2026-12-10T21:00");
  assert.equal(one.to, "2026-12-11T21:00");
  assert.equal(campaignRecord({ type: "percent", value: 10, scope: "all", schedule: one }).schedule.to, "2026-12-11T21:00");
  assert.equal(Date.parse(durationWindow("7", now).to) - now, 7 * 24 * 60 * 60 * 1000);
  // and the record built from it behaves: live now, dead after the end
  const c = campaignRecord({ type: "percent", value: 10, scope: "all", schedule: one });
  assert.equal(campaignLive(c, now + 1000), true);
  assert.equal(campaignLive(c, now + 25 * 60 * 60 * 1000), false);
});

test("a single-product campaign gets its own id, never the product's id", () => {
  const r = campaignRecord({ type: "percent", value: 10, scope: "product", id: 1 });
  assert.equal(r.productId, 1);
  assert.equal(typeof r.id, "string");
  assert.notEqual(r.id, 1);
  // and two campaigns on different products cannot collide
  const a = campaignRecord({ type: "percent", value: 10, scope: "product", id: 1 });
  const b = campaignRecord({ type: "percent", value: 10, scope: "product", id: 2 });
  assert.notEqual(a.id, b.id);
  // an older numeric id still matches when the site reads the offer back
  const old = { price: 1000, offer: 900, offerBy: "campaign", offerCampaign: 1 };
  assert.equal(productPrices(old, [{ id: 1, active: true, type: "percent", value: 10 }]).final, 900);
});

test("guard: every number the site prints is Latin", () => {
  const pct = discountLabel({ price: 1000, offer: 850, offerBy: "campaign", offerCampaign: "c" }, [{ id: "c", active: true, type: "percent", value: 15 }]);
  assert.equal(pct, "خصم 15٪");
  const money = discountLabel({ price: 1000, offer: 950, offerBy: "campaign", offerCampaign: "c" }, [{ id: "c", active: true, type: "fixed", value: 50 }]);
  assert.equal(money, "خصم 50 ج.م", "a fixed amount is money and prints Latin digits like every other number");
  assert.match(bannerText([{ price: 1000, offer: 850, offerBy: "campaign", offerCampaign: "c" }], [{ id: "c", active: true, type: "percent", value: 15 }]), /15٪$/);
  assert.equal(autoTitle({ type: "percent", value: 15, scope: "all" }), "خصم 15٪ على كل الموقع");
  // nothing these functions print may carry an Arabic-Indic digit, percentages or money
  const AR = /[\u0660-\u0669]/;
  for (const label of [
    pct,
    money,
    discountLabel({ price: 1200, offer: 1000 }, []),
    autoTitle({ type: "percent", value: 15, scope: "all" }),
    autoTitle({ type: "fixed", value: 50, scope: "category", category: CAT }),
    bannerText([{ price: 1000, offer: 850, offerBy: "campaign", offerCampaign: "c" }], [{ id: "c", active: true, type: "percent", value: 15 }]),
  ])
    assert.equal(AR.test(label), false, "Arabic-Indic digits came back: " + label);
});

// ---- offers: a named container over several lines, each resolved like a campaign ----
const CAT = "البروتينات";
const offerData = () => ({
  offers: [
    {
      id: "of1",
      name: "عرض رمضان",
      active: true,
      rules: [
        { id: "r1", active: true, title: "١٠٪ على البروتينات", scope: "category", category: CAT, type: "percent", value: 10 },
        { id: "r2", active: true, title: "٢٠٪ على ٣ منتجات", scope: "products", ids: [1, 2, 3], type: "percent", value: 20 },
        { id: "r3", active: true, title: "١٥٠ ج.م على كل الموقع", scope: "all", type: "fixed", value: 150 },
      ],
    },
  ],
  campaigns: [{ id: "c-site", active: true, title: "١٠٪ على كل الموقع", scope: "all", type: "percent", value: 10 }],
});

test("offers: a line resolves exactly like a campaign, and each product takes the biggest", () => {
  const d = offerData();
  const lines = linesOf(d);
  assert.equal(lines.length, 4, "three lines of the offer plus the standalone campaign");
  assert.equal(offersOf(d).length, 1);
  const products = [
    { id: 1, cat: CAT, price: 1000 },   // 20% line = 800 beats 150 off (850) and 10%
    { id: 5, cat: CAT, price: 1000 },   // not in the picked set: 150 off = 850 beats 10%
    { id: 9, cat: "غيرها", price: 1000 }, // outside the offer's category: 150 off = 850
    { id: 10, cat: "غيرها", price: 100 }, // 150 off 100 is nothing: 10% = 90
  ];
  const r = resolveProducts(products, lines);
  assert.equal(at(r, 1).offer, 800);
  assert.equal(at(r, 1).offerCampaign, "of1/r2");
  assert.equal(at(r, 5).offer, 850);
  assert.equal(at(r, 5).offerCampaign, "of1/r3");
  assert.equal(at(r, 9).offer, 850);
  assert.equal(at(r, 10).offer, 90);
  assert.equal(at(r, 10).offerCampaign, "c-site");
});

test("offers: switching one line off leaves the rest of the offer running", () => {
  const d = offerData();
  d.offers[0].rules[1].active = false;         // the 20% line
  const lines = linesOf(d);
  assert.equal(lines.length, 3);
  const products = [{ id: 1, cat: CAT, price: 1000 }, { id: 5, cat: CAT, price: 1000 }];
  const r = resolveProducts(products, lines);
  assert.equal(at(r, 1).offer, 850, "that product falls back to the 150 off, which is bigger than 10%");
  assert.equal(at(r, 1).offerCampaign, "of1/r3");
  assert.equal(at(r, 5).offer, 850);
});

test("offers: switching the whole offer off returns everything to the standalone campaign", () => {
  const d = offerData();
  d.offers[0].active = false;
  const lines = linesOf(d);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].id, "c-site");
  const products = [{ id: 1, cat: CAT, price: 1000 }, { id: 9, cat: "غيرها", price: 1000 }];
  const r = resolveProducts(products, lines);
  assert.equal(at(r, 1).offer, 900);
  assert.equal(at(r, 9).offer, 900);
  assert.equal(bannerText(r, lines), "خصومات تصل لحد 10٪");
});

test("offers: the banner speaks for the highest percentage line that actually reaches a product", () => {
  const d = offerData();
  const lines = linesOf(d);
  const products = [{ id: 1, cat: CAT, price: 1000 }, { id: 5, cat: CAT, price: 200 }, { id: 6, cat: CAT, price: 300 }];
  const r = resolveProducts(products, lines);
  assert.equal(at(r, 5).offer, 180, "150 off is skipped at 200, so the 10% line applies");
  assert.equal(at(r, 6).offer, 150, "at 300 the 150 off applies");
  assert.equal(bestRealPercent(r, lines), 50, "the 150 off 300 is the biggest real reduction");
  // the banner names the 20% line, the biggest percentage any card actually carries
  assert.equal(bannerText(r, lines), "خصومات تصل لحد 20٪");
});

test("offers: his pin still wins over every line of every offer", () => {
  const d = offerData();
  const lines = linesOf(d);
  const r = resolveProducts([{ id: 1, cat: CAT, price: 1000, offer: 950, handOffer: 950 }], lines);
  assert.equal(at(r, 1).offer, 950, "his own 950 stands even though the 20% line gives 800");
  assert.equal(at(r, 1).offerBy, undefined);
});

test("offers: a line with an end date that has passed does not resolve", () => {
  const d = offerData();
  d.offers[0].rules[2].schedule = { on: true, to: "2020-01-01T00:00" };
  const lines = linesOf(d);
  const r = resolveProducts([{ id: 9, cat: "غيرها", price: 1000 }], lines);
  assert.equal(at(r, 9).offer, 900, "the ended 150 off line is out, so the 10% campaign applies");
});

// ---- a fixed amount may never take half a product or more ----
test("fixed floor: 150 off applies from 300 up and skips anything cheaper", () => {
  assert.equal(fixedApplies(299, 150), false);
  assert.equal(fixedApplies(300, 150), true);
  assert.equal(fixedApplies(1000, 150), true);
  assert.equal(fixedApplies(100, 50), true, "exactly double is allowed");
  assert.equal(fixedApplies(99, 50), false);
  const lines = [{ id: "f", active: true, scope: "all", type: "fixed", value: 150 }];
  const r = resolveProducts([{ id: 1, cat: "A", price: 299 }, { id: 2, cat: "A", price: 300 }], lines);
  assert.equal(at(r, 1).offer, undefined, "299 is skipped entirely");
  assert.equal(at(r, 1).offerBy, undefined);
  assert.equal(at(r, 2).offer, 150);
});

test("fixed floor: a skipped product falls through to whatever else applies", () => {
  const lines = [
    { id: "f", active: true, scope: "all", type: "fixed", value: 150 },
    { id: "p", active: true, scope: "all", type: "percent", value: 10 },
  ];
  const r = resolveProducts([{ id: 1, cat: "A", price: 200 }], lines);
  assert.equal(at(r, 1).offer, 180, "the 10% line still applies to the cheap one");
  assert.equal(at(r, 1).offerCampaign, "p");
});

test("fixed floor: a fixed line can never take 50% or more, so the banner stays sane", () => {
  const lines = [{ id: "f", active: true, scope: "all", type: "fixed", value: 150 }];
  const products = [{ id: 1, cat: "A", price: 160 }, { id: 2, cat: "A", price: 300 }, { id: 3, cat: "A", price: 5000 }];
  const r = resolveProducts(products, lines);
  assert.equal(at(r, 1).offer, undefined);
  const pct = bestRealPercent(r, lines);
  assert.ok(pct <= 50, "the headline can never pass 50% from a fixed amount, got " + pct);
  assert.equal(pct, 50);
});

test("fixed floor: a percent line is untouched by the rule", () => {
  const lines = [{ id: "p", active: true, scope: "all", type: "percent", value: 90 }];
  const r = resolveProducts([{ id: 1, cat: "A", price: 10 }], lines);
  assert.equal(at(r, 1).offer, 1, "90% of 10 still applies");
});
