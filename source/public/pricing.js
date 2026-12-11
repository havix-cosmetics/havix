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
// Latin digits everywhere: prices, percentages and fixed amounts print the way he reads a
// price tag.
export function arDigits(value) {
  return String(value);
}
export function arMoney(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "";
  return arDigits(value.toLocaleString("en-US")) + " ج.م";
}

// ---- the one place a price is resolved --------------------------------------
// A campaign runs until he stops it. The window is optional: when it is off there is no
// start and no end, and nothing is left behind to expire later.
export function scheduleOn(c) {
  const s = c && c.schedule;
  return !!(s && s.on === true && s.to);
}

// Is this campaign taking effect right now?
export function campaignLive(c, now) {
  if (!c || c.active !== true) return false;
  if (!scheduleOn(c)) return true;
  const t = now == null ? Date.now() : now;
  const from = Date.parse(c.schedule.from || "");
  const to = Date.parse(c.schedule.to);
  if (!Number.isFinite(to)) return true;
  return (Number.isFinite(from) ? t >= from : true) && t <= to;
}

// When a discount ends, written the way the admin can show it: Arabic words, Latin digits,
// and never a guess. `now` is passed in so a test can stand anywhere on the calendar.
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
export function scheduleStamp(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const d = new Date(t);
  const h24 = d.getHours();
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  const m = String(d.getMinutes()).padStart(2, "0");
  const half = h24 < 12 ? "ص" : "م";
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} · ${h}:${m} ${half}`;
}

// What the admin says about one discount's dates: running until a day, scheduled for one,
// or already finished. Empty when he never set a date.
export function scheduleLabel(c, now) {
  if (!scheduleOn(c)) return "";
  const to = Date.parse(c.schedule.to);
  if (!Number.isFinite(to)) return "";
  const from = Date.parse(c.schedule.from || "");
  const t = now == null ? Date.now() : now;
  if (t > to) return "خلص في " + scheduleStamp(c.schedule.to);
  if (Number.isFinite(from) && t < from) return "مجدول من " + scheduleStamp(c.schedule.from);
  return "شغال لحد " + scheduleStamp(c.schedule.to);
}

// «١ يوم / ٢ يوم / أسبوع / شهر» are turned into a real end time the moment he starts the
// campaign, so he sees the exact date and nothing is guessed. يدوي means no end at all.
export const DURATIONS = [["manual", "يدوي"], ["1", "١ يوم"], ["2", "٢ يوم"], ["7", "أسبوع"], ["30", "شهر"]];

export function durationWindow(days, now) {
  const d = Number(days);
  if (!d || !Number.isFinite(d) || d <= 0) return { on: false };
  const start = now == null ? Date.now() : now;
  const end = start + Math.round(d * 24 * 60 * 60 * 1000);
  const iso = (t) => {
    const x = new Date(t);
    const p = (n) => String(n).padStart(2, "0");
    return x.getFullYear() + "-" + p(x.getMonth() + 1) + "-" + p(x.getDate()) + "T" + p(x.getHours()) + ":" + p(x.getMinutes());
  };
  return { on: true, from: iso(start), to: iso(end) };
}

export function campaignOn(campaign, now) {
  const list = Array.isArray(campaign) ? campaign : campaign ? [campaign] : [];
  return list.some((c) => campaignLive(c, now));
}

// Several campaigns can run at once. `campaigns` is the list; older files carry a single
// `campaign` record, so everything reads through here.
export function campaignsOf(data) {
  if (!data || typeof data !== "object") return [];
  if (Array.isArray(data.campaigns)) return data.campaigns.filter((c) => c && typeof c === "object");
  return data.campaign && typeof data.campaign === "object" ? [data.campaign] : [];
}

// ---- offers: a named container holding several rules -------------------------
// An offer is only a label over lines. Each line keeps exactly what a campaign has: its own
// scope, type, value and optional dates. A line counts when the offer is on and the line is on.
export function offersOf(data) {
  if (!data || typeof data !== "object" || !Array.isArray(data.offers)) return [];
  return data.offers.filter((o) => o && typeof o === "object");
}

// Every line that can discount something right now: standalone campaigns first, then each rule
// of each offer that is switched on, flattened to the same shape. This is the list every price
// reader takes, so an offer line and a standalone campaign resolve through one path.
export function linesOf(data) {
  const out = [];
  for (const c of campaignsOf(data)) {
    out.push({ ...c, kind: "campaign" });
  }
  for (const o of offersOf(data)) {
    if (!o || o.active !== true) continue;
    for (const r of Array.isArray(o.rules) ? o.rules : []) {
      if (!r || r.active !== true) continue;
      out.push({
        ...r,
        id: String(o.id) + "/" + String(r.id),
        active: true,
        kind: "offer",
        offerId: o.id,
        offerName: o.name,
        lineName: r.title,
      });
    }
  }
  return out;
}

// The offer he typed on the product himself. A campaign never overwrites it; the bigger
// discount of the two is what the customer pays.
export function handOfferOf(product) {
  if (!product) return null;
  if (typeof product.handOffer === "number") return product.handOffer;
  if (product.offerBy === "campaign") return null;
  return typeof product.offer === "number" ? product.offer : null;
}

// The single best discount for one product across every running campaign.
// Returns { offer, campaign } or null.
// A fixed amount is only allowed to take less than half a product's price, so a cheap item can
// never be gutted by a line meant for the expensive ones: 150 off applies from 300 up.
export const FIXED_FLOOR_FACTOR = 2;

export function fixedApplies(price, value) {
  if (typeof price !== "number" || !(price > 0)) return false;
  const v = Number(value);
  if (!Number.isFinite(v) || v <= 0) return false;
  return price >= FIXED_FLOOR_FACTOR * v;
}

export function bestCampaignOffer(product, campaigns, now) {
  let best = null;
  for (const c of campaigns || []) {
    if (!campaignLive(c, now)) continue;
    if (!inScope(product, c)) continue;
    if (c.type === "fixed" && !fixedApplies(product.price, c.value)) continue;
    const offer = computeOffer(product.price, c.type, Number(c.value));
    if (offer == null) continue;
    if (best == null || offer < best.offer) best = { offer, campaign: c };
  }
  return best;
}

// Writes the resolved price onto the product: offer / offerBy / offerCampaign.
export function resolveProduct(product, campaigns, now) {
  const next = { ...product };
  const hand = handOfferOf(product);
  const best = bestCampaignOffer(product, campaigns, now);
  const usableHand =
    hand != null && typeof product.price === "number" && hand > 0 && hand < product.price ? hand : null;
  let offer = usableHand;
  let by = usableHand != null ? "hand" : undefined;
  let from = undefined;
  // A price he typed by hand is a pin: it wins over any campaign on that product, whether the
  // campaign would give more or less, because he set it deliberately. Clearing the pin puts the
  // product back under the campaigns. Campaigns only ever compete with each other.
  if (usableHand == null && best) {
    offer = best.offer;
    by = "campaign";
    from = best.campaign.id;
  }
  if (offer == null) {
    delete next.offer;
    delete next.offerBy;
    delete next.offerCampaign;
  } else {
    next.offer = offer;
    if (by === "hand") {
      delete next.offerBy;
      delete next.offerCampaign;
    } else {
      next.offerBy = "campaign";
      next.offerCampaign = from;
    }
  }
  return next;
}

export function resolveProducts(products, campaigns, now) {
  return (products || []).map((p) => resolveProduct(p, campaigns, now));
}

// The biggest real percentage any customer can get on a product they can actually buy.
// It is read off the resolved prices, so the banner can never promise more than the cards give.
export function bestRealPercent(products, campaigns, now) {
  let best = 0;
  for (const p of products || []) {
    const r = productPrices(p, campaigns, now);
    if (!r.hasOffer || typeof r.base !== "number" || !(r.base > 0)) continue;
    const pct = Math.round((1 - r.final / r.base) * 100);
    if (pct > best) best = pct;
  }
  return best;
}

// «خصومات تصل لحد ٥٠٪» — one figure, the highest real reduction in the catalogue.
export function bannerText(products, campaigns, now) {
  if (!campaignOn(campaigns, now)) return "";
  const list = Array.isArray(campaigns) ? campaigns : campaigns ? [campaigns] : [];
  // A percentage campaign promises its own number, and only while a product actually
  // carries that discount. Reading the figure back off the rounded prices used to overshoot
  // the typed cap on cheap items: a 15% campaign could print «تصل لحد 16٪» with every badge
  // on the page saying 15.
  let own = 0;
  for (const c of list) {
    if (!campaignLive(c, now)) continue;
    if (c.type === "percent" && Number(c.value) > own) own = Number(c.value);
  }
  if (own > 0) {
    const reached = (products || []).some((p) => {
      const r = productPrices(p, campaigns, now);
      if (!r.hasOffer || !r.fromCampaign) return false;
      const line = list.find((x) => x && String(x.id) === String(p.offerCampaign));
      return !!(line && line.type === "percent");
    });
    if (reached) return "خصومات تصل لحد " + String(Math.floor(own)) + "٪";
  }
  // A fixed-amount campaign has no percentage of its own, so the figure comes off the
  // resolved prices, rounded down so it never promises more than a card gives.
  const pct = Math.floor(bestRealPercent(products, campaigns, now));
  if (pct <= 0) return "";
  return "خصومات تصل لحد " + String(pct) + "٪";
}

// { base, final, offer, hasOffer, fromCampaign }
export function productPrices(product, campaign, now) {
  const base = product && typeof product.price === "number" ? product.price : null;
  const stored = product && typeof product.offer === "number" ? product.offer : null;
  const fromCampaign = !!(product && product.offerBy === "campaign");
  const list = Array.isArray(campaign) ? campaign : campaign ? [campaign] : [];
  const live = list.filter((c) => campaignLive(c, now));
  const stillRunning = product && product.offerCampaign != null
    ? live.some((c) => String(c.id) === String(product.offerCampaign))
    : live.length > 0;
  const usable =
    base != null &&
    stored != null &&
    stored > 0 &&
    stored < base &&
    (fromCampaign ? stillRunning : true);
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
  const list = Array.isArray(campaign) ? campaign : campaign ? [campaign] : [];
  const c = p.fromCampaign
    ? list.find((x) => x && String(x.id) === String(product.offerCampaign)) || list.find((x) => campaignLive(x))
    : null;
  if (p.fromCampaign && c && Number(c.value) > 0 && c.type) {
    return c.type === "fixed"
      ? "خصم " + arDigits(Number(c.value)) + " ج.م"
      : "خصم " + String(Number(c.value)) + "٪";
  }
  return "خصم " + String(discountPercent(product, campaign)) + "٪";
}

// ---- campaign arithmetic ----------------------------------------------------
export const MAX_PERCENT = 90;
export function computeOffer(price, type, value) {
  if (typeof price !== "number" || !(price > 0)) return null;
  const v = Number(value);
  if (!Number.isFinite(v) || v <= 0) return null;
  // the admin refuses anything above the cap, and the resolver refuses it too: a file edited by
  // hand must not be able to sell a product for a price the rules never allowed
  if (type === "percent" && v > MAX_PERCENT) return null;
  const off = type === "percent" ? Math.round(price * (1 - v / 100)) : Math.round(price - v);
  return off > 0 && off < price ? off : null;
}

// The first thing that stops a discount from working, in one plain sentence for the admin.
// The button stays disabled on its own; this says why, and it disappears the moment the value
// is usable again. Pure, so every case can be tested without a browser.
export function campaignProblem(form, now) {
  const f = form || {};
  const raw = String(f.value == null ? "" : f.value).trim();
  if (raw === "") return "اكتب قيمة الخصم الأول.";
  const v = Number(raw);
  if (!Number.isFinite(v)) return "قيمة الخصم لازم تكون رقم من غير حروف.";
  if (v <= 0) return "قيمة الخصم لازم تكون أكبر من صفر.";
  if (f.type === "percent" && v > MAX_PERCENT) return "النسبة لازم تكون من 1 لـ " + MAX_PERCENT + "٪.";
  const sch = f.schedule;
  if (sch && sch.on === true) {
    if (!sch.to) return "اختار تاريخ النهاية.";
    const to = Date.parse(sch.to);
    if (!Number.isFinite(to)) return "تاريخ النهاية مش مفهوم.";
    const from = sch.from ? Date.parse(sch.from) : NaN;
    if (Number.isFinite(from) && to <= from) return "تاريخ النهاية لازم يكون بعد تاريخ البداية.";
    const t = now == null ? Date.now() : now;
    if (to < t) return "تاريخ النهاية عدا خلاص. اختار تاريخ بعده.";
  }
  return "";
}

export function validateCampaign(c, categories = [], products = []) {
  const errors = [];
  if (!c || typeof c !== "object") return ["بيانات الخصم ناقصة"];
  if (c.type !== "percent" && c.type !== "fixed") errors.push("اختار نوع الخصم");
  const v = Number(c.value);
  if (!Number.isFinite(v) || v <= 0) errors.push("قيمة الخصم لازم تكون أكبر من صفر");
  else if (c.type === "percent" && v > MAX_PERCENT) errors.push("النسبة لازم تكون من 1 لـ " + MAX_PERCENT + "٪");
  const sch = c.schedule;
  if (sch && sch.on === true) {
    const from = Date.parse(sch.from || "");
    const to = Date.parse(sch.to || "");
    if (!Number.isFinite(to)) errors.push("اختار تاريخ نهاية الخصم");
    if (sch.from && !Number.isFinite(from)) errors.push("تاريخ البداية مش مفهوم");
    if (Number.isFinite(from) && Number.isFinite(to) && to <= from) errors.push("النهاية لازم تكون بعد البداية");
  }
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
  if (c.scope === "product") return product.id === Number(c.productId != null ? c.productId : c.id);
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
    id: typeof c.id === "string" && c.id ? c.id : nextCampaignId(c),
    active: true,
    title: String(c.title || "").trim() || autoTitle(c),
    scope: c.scope,
    type: c.type,
    value: Number(c.value),
  };
  if (c.scope === "category") rec.category = c.category;
  if (c.scope === "product") rec.productId = Number(c.id);
  if (c.scope === "products") rec.ids = [...c.ids];
  // no window means no dates at all, so nothing can expire later behind his back
  if (c.schedule && c.schedule.on === true && c.schedule.to) {
    rec.schedule = { on: true, to: String(c.schedule.to) };
    if (c.schedule.from) rec.schedule.from = String(c.schedule.from);
  } else {
    delete rec.schedule;
  }
  return rec;
}

// A readable label when he does not type one: «خصم ١٠٪ على قسم كامل».
export function autoTitle(c) {
  const v = Number(c.value) || 0;
  const amount = c.type === "fixed" ? arDigits(v) + " ج.م" : String(v) + "٪";
  const where =
    c.scope === "category" ? String(c.category || "قسم")
      : c.scope === "product" ? "منتج واحد"
        : c.scope === "products" ? (Array.isArray(c.ids) ? arDigits(c.ids.length) + " منتجات" : "منتجات محددة")
          : "كل الموقع";
  return "خصم " + amount + " على " + where;
}

// A stable id for a campaign record so products can point at the one that won.
let campaignSeq = 0;
function nextCampaignId(c) {
  campaignSeq += 1;
  return "c" + Date.now().toString(36) + campaignSeq.toString(36) + String(Math.round(Number(c.value) || 0));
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
