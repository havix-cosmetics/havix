// HAVIX pricing and discount rules. THE single source of truth.
//
// Model: `price` is the original price and is never changed by a discount.
// `offer` is the discounted price. A product whose offer was set by a campaign carries
// offerBy:"campaign"; an offer typed by hand on a product has no offerBy and is never
// touched by a campaign.
//
// Everything that shows or sends a price calls this file: the cards, the moving strip,
// the product page, sort, search, the cart, the checkout, the WhatsApp messages and the
// admin preview. Nothing else may do the arithmetic. `npm test` fails if any other file
// starts computing a price on its own (see test/pricing.test.mjs).

// ---- numbers as the site writes them ---------------------------------------
const AR = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
export function arDigits(value) {
  return String(value).replace(/[0-9]/g, (d) => AR[Number(d)]);
}
export function arMoney(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "";
  return arDigits(value.toLocaleString("en-US")) + " ج.م";
}

// ---- the one place a price is resolved --------------------------------------
export function campaignOn(campaign) {
  return !!(campaign && campaign.active === true);
}

// { base, final, offer, hasOffer, fromCampaign }
export function productPrices(product, campaign) {
  const base = product && typeof product.price === "number" ? product.price : null;
  const stored = product && typeof product.offer === "number" ? product.offer : null;
  const fromCampaign = !!(product && product.offerBy === "campaign");
  const usable =
    base != null &&
    stored != null &&
    stored > 0 &&
    stored < base &&
    (fromCampaign ? campaignOn(campaign) : true);
  return {
    base,
    final: usable ? stored : base,
    offer: usable ? stored : null,
    hasOffer: usable,
    fromCampaign: usable && fromCampaign,
  };
}

export function lineTotal(product, qty, campaign) {
  const final = productPrices(product, campaign).final;
  return (final ?? 0) * (Number(qty) || 0);
}

// { subtotal, before, saved } for the lines in the cart
export function cartTotals(lines, campaign) {
  let subtotal = 0;
  let before = 0;
  for (const line of lines || []) {
    if (!line || !line.product) continue;
    const qty = Number(line.qty) || 0;
    const p = productPrices(line.product, campaign);
    subtotal += (p.final ?? 0) * qty;
    before += (p.base ?? 0) * qty;
  }
  return { subtotal, before, saved: Math.max(0, before - subtotal) };
}

export function discountPercent(product, campaign) {
  const p = productPrices(product, campaign);
  return p.hasOffer ? Math.round((1 - p.offer / p.base) * 100) : 0;
}

// The badge text. A campaign that runs as a fixed amount reads «خصم ٥٠ ج.م»;
// a percentage campaign and any hand-typed offer read «خصم ٥٪».
export function discountLabel(product, campaign) {
  const p = productPrices(product, campaign);
  if (!p.hasOffer) return "";
  const c = campaign;
  if (p.fromCampaign && c && Number(c.value) > 0 && c.type) {
    return c.type === "fixed"
      ? "خصم " + arDigits(Number(c.value)) + " ج.م"
      : "خصم " + arDigits(Number(c.value)) + "٪";
  }
  return "خصم " + arDigits(discountPercent(product, campaign)) + "٪";
}

// ---- campaign arithmetic ----------------------------------------------------
export function computeOffer(price, type, value) {
  if (typeof price !== "number" || !(price > 0)) return null;
  const off = type === "percent" ? Math.round(price * (1 - value / 100)) : Math.round(price - value);
  return off > 0 && off < price ? off : null;
}

export function validateCampaign(c, categories = [], products = []) {
  const errors = [];
  if (!c || typeof c !== "object") return ["بيانات الخصم ناقصة"];
  if (!c.title || !String(c.title).trim()) errors.push("اكتب عنوان البانر");
  if (c.type !== "percent" && c.type !== "fixed") errors.push("اختار نوع الخصم");
  const v = Number(c.value);
  if (!Number.isFinite(v) || v <= 0) errors.push("قيمة الخصم لازم تكون أكبر من صفر");
  else if (c.type === "percent" && v > 90) errors.push("النسبة لازم تكون من ١ لـ ٩٠٪");
  if (c.scope === "category") {
    if (!categories.includes(c.category)) errors.push("اختار القسم");
  } else if (c.scope === "product") {
    const known = new Set(products.map((p) => p.id));
    if (!known.has(Number(c.id))) errors.push("اختار المنتج");
  } else if (c.scope === "products") {
    const known = new Set(products.map((p) => p.id));
    const ids = Array.isArray(c.ids) ? c.ids.filter((id) => known.has(id)) : [];
    if (ids.length === 0) errors.push("اختار منتج واحد على الأقل");
  } else if (c.scope !== "all") errors.push("اختار نطاق الخصم");
  return errors;
}

export function inScope(product, c) {
  if (c.scope === "all") return true;
  if (c.scope === "category") return product.cat === c.category;
  if (c.scope === "product") return product.id === Number(c.id);
  if (c.scope === "products") return Array.isArray(c.ids) && c.ids.includes(product.id);
  return false;
}

// Returns { products, changed, skipped }. `skipped` are in-scope products left alone
// (no price, or the discount would not lower it, or they carry a hand-typed offer).
export function applyCampaign(products, c) {
  let changed = 0;
  const skipped = [];
  const out = products.map((p) => {
    const next = { ...p };
    if (next.offerBy === "campaign") {
      next.offer = null;
      delete next.offerBy;
    }
    if (!inScope(next, c)) return next;
    if (next.offer != null) {
      skipped.push({ id: p.id, reason: "manual-offer" });
      return next;
    }
    const offer = computeOffer(next.price, c.type, Number(c.value));
    if (offer == null) {
      skipped.push({ id: p.id, reason: "no-effect" });
      return next;
    }
    next.offer = offer;
    next.offerBy = "campaign";
    changed++;
    return next;
  });
  return { products: out, changed, skipped };
}

// A campaign discount is a function of the product's own original price, so it is recalculated
// whenever that price changes. Hand-typed offers (no offerBy) are left alone.
export function repriceCampaignOffer(product, campaign) {
  if (!product || product.offerBy !== "campaign") return product;
  if (!campaign || product.price == null) return product;
  const offer = computeOffer(product.price, campaign.type, Number(campaign.value));
  if (offer == null) {
    const next = { ...product, offer: null };
    delete next.offerBy;
    return next;
  }
  return { ...product, offer };
}

export function clearCampaign(products) {
  return products.map((p) => {
    if (p.offerBy !== "campaign") return p;
    const next = { ...p, offer: null };
    delete next.offerBy;
    return next;
  });
}

// The record stored in products.json. The banner only needs title/text/active.
export function campaignRecord(c) {
  const rec = {
    active: true,
    title: String(c.title).trim(),
    text: String(c.text || "").trim(),
    scope: c.scope,
    type: c.type,
    value: Number(c.value),
  };
  if (c.scope === "category") rec.category = c.category;
  if (c.scope === "product") rec.id = Number(c.id);
  if (c.scope === "products") rec.ids = [...c.ids];
  return rec;
}

// Hero activity line ("last order ..."). Typed by hand in admin, shown verbatim. No data source.
export const ACTIVITY_MAX = 140;
export function activityRecord(on, text) {
  const t = String(text ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, ACTIVITY_MAX);
  return { on: on === true && t !== "", text: t };
}
export function validateActivity(on, text) {
  const t = String(text ?? "").trim();
  if (on && !t) return "اكتب السطر الأول أو اقفل الزرار.";
  if (t.length > ACTIVITY_MAX) return "السطر أطول من " + ACTIVITY_MAX + " حرف.";
  return "";
}
