// Discount rules shared by the admin page. Pure functions, no DOM, so they can be tested with node.
// Model: `price` is the base price and is never changed by a discount.
// `offer` is the discounted price. Products whose offer was set by a campaign carry
// offerBy:"campaign"; offers typed by hand on a product have no offerBy and are never touched
// by a campaign.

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
