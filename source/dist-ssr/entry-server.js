import * as _ from "react";
import { useRef, useEffect, cloneElement, useState, useCallback } from "react";
import * as u from "react/jsx-runtime";
import { jsx, jsxs } from "react/jsx-runtime";
import { renderToString } from "react-dom/server";
import { createRoot } from "react-dom/client";
const hl = "/assets/havix-emblem-D0NPqVTv.webp";
const emblemSmall = hl.replace(/havix-emblem[^/]*\.webp$/, "emblem-128.webp");
const fmt = (n) => n.toLocaleString("en-US");
function fromPrice(products) {
  const list = products.filter((p) => p.cat === "البروتينات" && p.size === "1 لتر").map((p) => p.offer != null && p.offer < p.price ? p.offer : p.price).filter((n) => typeof n === "number");
  return list.length ? Math.min(...list) : null;
}
function Hero({ waHref, products = [], sections = 0, activity = null }) {
  const from = fromPrice(products);
  const count = products.length;
  return /* @__PURE__ */ jsx("section", { className: "hvA2", "aria-labelledby": "hv-hero-title", children: /* @__PURE__ */ jsxs("div", { className: "hvA2-in", children: [
    /* @__PURE__ */ jsx(
      "img",
      {
        className: "hvA2-emblem",
        src: hl,
        srcSet: `${emblemSmall} 128w, ${hl} 320w`,
        sizes: "108px",
        alt: "HAVIX",
        width: "96",
        height: "96",
        onError: (e) => {
          const el = e.currentTarget;
          if (!el.dataset.emblemFallback) {
            el.dataset.emblemFallback = "1";
            el.src = hl;
          }
        }
      }
    ),
    /* @__PURE__ */ jsxs("p", { className: "hvA2-kicker", children: [
      /* @__PURE__ */ jsx("span", { dir: "ltr", children: "HAVIX" }),
      " ",
      /* @__PURE__ */ jsx("i", { "aria-hidden": "true", children: "·" }),
      " كتالوج 2026"
    ] }),
    /* @__PURE__ */ jsxs("h1", { className: "hvA2-title", id: "hv-hero-title", children: [
      "بروتينات وأجهزة",
      /* @__PURE__ */ jsx("em", { children: "ومستلزمات صالونات" })
    ] }),
    from != null && /* @__PURE__ */ jsxs("div", { className: "hvA2-offer", children: [
      /* @__PURE__ */ jsxs("b", { children: [
        "من ",
        fmt(from),
        " ج.م"
      ] }),
      /* @__PURE__ */ jsx("span", { children: "للبروتين 1 لتر" })
    ] }),
    /* @__PURE__ */ jsxs("p", { className: "hvA2-sub", children: [
      fmt(count),
      " منتج في ",
      fmt(sections),
      " قسم، بسعر واضح على كل منتج. تختار، تحط في السلة، وتطلب على واتساب. توصيل لكل محافظات مصر."
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "hvA2-cta", children: [
      /* @__PURE__ */ jsx("a", { className: "hvA2-btn", href: waHref, target: "_blank", rel: "noreferrer", children: "اطلب على واتساب" }),
      /* @__PURE__ */ jsx("a", { className: "hvA2-link", href: "#products", children: "تصفح الكتالوج" })
    ] }),
    activity && /* @__PURE__ */ jsxs("p", { className: "hvA2-activity", role: "status", dir: "auto", children: [
      /* @__PURE__ */ jsx("i", { "aria-hidden": "true" }),
      activity
    ] }),
    /* @__PURE__ */ jsxs("ul", { className: "hvA2-stats", children: [
      /* @__PURE__ */ jsxs("li", { children: [
        /* @__PURE__ */ jsx("b", { children: fmt(count) }),
        /* @__PURE__ */ jsx("span", { children: "منتج" })
      ] }),
      /* @__PURE__ */ jsxs("li", { children: [
        /* @__PURE__ */ jsx("b", { children: fmt(sections) }),
        /* @__PURE__ */ jsx("span", { children: "قسم" })
      ] }),
      /* @__PURE__ */ jsxs("li", { children: [
        /* @__PURE__ */ jsx("b", { children: "27" }),
        /* @__PURE__ */ jsx("span", { children: "محافظة" })
      ] }),
      /* @__PURE__ */ jsxs("li", { children: [
        /* @__PURE__ */ jsx("b", { children: "1 دقيقة" }),
        /* @__PURE__ */ jsx("span", { children: "للطلب" })
      ] })
    ] })
  ] }) });
}
const TOKENS = {
  "havix-cosmetics.vercel.app": "51beafc23b834eca9b2b49d3754481b4"
};
function initAnalytics() {
  const token = TOKENS[location.hostname];
  if (!token || document.querySelector("script[data-cf-beacon]")) return;
  const s = document.createElement("script");
  s.defer = true;
  s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.setAttribute("data-cf-beacon", JSON.stringify({ token }));
  document.head.appendChild(s);
}
let current = {
  products: [],
  categories: [],
  whatsapp: "201555036015",
  currency: "EGP",
  campaigns: [],
  featured: [],
  featuredOn: true,
  catalogFeatured: [],
  activity: null
};
function getSettings() {
  return current;
}
function setSettings(next) {
  current = next;
}
function ce(e) {
  return String(e);
}
function Vn(e) {
  return ce(e.toLocaleString("en-US"));
}
function Te(e) {
  return Vn(e) + " ج.م";
}
function arDigits(value) {
  return String(value);
}
function scheduleOn(c) {
  const s = c && c.schedule;
  return !!(s && s.on === true && s.to);
}
function campaignLive(c, now) {
  if (!c || c.active !== true) return false;
  if (!scheduleOn(c)) return true;
  const t = Date.now();
  const from = Date.parse(c.schedule.from || "");
  const to = Date.parse(c.schedule.to);
  if (!Number.isFinite(to)) return true;
  return (Number.isFinite(from) ? t >= from : true) && t <= to;
}
function campaignOn(campaign, now) {
  const list = Array.isArray(campaign) ? campaign : campaign ? [campaign] : [];
  return list.some((c) => campaignLive(c));
}
function campaignsOf(data) {
  if (!data || typeof data !== "object") return [];
  if (Array.isArray(data.campaigns)) return data.campaigns.filter((c) => c && typeof c === "object");
  return data.campaign && typeof data.campaign === "object" ? [data.campaign] : [];
}
function offersOf(data) {
  if (!data || typeof data !== "object" || !Array.isArray(data.offers)) return [];
  return data.offers.filter((o) => o && typeof o === "object");
}
function linesOf(data) {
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
        lineName: r.title
      });
    }
  }
  return out;
}
function bestRealPercent(products, campaigns, now) {
  let best = 0;
  for (const p of products || []) {
    const r = productPrices(p, campaigns);
    if (!r.hasOffer || typeof r.base !== "number" || !(r.base > 0)) continue;
    const pct = Math.round((1 - r.final / r.base) * 100);
    if (pct > best) best = pct;
  }
  return best;
}
function bannerText(products, campaigns, now) {
  if (!campaignOn(campaigns)) return "";
  const list = Array.isArray(campaigns) ? campaigns : campaigns ? [campaigns] : [];
  let own = 0;
  for (const c of list) {
    if (!campaignLive(c)) continue;
    if (c.type === "percent" && Number(c.value) > own) own = Number(c.value);
  }
  if (own > 0) {
    const reached = (products || []).some((p) => {
      const r = productPrices(p, campaigns);
      if (!r.hasOffer || !r.fromCampaign) return false;
      const line = list.find((x) => x && String(x.id) === String(p.offerCampaign));
      return !!(line && line.type === "percent");
    });
    if (reached) return "خصومات تصل لحد " + String(Math.floor(own)) + "٪";
  }
  const pct = Math.floor(bestRealPercent(products, campaigns));
  if (pct <= 0) return "";
  return "خصومات تصل لحد " + String(pct) + "٪";
}
function productPrices(product, campaign, now) {
  const base = product && typeof product.price === "number" ? product.price : null;
  const stored = product && typeof product.offer === "number" ? product.offer : null;
  const fromCampaign = !!(product && product.offerBy === "campaign");
  const list = Array.isArray(campaign) ? campaign : campaign ? [campaign] : [];
  const live = list.filter((c) => campaignLive(c));
  const stillRunning = product && product.offerCampaign != null ? live.some((c) => String(c.id) === String(product.offerCampaign)) : live.length > 0;
  const usable = base != null && stored != null && stored > 0 && stored < base && (fromCampaign ? stillRunning : true);
  return {
    base,
    final: usable ? stored : base,
    offer: usable ? stored : null,
    hasOffer: usable,
    fromCampaign: usable && fromCampaign
  };
}
function lineTotal(product, qty, campaign) {
  const final = productPrices(product, campaign).final;
  return (final ?? 0) * (Number(qty) || 0);
}
function cartTotals(lines, campaign) {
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
function discountPercent(product, campaign) {
  const p = productPrices(product, campaign);
  return p.hasOffer ? Math.round((1 - p.offer / p.base) * 100) : 0;
}
function discountLabel(product, campaign) {
  const p = productPrices(product, campaign);
  if (!p.hasOffer) return "";
  const list = Array.isArray(campaign) ? campaign : campaign ? [campaign] : [];
  const c = p.fromCampaign ? list.find((x) => x && String(x.id) === String(product.offerCampaign)) || list.find((x) => campaignLive(x)) : null;
  if (p.fromCampaign && c && Number(c.value) > 0 && c.type) {
    return c.type === "fixed" ? "خصم " + arDigits(Number(c.value)) + " ج.م" : "خصم " + String(Number(c.value)) + "٪";
  }
  return "خصم " + String(discountPercent(product, campaign)) + "٪";
}
function toLatinDigits(value) {
  return String(value == null ? "" : value).replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 1632)).replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 1776));
}
function sanitizeTypedPhone(value) {
  const s = toLatinDigits(value);
  const plus = s.trimStart().startsWith("+");
  const digits = s.replace(/\D/g, "").slice(0, 15);
  return (plus ? "+" : "") + digits;
}
function phoneDigits(value) {
  return toLatinDigits(value).replace(/\D/g, "");
}
function normalizePhone(value) {
  const plus = String(value == null ? "" : value).trimStart().startsWith("+");
  return (plus ? "+" : "") + phoneDigits(value);
}
const priceOf$1 = (p) => productPrices(p, getSettings().campaigns);
const effectivePrice$1 = (p) => priceOf$1(p).final;
const hasOffer$1 = (p) => priceOf$1(p).hasOffer;
function waNumber() {
  return getSettings().whatsapp;
}
function orderRow(p, qty) {
  const size = p.size ? " (" + p.size + ")" : "", price = effectivePrice$1(p);
  if (typeof price !== "number")
    return "• " + p.name + size + " — السعر بالاستفسار";
  const note = hasOffer$1(p) ? " (بدل " + Te(p.price) + ")" : "";
  return "• " + p.name + size + " — " + ce(String(qty)) + " × " + Te(price) + note + " = " + Te(lineTotal(p, qty, getSettings().campaigns));
}
const GREETING_TEXT = "أهلاً HAVIX، عايز أعرف تفاصيل المنتجات والتوصيل";
function priceUnknown(lines) {
  return (lines || []).some((l) => l && l.product && effectivePrice$1(l.product) === null);
}
function orderText(rows, subtotal, unknown) {
  if (!rows || rows.length === 0) return GREETING_TEXT;
  return "أهلاً HAVIX، عايز أطلب:\n" + rows.join("\n") + "\n\nإجمالي المنتجات: " + (unknown ? "السعر على واتساب" : Te(subtotal));
}
function withCode(text, code) {
  if (!code) return text;
  const lines = String(text).split("\n");
  const at = lines[0] && /طلب جديد/.test(lines[0]) ? 1 : 0;
  lines.splice(at, 0, "كود الطلب: " + code);
  return lines.join("\n");
}
function waText(text) {
  return "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(text);
}
function productOrderText(p) {
  const price = effectivePrice$1(p), size = p.size ? " (" + p.size + ")" : "";
  return waText(
    typeof price === "number" ? orderText([orderRow(p, 1)], price) : "أهلاً HAVIX، عايز أستفسر عن سعر " + p.name + size
  );
}
function checkoutMessage(e, t, n) {
  const r = ["طلب جديد من HAVIX", ""];
  return e.forEach((l, i) => {
    const s = l.product.size ? " (" + l.product.size + ")" : "", price = effectivePrice$1(l.product);
    r.push(
      ce(String(i + 1)) + ". " + l.product.name + s + " — " + ce(String(l.qty)) + " × " + (typeof price === "number" ? Te(price) + (hasOffer$1(l.product) ? " (بدل " + Te(l.product.price) + ")" : "") + " = " + Te(l.total) : "السعر على واتساب")
    );
  }), r.push("", "إجمالي المنتجات: " + (e.some((l) => effectivePrice$1(l.product) === null) ? "السعر على واتساب" : Te(n))), r.push("التوصيل: يتأكد معاكم حسب المحافظة"), r.push("", "الاسم: " + t.name.trim()), r.push("الموبايل: " + normalizePhone(t.phone)), r.push("المحافظة: " + t.governorate), r.push("العنوان: " + t.address.trim()), t.notes.trim() && r.push("ملاحظات: " + t.notes.trim()), r.join(`
`);
}
function cartOrderText(lines, subtotal) {
  return orderText(
    (lines || []).map((line) => orderRow(line.product, line.qty)),
    subtotal,
    priceUnknown(lines)
  );
}
function cartWaHref(cart) {
  return waText(cartOrderText(cart.lines, cart.subtotal));
}
const SUMMARY_LINE_LIMIT = 15;
function isBigCart(lines) {
  return Array.isArray(lines) && lines.length > SUMMARY_LINE_LIMIT;
}
function summaryMessage(lines, form, subtotal) {
  const count = lines.reduce((n, l) => n + l.qty, 0);
  return [
    "طلب جديد من HAVIX",
    "",
    "الطلب فيه " + ce(String(lines.length)) + " منتج و" + ce(String(count)) + " قطعة.",
    "إجمالي المنتجات: " + Te(subtotal),
    "التفاصيل كاملة عندنا في السجل.",
    "",
    "الاسم: " + form.name.trim(),
    "الموبايل: " + normalizePhone(form.phone),
    "المحافظة: " + form.governorate,
    "العنوان: " + form.address.trim(),
    form.notes.trim() ? "ملاحظات: " + form.notes.trim() : ""
  ].filter(Boolean).join("\n");
}
function normalizeCampaign(c) {
  if (!c || c.active !== true) return null;
  const title = typeof c.title === "string" ? c.title.trim() : "";
  const v = Number(c.value);
  const scope = ["product", "products", "category", "all"].includes(c.scope) ? c.scope : "all";
  const out = {
    id: c.id != null ? String(c.id) : void 0,
    active: true,
    title,
    type: c.type === "fixed" || c.type === "percent" ? c.type : "",
    value: Number.isFinite(v) && v > 0 ? v : 0,
    scope
  };
  if (scope === "category" && typeof c.category === "string") out.category = c.category;
  if (scope === "products" && Array.isArray(c.ids)) out.ids = c.ids.map(Number).filter((n) => Number.isFinite(n));
  if (scope === "product" && Number.isFinite(Number(c.productId))) out.productId = Number(c.productId);
  if (c.schedule && c.schedule.on === true && c.schedule.to) {
    out.schedule = { on: true, to: String(c.schedule.to) };
    if (c.schedule.from) out.schedule.from = String(c.schedule.from);
  }
  return out;
}
function normalizeActivity(a) {
  if (!a || a.on !== true || typeof a.text !== "string") return null;
  const text = a.text.trim();
  return text ? text : null;
}
function productById(e) {
  return getSettings().products.find((t) => t.id === e);
}
function categoryCounts(e) {
  const t = /* @__PURE__ */ new Map();
  return e.forEach((n) => t.set(n.cat, (t.get(n.cat) ?? 0) + 1)), t;
}
function normalizeCatalog(raw, resolveUrl) {
  const t = raw ?? {}, r = (Array.isArray(t.products) ? t.products : []).map((i) => i).filter((i) => i && typeof i.id == "number" && typeof i.name == "string").map((i) => ({
    ...i,
    price: typeof i.price == "number" ? i.price : null,
    offer: typeof i.offer == "number" ? i.offer : null,
    img: resolveUrl(i.img),
    thumb: resolveUrl(i.thumb || i.img)
  })), l = Array.isArray(t.categories) && t.categories.length > 0 ? t.categories : Array.from(new Set(r.map((i) => i.cat))), cmp = linesOf(t).filter((c) => normalizeCampaign(c)).map((c) => normalizeCampaign(c)), pr = cmp.some((c) => campaignLive(c)) ? r : r.map((i) => i.offerBy === "campaign" ? { ...i, offer: null } : i);
  return {
    products: pr,
    categories: l,
    whatsapp: typeof t.whatsapp == "string" ? t.whatsapp : "201555036015",
    currency: typeof t.currency == "string" ? t.currency : "EGP",
    campaigns: cmp,
    featured: Array.isArray(t.featured) ? t.featured.filter((id) => typeof id == "number") : [],
    featuredOn: t.featuredOn !== false,
    // the featured grid inside /catalog: his own picks, in his order, any number
    catalogFeatured: Array.isArray(t.catalogFeatured) ? t.catalogFeatured.filter((id) => typeof id == "number") : [],
    activity: normalizeActivity(t.activity)
  };
}
async function loadCatalog(resolveUrl) {
  if (typeof window !== "undefined" && window.__HV_CATALOG__) {
    setSettings(normalizeCatalog(window.__HV_CATALOG__, resolveUrl));
    return getSettings();
  }
  try {
    const e = new URL(resolveUrl("products.json"), document.baseURI).href, t = await fetch(e, { cache: "no-cache" });
    if (!t.ok) throw new Error("products.json " + t.status);
    setSettings(normalizeCatalog(await t.json(), resolveUrl));
  } catch (error) {
    throw error;
  }
  return getSettings();
}
function pruneCart(lines, products) {
  if (!Array.isArray(lines) || lines.length === 0) return lines;
  if (!Array.isArray(products) || products.length === 0) return lines;
  const known = new Set(products.map((p) => p && typeof p.id === "number" ? p.id : null));
  const kept = lines.filter((line) => line && known.has(line.id));
  return kept.length === lines.length ? lines : kept;
}
const STORAGE_KEY = "havix-cart-v1";
const MAX_QTY = 20;
function sanitizeCart(t) {
  return Array.isArray(t) ? t.filter((n) => !!n && typeof n.id == "number" && typeof n.qty == "number").map((n) => ({
    id: n.id,
    qty: Math.min(MAX_QTY, Math.max(1, Math.round(n.qty)))
  })) : [];
}
function readCart() {
  try {
    const e = localStorage.getItem(STORAGE_KEY);
    return e ? sanitizeCart(JSON.parse(e)) : [];
  } catch {
    return [];
  }
}
function useCart(catalogReady) {
  const [e, t] = _.useState(readCart);
  _.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(e));
    } catch {
    }
  }, [e]);
  _.useEffect(() => {
    if (!catalogReady) return;
    const products = getSettings().products;
    t((prev) => pruneCart(prev, products));
  }, [catalogReady]);
  _.useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) t(readCart());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const [added, setAdded] = _.useState(null);
  const n = _.useCallback((c, v = 1) => {
    setAdded({ id: c, nonce: Date.now() + Math.random() });
    t(
      (h) => h.find((y) => y.id === c) ? h.map(
        (y) => y.id === c ? { ...y, qty: Math.min(MAX_QTY, y.qty + v) } : y
      ) : [...h, { id: c, qty: Math.min(MAX_QTY, v) }]
    );
  }, []), r = _.useCallback((c, v) => {
    t(
      (h) => v <= 0 ? h.filter((m) => m.id !== c) : h.map((m) => m.id === c ? { ...m, qty: Math.min(MAX_QTY, v) } : m)
    );
  }, []), l = _.useCallback((c) => {
    t((v) => v.filter((h) => h.id !== c));
  }, []), i = _.useCallback(() => t([]), []), restore = _.useCallback((lines) => t(sanitizeCart(lines)), []), s = _.useMemo(
    () => e.map((c) => {
      const v = productById(c.id);
      return v ? { ...c, product: v, total: lineTotal(v, c.qty, getSettings().campaigns) } : null;
    }).filter((c) => !!c),
    // re-resolve lines once products.json has loaded (fixes empty cart after reload)
    [e, catalogReady]
  ), o = s.reduce((c, v) => c + v.qty, 0), totals = cartTotals(s, getSettings().campaigns), a = totals.subtotal, b4 = totals.before;
  return {
    lines: s,
    unknownPrice: priceUnknown(s),
    count: o,
    subtotal: a,
    before: b4,
    saved: Math.max(0, b4 - a),
    add: n,
    added,
    dismissAdded: () => setAdded(null),
    setQty: r,
    remove: l,
    clear: i,
    restore
  };
}
function priceOf(product) {
  return productPrices(product, getSettings().campaigns);
}
function hasOffer(product) {
  return priceOf(product).hasOffer;
}
function stockOf(product) {
  const v = String(product && product.stock || "").trim();
  if (v === "خلص") return "out";
  if (v === "آخر قطعة") return "last";
  return "in";
}
function effectivePrice(product) {
  return priceOf(product).final;
}
function offerLabel(product) {
  return discountLabel(product, getSettings().campaigns);
}
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
function categorySlug(name) {
  return String(name == null ? "" : name).replace(MARKS, "").normalize("NFC").trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
}
function categoryPath(name) {
  return "/c/" + encodeURI(categorySlug(name));
}
function resolveCategory(slug, categories) {
  const want = String(slug == null ? "" : slug);
  const list = Array.isArray(categories) ? categories : [];
  return list.find((c) => c === want) || list.find((c) => categorySlug(c) === want) || want;
}
const CATEGORY_COPY = {
  البروتينات: "بروتين علاجي للشعر بتركيز الصالونات، للاستخدام في البيت أو في الصالون.",
  "مجموعة العناية-نص لتر": "مجموعة عناية بالشعر بحجم نص لتر، مناسبة للتجربة أو للسفر.",
  "مجموعة العناية-لتر": "مجموعة عناية كاملة بحجم لتر.",
  الترميمات: "تركيبة ترميم للشعر التالف والمتقصف.",
  المكاوي: "مكواة شعر احترافية.",
  استشوارات: "استشوار شعر احترافي.",
  "شفرات الديرما بلانينج": "شفرات ديرما بلانينج.",
  "الباديكير ومستلزماته": "مستلزمات باديكير.",
  الامبولات: "امبولات عناية مركزة.",
  "التساقط والانبات": "منتجات للتساقط والإنبات.",
  "كلارفينج وديتوكس القشرة": "منتجات كلارفينج وديتوكس للقشرة.",
  البشرة: "منتجات عناية بالبشرة.",
  "الصبغات ومستلزماتها": "صبغات ومستلزمات صباغة.",
  الاجهزة: "جهاز من أجهزة الصالونات.",
  "ترابيزة الاجهزة والتربوهات": "ترابيزة أجهزة وتربوهات للصالون.",
  "الكراسي والشيزلونج": "كرسي وشيزلونج للصالون.",
  "كرسي مصري لوكس": "كرسي مصري لوكس.",
  الرفايع: "من رفايع الصالون."
};
function categoryCopy(cat) {
  return CATEGORY_COPY[cat] ?? "من كتالوج HAVIX.";
}
function categoryTitle(cat) {
  return cat + " | HAVIX";
}
function categoryDescription(cat, count) {
  const n = Number(count) || 0;
  return "HAVIX — " + cat + ": " + categoryCopy(cat) + (n > 0 ? " " + productCountLabel(n) + " في القسم" : "") + " بسعر واضح، وتوصيل لكل محافظات مصر والطلب على واتساب.";
}
function productCountLabel(n) {
  const c = Number(n) || 0;
  if (c === 1) return "منتج واحد";
  if (c === 2) return "منتجان";
  if (c >= 3 && c <= 10) return c + " منتجات";
  return c + " منتج";
}
const HOME_HEAD = {
  title: "HAVIX | بروتينات وأجهزة ومستلزمات الصالونات",
  // the count comes from the catalog, so it cannot go stale when he adds or removes products
  desc: (n) => n > 0 ? "HAVIX: بروتينات علاجية للشعر، أجهزة، مستلزمات صالونات ومجموعات عناية. " + ce(String(n)) + " منتج بسعر واضح، وتوصيل لكل محافظات مصر، والطلب على واتساب." : "HAVIX: بروتينات علاجية للشعر، أجهزة، مستلزمات صالونات ومجموعات عناية. أسعار واضحة على كل منتج، وتوصيل لكل محافظات مصر، والطلب على واتساب."
};
function pageOrigin() {
  const link = document.head.querySelector('link[rel="canonical"]');
  try {
    if (link && link.href) return new URL(link.href).origin;
  } catch (e) {
  }
  return window.location.origin;
}
function putMeta(selector, create, attr, value) {
  let el = document.head.querySelector(selector);
  if (!value) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}
function setLd(type, obj) {
  const scripts = [...document.head.querySelectorAll('script[type="application/ld+json"]')];
  let found = null;
  for (const s of scripts) {
    let j = null;
    try {
      j = JSON.parse(s.textContent);
    } catch (e) {
      continue;
    }
    if (j && j["@type"] === type) {
      found = s;
      break;
    }
  }
  if (!obj) {
    if (found) found.remove();
    return;
  }
  if (!found) {
    found = document.createElement("script");
    found.type = "application/ld+json";
    document.head.appendChild(found);
  }
  found.textContent = JSON.stringify(obj);
}
function applyHead(route, product) {
  const origin = pageOrigin();
  const meta = () => document.createElement("meta");
  const isProduct = route.name === "product" && product;
  let title = HOME_HEAD.title, desc = HOME_HEAD.desc((getSettings().products || []).length), url = origin + "/", img = origin + "/og/havix-2026.jpg", robots = "index,follow";
  if (isProduct) {
    const size = product.size ? " " + product.size : "";
    const price = effectivePrice(product);
    title = product.name + size + " | HAVIX";
    desc = "HAVIX — " + product.name + (product.size ? "، " + product.size : "") + ". " + product.cat + "." + (price != null ? " السعر " + Vn(price) + " جنيه." : "") + " توصيل لكل محافظات مصر والطلب على واتساب.";
    url = origin + "/p/" + product.id;
    img = origin + "/" + String(product.img || "").replace(/^https?:\/\/[^/]+/, "").replace(/^\/+/, "");
  } else if (route.name === "category") {
    const cat = resolveCategory(route.cat, getSettings().categories);
    const count = (getSettings().products || []).filter((x) => x.cat === cat).length;
    title = categoryTitle(cat);
    desc = categoryDescription(cat, count);
    url = origin + categoryPath(cat);
  } else if (route.name === "missing" || route.name === "product") {
    title = "الصفحة مش موجودة | HAVIX";
    desc = "الصفحة اللي بتدور عليها مش موجودة في HAVIX. كل المنتجات على الصفحة الرئيسية.";
    robots = "noindex,follow";
  } else if (route.name === "cart") {
    title = "السلة | HAVIX";
    desc = "سلة الطلب في HAVIX: راجع القطع، وكمّل الطلب على واتساب.";
    robots = "noindex,follow";
  } else if (route.name === "checkout") {
    title = "إتمام الطلب | HAVIX";
    desc = "إتمام الطلب في HAVIX على واتساب: اكتب اسمك ورقم موبايلك وعنوانك، ونتأكد معاك من الطلب والتوصيل.";
    robots = "noindex,follow";
  }
  document.title = title;
  putMeta('meta[name="description"]', meta, "content", desc);
  putMeta('meta[name="robots"]', meta, "content", robots);
  putMeta('link[rel="canonical"]', () => document.createElement("link"), "href", url);
  putMeta('meta[property="og:title"]', meta, "content", title);
  putMeta('meta[property="og:description"]', meta, "content", desc);
  putMeta('meta[property="og:url"]', meta, "content", url);
  putMeta('meta[property="og:image"]', meta, "content", img);
  putMeta('meta[property="og:image:width"]', meta, "content", isProduct ? "" : "1200");
  putMeta('meta[property="og:image:height"]', meta, "content", isProduct ? "" : "630");
  putMeta(
    'meta[property="og:image:alt"]',
    meta,
    "content",
    isProduct ? product.name + " | HAVIX" : "HAVIX — كتالوج بروتينات وأجهزة ومستلزمات صالونات"
  );
  putMeta('meta[name="twitter:image"]', meta, "content", img);
  putMeta(
    'meta[name="twitter:image:alt"]',
    meta,
    "content",
    isProduct ? product.name + " | HAVIX" : "HAVIX — كتالوج بروتينات وأجهزة ومستلزمات صالونات"
  );
  setLd("WebSite", {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "HAVIX",
    url: origin + "/",
    inLanguage: "ar",
    publisher: { "@type": "Organization", name: "HAVIX", url: origin + "/" }
  });
  setLd(
    "BreadcrumbList",
    isProduct ? {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "HAVIX", item: origin + "/" },
        {
          "@type": "ListItem",
          position: 2,
          name: product.cat,
          item: origin + categoryPath(product.cat)
        },
        { "@type": "ListItem", position: 3, name: product.name, item: url }
      ]
    } : route.name === "category" ? {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "HAVIX", item: origin + "/" },
        { "@type": "ListItem", position: 2, name: resolveCategory(route.cat, getSettings().categories), item: url }
      ]
    } : null
  );
  setLd("Organization", {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "HAVIX",
    url: origin + "/",
    logo: origin + "/og/havix-2026.jpg",
    areaServed: "EG"
  });
  setLd(
    "Product",
    isProduct ? {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name + (product.size ? " " + product.size : ""),
      image: [img],
      description: desc,
      category: product.cat,
      sku: String(product.id),
      brand: { "@type": "Brand", name: "HAVIX" },
      ...effectivePrice(product) != null ? {
        offers: {
          "@type": "Offer",
          price: effectivePrice(product),
          priceCurrency: "EGP",
          availability: stockOf(product) === "out" ? "https://schema.org/OutOfStock" : stockOf(product) === "last" ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
          url
        }
      } : {}
    } : null
  );
}
const landedAt = window.history.length;
function routeHref(route) {
  switch (route && route.name) {
    case "product":
      return "/p/" + route.id;
    case "category":
      return categoryPath(route.cat);
    case "cart":
      return "#/cart";
    case "checkout":
      return "#/checkout";
    default:
      return "/";
  }
}
function currentPath() {
  const raw = typeof window !== "undefined" && window.location.pathname || "/";
  let p = raw;
  try {
    p = decodeURIComponent(raw);
  } catch (e) {
    p = raw;
  }
  return p.replace(/\/+$/, "") || "/";
}
function readRoute() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  if (hash === "cart") return { name: "cart" };
  if (hash === "checkout") return { name: "checkout" };
  const path = currentPath();
  if (path === "/") {
    const t = Number(window.__HV_PRODUCT__);
    return t && productById(t) ? { name: "product", id: t } : { name: "home" };
  }
  let m = path.match(/^\/p\/(\d+)(?:\.html)?$/);
  if (m) return { name: "product", id: Number(m[1]) };
  m = path.match(/^\/c\/([^/]+?)(?:\.html)?$/);
  if (m) return { name: "category", cat: m[1] };
  return { name: "missing" };
}
if (typeof window !== "undefined" && window.location && window.location.hash) {
  const legacy = /^#\/p\/(\d+)/.exec(window.location.hash);
  if (legacy) {
    const target = "/p/" + legacy[1];
    if (currentPath() !== target) window.location.replace(target);
  }
}
function useRouter() {
  const [route, setRoute] = _.useState(readRoute);
  _.useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  _.useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [route]);
  const go = _.useCallback((next) => {
    const href = routeHref(next);
    if (href.charAt(0) === "#") {
      window.location.hash = href;
      return;
    }
    if (href !== window.location.pathname) window.history.pushState({ hv: 1 }, "", href);
    setRoute(readRoute());
  }, []);
  const back = _.useCallback(() => {
    if (window.history.length > landedAt) window.history.back();
    else go({ name: "home" });
  }, [go]);
  const resync = _.useCallback(() => setRoute(readRoute()), []);
  return { route, go, back, resync };
}
function WhatsAppIcon() {
  return u.jsx("svg", {
    className: "hv-wa",
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    focusable: "false",
    children: u.jsx("path", {
      fill: "currentColor",
      d: "M12.04 2.4a9.5 9.5 0 0 0-8.1 14.44L2.4 21.6l4.88-1.5a9.5 9.5 0 1 0 4.76-17.7Zm0 1.72a7.78 7.78 0 0 1 6.6 11.88 7.78 7.78 0 0 1-10.9 2.3l-.3-.19-2.86.88.88-2.8-.2-.3A7.78 7.78 0 0 1 12.04 4.12Zm-3.1 3.5c-.18 0-.46.06-.7.32-.24.26-.9.88-.9 2.12 0 1.24.9 2.44 1.02 2.6.12.16 1.72 2.74 4.24 3.72 2.1.82 2.52.66 2.98.62.46-.04 1.48-.6 1.7-1.2.2-.58.2-1.08.14-1.18-.06-.1-.22-.16-.46-.28-.24-.12-1.44-.7-1.66-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.42-1.34-1.66-.14-.24-.02-.38.1-.5.12-.12.28-.32.42-.48.14-.16.18-.28.28-.46.1-.18.04-.34-.02-.46-.06-.12-.54-1.32-.74-1.8-.18-.44-.36-.44-.5-.45h-.46Z"
    })
  });
}
function useHideOnScrollDown() {
  const [hidden, setHidden] = _.useState(false);
  _.useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 8) return;
      setHidden(y > lastY && y > 120);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}
function SiteHeader({ cart: e }) {
  const hidden = useHideOnScrollDown();
  return u.jsxs("a", {
    className: "hv-sticky-wa" + (hidden ? " hv-sticky-hidden" : ""),
    tabIndex: hidden ? -1 : void 0,
    href: cartWaHref(e),
    target: "_blank",
    rel: "noreferrer",
    "aria-label": e.count > 0 ? "اطلب السلة على واتساب" : "اطلب على واتساب",
    children: [
      u.jsx(WhatsAppIcon, {}),
      u.jsx("span", { children: "اطلب" }),
      e.count > 0 ? u.jsx("i", {
        className: "hv-sticky-count",
        children: ce(String(e.count))
      }) : null
    ]
  });
}
function shotLoaded(ev) {
  const box = ev.currentTarget.closest(".hv-card-media, .hv-pdp-media, .hv-band-shot, .hv-thumb, .hv-rel-media");
  if (box) box.classList.add("is-loaded");
}
const SPEED = 24;
function Band({ label, items, renderItem }) {
  const viewport = useRef(null);
  const track = useRef(null);
  const api = useRef(null);
  const st = useRef({ offset: 0, setW: 0, step: 0, dragging: false, hovering: false, startX: 0, startOffset: 0, moved: 0, rtl: true, tween: null });
  useEffect(() => {
    const el = track.current;
    const vp = viewport.current;
    if (!el || !vp) return;
    st.current.rtl = getComputedStyle(el).direction === "rtl";
    const measure = () => {
      const set = el.querySelector(".hv-band-set");
      const item = el.querySelector(".hv-band-item");
      if (!set || !item) return;
      st.current.setW = set.getBoundingClientRect().width;
      const pair = el.querySelectorAll(".hv-band-item");
      if (pair.length > 1) {
        const a = pair[0].getBoundingClientRect();
        const b = pair[1].getBoundingClientRect();
        st.current.step = Math.abs(a.left - b.left) || a.width;
      } else {
        st.current.step = item.getBoundingClientRect().width;
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const wrap = (v) => {
      const w = st.current.setW;
      if (!w) return v;
      return (v % w + w) % w;
    };
    const paint = () => {
      const { offset, rtl } = st.current;
      el.style.transform = `translate3d(${rtl ? offset : -offset}px,0,0)`;
    };
    let raf, last = performance.now();
    const tick = (now) => {
      const dt = Math.min(64, now - last) / 1e3;
      last = now;
      const s = st.current;
      if (s.tween) {
        const p = Math.min(1, (now - s.tween.start) / s.tween.dur);
        const ease = 1 - Math.pow(1 - p, 3);
        s.offset = s.tween.from + (s.tween.to - s.tween.from) * ease;
        paint();
        if (p >= 1) {
          s.offset = wrap(s.tween.to);
          s.tween = null;
          paint();
        }
      } else if (!s.dragging && !s.hovering) {
        s.offset = wrap(s.offset + SPEED * dt);
        paint();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const go = (dir) => {
      const s = st.current;
      if (!s.step || !s.setW) return;
      let from = s.offset;
      let to = from + dir * s.step;
      if (to < 0) {
        from += s.setW;
        to += s.setW;
      } else if (to > s.setW) {
        from -= s.setW;
        to -= s.setW;
      }
      s.offset = from;
      s.tween = { from, to, start: performance.now(), dur: 300 };
      paint();
    };
    api.current = { next: () => go(1), prev: () => go(-1) };
    const onDown = (e) => {
      const s = st.current;
      s.tween = null;
      s.dragging = true;
      s.moved = 0;
      s.startX = e.clientX;
      s.startOffset = s.offset;
    };
    const onMove = (e) => {
      const s = st.current;
      if (!s.dragging) return;
      const dx = e.clientX - s.startX;
      s.moved = Math.max(s.moved, Math.abs(dx));
      s.offset = wrap(s.startOffset + (s.rtl ? dx : -dx));
      paint();
    };
    const onUp = () => {
      const s = st.current;
      if (!s.dragging) return;
      s.dragging = false;
      if (s.step) s.offset = wrap(Math.round(s.offset / s.step) * s.step);
      paint();
    };
    const onEnter = () => {
      st.current.hovering = true;
    };
    const onLeave = () => {
      st.current.hovering = false;
    };
    const onClick = (e) => {
      if (st.current.moved > 8) {
        e.preventDefault();
        e.stopPropagation();
        st.current.moved = 0;
      }
    };
    vp.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    vp.addEventListener("pointerenter", onEnter);
    vp.addEventListener("pointerleave", onLeave);
    vp.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      vp.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      vp.removeEventListener("pointerenter", onEnter);
      vp.removeEventListener("pointerleave", onLeave);
      vp.removeEventListener("click", onClick, true);
    };
  }, []);
  const press = (dir) => (e) => {
    e.preventDefault();
    if (dir > 0) api.current && api.current.next();
    else api.current && api.current.prev();
  };
  return /* @__PURE__ */ jsxs("div", { className: "hv-band-stage", children: [
    /* @__PURE__ */ jsx("div", { className: "hv-band-viewport", ref: viewport, role: "group", "aria-label": label, children: /* @__PURE__ */ jsx("div", { className: "hv-band-track", ref: track, children: [0, 1, 2].map((copy) => /* @__PURE__ */ jsx("div", { className: "hv-band-set", "aria-hidden": copy === 0 ? void 0 : true, children: items.map(
      (item, index) => (
        // the strip holds three copies of the same set, so the key carries the copy number
        cloneElement(renderItem(item, copy, index), { key: copy + "-" + (item && item.id != null ? item.id : index) })
      )
    ) }, copy)) }) }),
    /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        className: "hv-band-arrow hv-band-arrow-start",
        "aria-label": "المنتج السابق",
        onClick: press(-1),
        children: /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "›" })
      }
    ),
    /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        className: "hv-band-arrow hv-band-arrow-end",
        "aria-label": "المنتج التالي",
        onClick: press(1),
        children: /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "‹" })
      }
    )
  ] });
}
function thumbSmall(url, size) {
  return String(url || "").replace("/products/thumbs/", "/assets/thumbs/" + size + "/");
}
function thumbFallback(original) {
  return (ev) => {
    const el = ev.currentTarget;
    if (!el || el.dataset.thumbFallback) return;
    el.dataset.thumbFallback = "1";
    el.src = original;
  };
}
const MAX_PICKS = 14;
function FeaturedRail({ go: e }) {
  const { products: t, campaigns } = getSettings();
  if (t.length === 0) return null;
  const n = Math.max(1, Math.floor(t.length / MAX_PICKS)), r = t.filter((l, i) => i % n === 0).slice(0, MAX_PICKS);
  const deals = t.filter(hasOffer).slice(0, MAX_PICKS);
  const showDeals = !!(campaigns && campaigns.some((c) => campaignLive(c)) && deals.length >= 2);
  const picks = getSettings().featured.map((id) => productById(id)).filter((x) => !!x);
  let row = showDeals ? deals : picks.length ? picks : r;
  if (!showDeals && picks.length && row.length < 6) {
    const fill = r.filter((x) => !row.some((y) => y.id === x.id));
    row = row.concat(fill.slice(0, 6 - row.length));
  }
  const headLabel = showDeals ? "خصومات HAVIX" : "مختارات من HAVIX";
  const need = showDeals ? 2 : picks.length ? 1 : 4;
  if (!showDeals && getSettings().featuredOn === false) return null;
  return row.length < need ? null : u.jsxs("section", {
    className: "hv-band",
    "aria-label": headLabel,
    children: [
      u.jsxs("div", {
        className: "hv-band-head",
        children: [
          u.jsx("p", {
            className: "hv-band-label",
            children: headLabel
          }),
          u.jsx("span", {
            className: "hv-band-rule",
            "aria-hidden": "true"
          })
        ]
      }),
      u.jsx(Band, {
        label: headLabel,
        items: row,
        renderItem: (i, copy, index) => u.jsxs(
          "a",
          {
            className: "hv-band-item",
            style: { "--shot": `url("${thumbSmall(i.thumb, 256)}")` },
            href: routeHref({ name: "product", id: i.id }),
            tabIndex: copy === 0 ? void 0 : -1,
            onClick: (ev) => {
              ev.preventDefault(), e({ name: "product", id: i.id });
            },
            children: [
              u.jsx("span", {
                className: "hv-band-shot",
                style: { "--shot": `url("${thumbSmall(i.thumb, 256)}")` },
                children: u.jsx("img", {
                  // the browser picks the copy its box needs instead of always taking 360px
                  src: thumbSmall(i.thumb, 256),
                  srcSet: thumbSmall(i.thumb, 96) + " 96w, " + thumbSmall(i.thumb, 256) + " 256w, " + i.thumb + " 360w",
                  sizes: "(max-width: 700px) 33vw, 132px",
                  alt: "عبوة " + i.name,
                  width: 132,
                  height: 176,
                  // the first cards of the visible copy are on screen at once
                  loading: copy === 0 && index < 4 ? "eager" : "lazy",
                  decoding: "async",
                  draggable: false,
                  onLoad: shotLoaded,
                  onError: thumbFallback(i.thumb)
                })
              }),
              hasOffer(i) ? u.jsx("span", {
                className: "hv-off-ribbon",
                children: offerLabel(i)
              }) : null,
              u.jsx("span", { className: "hv-band-name", children: i.name })
            ]
          },
          copy + "-" + i.id
        )
      })
    ]
  });
}
function AddedBar({ cart: e, route: n, go: t }) {
  const a = e.added, dismiss = e.dismissAdded;
  _.useEffect(() => {
    if (!a) return;
    const id = window.setTimeout(dismiss, 8e3);
    return () => window.clearTimeout(id);
  }, [a && a.nonce]);
  const hidden = !a || n.name === "cart" || n.name === "checkout";
  _.useEffect(() => {
    document.documentElement.classList.toggle("hv-added-open", !hidden);
    return () => document.documentElement.classList.remove("hv-added-open");
  }, [hidden]);
  if (hidden) return null;
  const p = productById(a.id);
  return u.jsxs("div", {
    className: "hv-added",
    role: "status",
    "aria-live": "polite",
    children: [
      u.jsxs("div", {
        className: "hv-added-text",
        children: [
          u.jsx("strong", { children: "اتضاف للسلة ✓" }),
          u.jsx("span", {
            children: (p ? p.name + " · " : "") + "في السلة " + ce(String(e.count)) + " قطعة"
          })
        ]
      }),
      u.jsx("button", {
        type: "button",
        className: "hv-added-go",
        onClick: () => {
          dismiss();
          t({ name: "cart" });
        },
        children: "روح للسلة"
      }),
      u.jsx("button", {
        type: "button",
        className: "hv-added-x",
        "aria-label": "إغلاق",
        onClick: dismiss,
        children: "×"
      })
    ]
  });
}
function CampaignBanner({ onShop }) {
  const { products, campaigns } = getSettings();
  const text = bannerText(products, campaigns);
  if (!text) return null;
  return u.jsx("aside", {
    className: "hv-campaign",
    role: "note",
    children: u.jsx("strong", { className: "hv-campaign-title", children: text })
  });
}
function Rule() {
  return u.jsx("div", {
    className: "hv-rule",
    "data-reveal": true,
    "aria-hidden": "true",
    children: u.jsx("svg", {
      viewBox: "0 0 1000 2",
      preserveAspectRatio: "none",
      children: u.jsx("path", { d: "M0 1H1000" })
    })
  });
}
function Motes({ count: e }) {
  return u.jsx("div", {
    className: "hv-motes",
    "aria-hidden": "true",
    children: Array.from(
      { length: e },
      (t, n) => u.jsx("i", { className: "hv-mote hv-mote-" + (n + 1) }, n)
    )
  });
}
const useIso = typeof window > "u" || globalThis.__PRERENDER__ ? _.useEffect : _.useLayoutEffect;
function useStageReveal() {
  const e = _.useRef(null);
  return useIso(() => {
    const t = e.current;
    if (!t || window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver > "u" || t.getBoundingClientRect().top < window.innerHeight * 0.9)
      return;
    t.dataset.stage = "armed";
    const n = new IntersectionObserver(
      (r) => {
        r.some((l) => l.isIntersecting) && (t.dataset.stage = "in", n.disconnect());
      },
      { threshold: 0.15 }
    );
    return n.observe(t), () => n.disconnect();
  }, []), e;
}
function useReveal(e) {
  const t = _.useRef(null), n = _.useRef(null), r = _.useRef(true);
  return _.useEffect(() => {
    const l = t.current;
    if (!l) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver > "u") {
      l.querySelectorAll("[data-reveal]").forEach(
        (a) => a.classList.add("hv-in", "hv-instant")
      );
      return;
    }
    n.current || (n.current = new IntersectionObserver(
      (a) => {
        a.forEach((c) => {
          var v;
          c.isIntersecting && (c.target.classList.add("hv-in"), r.current && c.target.classList.add("hv-instant"), (v = n.current) == null || v.unobserve(c.target));
        }), r.current = false;
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
    ));
    const s = () => {
      Array.from(l.querySelectorAll("[data-reveal]:not(.hv-in)")).forEach(
        (c) => {
          var v;
          return (v = n.current) == null ? void 0 : v.observe(c);
        }
      );
    };
    s();
    const o = new MutationObserver(s);
    return o.observe(l, { childList: true, subtree: true }), () => o.disconnect();
  }, [e]), _.useEffect(
    () => () => {
      var l;
      return (l = n.current) == null ? void 0 : l.disconnect();
    },
    []
  ), t;
}
function displayPhone() {
  return "0" + waNumber().replace(/^20/, "");
}
const DIGITS = "٠١٢٣٤٥٦٧٨٩";
function normalizeArabic(value) {
  return String(value ?? "").toLowerCase().replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "").replace(/\u0640/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و").replace(/[٠-٩]/g, (d) => String(DIGITS.indexOf(d))).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function haystack(p) {
  const tags = Array.isArray(p.tags) ? p.tags.join(" ") : p.tags ?? "";
  return normalizeArabic([p.name, p.latin, p.note, p.cat, p.size, tags].filter(Boolean).join(" "));
}
function matchesQuery(hay, query) {
  const words = normalizeArabic(query).split(" ").filter(Boolean);
  return words.every((w) => hay.includes(w) || w.length > 3 && w.startsWith("ال") && hay.includes(w.slice(2)));
}
const haystackCache = /* @__PURE__ */ new WeakMap();
const haystackOf = (p) => haystackCache.get(p) ?? (haystackCache.set(p, haystack(p)), haystackCache.get(p));
const PRICE_BUCKETS = [
  { key: "all", label: "كل الأسعار", test: () => true },
  { key: "u500", label: "أقل من 500", test: (e) => e < 500 },
  { key: "500-1000", label: "500 – 1000", test: (e) => e >= 500 && e <= 1e3 },
  { key: "1000-2000", label: "1000 – 2000", test: (e) => e > 1e3 && e <= 2e3 },
  { key: "o2000", label: "أكتر من 2000", test: (e) => e > 2e3 }
];
function ProductCard({ product, onOpen, onAdd, go, eager }) {
  const e = product, t = onOpen, n = onAdd, r = go;
  return u.jsxs("article", {
    className: "hv-card",
    children: [
      u.jsxs("button", {
        type: "button",
        className: "hv-card-media",
        style: { "--shot": `url("${thumbSmall(e.thumb, 256)}")` },
        onClick: (l) => t(e, l.currentTarget),
        "aria-label": "اعرض صورة " + e.name + " بالحجم الكامل",
        children: [
          u.jsx("img", {
            // the browser picks the copy its box needs instead of always taking the 360px one
            src: thumbSmall(e.thumb, 256),
            srcSet: thumbSmall(e.thumb, 96) + " 96w, " + thumbSmall(e.thumb, 256) + " 256w, " + e.thumb + " 360w",
            sizes: "(max-width: 700px) 24vw, 160px",
            alt: "عبوة " + e.name + (e.size ? "، " + e.size : ""),
            // the first row is on screen at once, so it loads with the page; the rest wait
            loading: eager ? "eager" : "lazy",
            onLoad: shotLoaded,
            onError: thumbFallback(e.thumb),
            decoding: "async",
            width: 360,
            height: 480
          }),
          u.jsx("span", { className: "hv-card-fade", "aria-hidden": "true" }),
          hasOffer(e) ? u.jsx("span", {
            className: "hv-off-badge",
            children: offerLabel(e)
          }) : null,
          stockOf(e) !== "in" ? u.jsx("span", {
            className: "hv-stock-badge hv-stock-" + stockOf(e),
            children: stockOf(e) === "out" ? "خلص" : "آخر قطعة"
          }) : null
        ]
      }),
      u.jsxs("div", {
        className: "hv-card-body",
        children: [
          u.jsx("h3", {
            className: "hv-card-name",
            children: u.jsx("a", {
              href: routeHref({ name: "product", id: e.id }),
              onClick: (l) => {
                l.preventDefault(), r({ name: "product", id: e.id });
              },
              children: e.name
            })
          }),
          u.jsxs("p", {
            className: "hv-card-cat",
            children: [e.cat, e.size ? " · " + e.size : ""]
          }),
          u.jsxs("div", {
            className: "hv-card-foot",
            children: [
              e.price !== null ? hasOffer(e) ? u.jsxs("span", {
                className: "hv-price hv-price-off",
                children: [
                  u.jsxs("b", {
                    className: "hv-price-now",
                    children: [Vn(e.offer), u.jsx("i", { children: "ج.م" })]
                  }),
                  u.jsxs("s", {
                    className: "hv-price-old",
                    children: [Vn(e.price), u.jsx("i", { children: "ج.م" })]
                  })
                ]
              }) : u.jsxs("span", {
                className: "hv-price",
                children: [Vn(e.price), u.jsx("i", { children: "ج.م" })]
              }) : u.jsx("span", {
                className: "hv-price hv-price-na",
                children: "اسأل على السعر"
              }),
              u.jsxs("a", {
                className: "hv-order hv-order-sm",
                href: productOrderText(e),
                target: "_blank",
                rel: "noreferrer",
                "aria-label": "اطلب " + e.name + " على واتساب",
                children: [u.jsx(WhatsAppIcon, {}), u.jsx("span", { children: "اطلب" })]
              })
            ]
          }),
          u.jsxs("button", {
            type: "button",
            className: "hv-add",
            disabled: stockOf(e) === "out",
            onClick: () => n(e),
            "aria-label": stockOf(e) === "out" ? e.name + " خلص من المخزن" : "ضيف " + e.name + " للسلة",
            children: stockOf(e) === "out" ? "خلص من المخزن" : [
              u.jsx("span", { "aria-hidden": "true", children: "+" }),
              " ضيف للسلة"
            ]
          })
        ]
      })
    ]
  });
}
function Lightbox({ items: e, index: t, anchorTop: n, onClose: r, onMove: l }) {
  const i = e[t], s = _.useRef(null), o = _.useRef(null), [a, c] = _.useState(1), [v, h] = _.useState({ x: 0, y: 0 }), m = _.useRef({
    pointers: /* @__PURE__ */ new Map(),
    startX: 0,
    startY: 0,
    startDist: 0,
    startZoom: 1,
    startPan: { x: 0, y: 0 },
    swiped: false,
    lastTap: 0
  });
  _.useEffect(() => {
    c(1), h({ x: 0, y: 0 });
  }, [t]), _.useEffect(() => {
    var d, f;
    (d = s.current) == null || d.scrollIntoView({ block: "center", inline: "nearest" }), (f = o.current) == null || f.focus({ preventScroll: true });
  }, []), _.useEffect(() => {
    const d = { hvLightbox: true };
    try {
      history.pushState(d, "");
    } catch {
      return;
    }
    const f = () => r();
    return window.addEventListener("popstate", f), () => {
      window.removeEventListener("popstate", f), history.state && history.state.hvLightbox && history.back();
    };
  }, [r]), _.useEffect(() => {
    const d = (f) => {
      f.key === "Escape" ? (f.preventDefault(), r()) : (f.key === "ArrowRight" || f.key === "ArrowLeft") && (f.preventDefault(), l(f.key === "ArrowRight" ? t - 1 : t + 1));
    };
    return window.addEventListener("keydown", d), () => window.removeEventListener("keydown", d);
  }, [t, r, l]);
  const y = _.useCallback((d, f) => {
    var C;
    const g = (C = s.current) == null ? void 0 : C.getBoundingClientRect();
    if (!g) return d;
    const x = g.width * (f - 1) / 2, N = g.height * (f - 1) / 2;
    return {
      x: Math.max(-x, Math.min(x, d.x)),
      y: Math.max(-N, Math.min(N, d.y))
    };
  }, []), k = (d) => {
    const f = m.current;
    if (f.pointers.set(d.pointerId, { x: d.clientX, y: d.clientY }), f.pointers.size === 1)
      f.startX = d.clientX, f.startY = d.clientY, f.startPan = v, f.swiped = false;
    else if (f.pointers.size === 2) {
      const [g, x] = Array.from(f.pointers.values());
      f.startDist = Math.hypot(g.x - x.x, g.y - x.y), f.startZoom = a;
    }
  }, S = (d) => {
    const f = m.current;
    if (!f.pointers.has(d.pointerId)) return;
    if (f.pointers.set(d.pointerId, { x: d.clientX, y: d.clientY }), f.pointers.size === 2) {
      const [N, C] = Array.from(f.pointers.values()), z = Math.hypot(N.x - C.x, N.y - C.y);
      if (f.startDist > 0) {
        const F = Math.max(1, Math.min(4, z / f.startDist * f.startZoom));
        c(F), h((T) => y(T, F));
      }
      return;
    }
    const g = d.clientX - f.startX, x = d.clientY - f.startY;
    a > 1 ? h(y({ x: f.startPan.x + g, y: f.startPan.y + x }, a)) : Math.abs(g) > 12 && Math.abs(g) > Math.abs(x) && (f.swiped = true);
  }, O = (d) => {
    const f = m.current, g = f.pointers.get(d.pointerId);
    if (f.pointers.delete(d.pointerId), !g) return;
    const x = d.clientX - f.startX;
    if (f.pointers.size === 0 && (a > 1 ? a < 1.15 && (c(1), h({ x: 0, y: 0 })) : f.swiped && Math.abs(x) > 48 && l(x > 0 ? t + 1 : t - 1), f.swiped = false), d.pointerType === "touch" && f.pointers.size === 0) {
      const N = Date.now();
      N - f.lastTap < 320 && Math.abs(x) < 12 ? (c((C) => C > 1 ? 1 : 2.4), h({ x: 0, y: 0 }), f.lastTap = 0) : f.lastTap = N;
    }
  }, p = e.length;
  return u.jsxs("div", {
    className: "hv-lb",
    role: "presentation",
    children: [
      u.jsx("div", {
        className: "hv-lb-backdrop",
        onClick: r,
        "aria-hidden": "true"
      }),
      u.jsxs("div", {
        className: "hv-lb-panel",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "صورة " + i.name,
        ref: s,
        style: { top: n },
        onPointerDown: k,
        onPointerMove: S,
        onPointerUp: O,
        onPointerCancel: O,
        children: [
          u.jsxs("div", {
            className: "hv-lb-bar",
            children: [
              u.jsx("button", {
                type: "button",
                className: "hv-lb-btn",
                onClick: r,
                ref: o,
                "aria-label": "اقفل الصورة",
                children: u.jsx("svg", {
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true",
                  children: u.jsx("path", {
                    d: "M6 6l12 12M18 6L6 18",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round"
                  })
                })
              }),
              u.jsxs("span", {
                className: "hv-lb-count",
                "aria-live": "polite",
                dir: "ltr",
                children: [t + 1, " / ", p]
              })
            ]
          }),
          u.jsxs("div", {
            className: "hv-lb-stage" + (a > 1 ? " hv-lb-zoomed" : ""),
            children: [
              u.jsx("img", {
                src: i.img,
                alt: "عبوة " + i.name + (i.size ? "، " + i.size : ""),
                loading: "lazy",
                onLoad: shotLoaded,
                width: 680,
                height: 900,
                decoding: "async",
                draggable: false,
                style: {
                  transform: "translate3d(" + v.x + "px," + v.y + "px,0) scale(" + a + ")"
                }
              }),
              u.jsx("button", {
                type: "button",
                className: "hv-lb-nav hv-lb-prev",
                onClick: () => l(t - 1),
                "aria-label": "المنتج السابق",
                children: u.jsx("svg", {
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true",
                  children: u.jsx("path", {
                    d: "M15 5l-7 7 7 7",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round",
                    strokeLinejoin: "round"
                  })
                })
              }),
              u.jsx("button", {
                type: "button",
                className: "hv-lb-nav hv-lb-next",
                onClick: () => l(t + 1),
                "aria-label": "المنتج التالي",
                children: u.jsx("svg", {
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true",
                  children: u.jsx("path", {
                    d: "M9 5l7 7-7 7",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round",
                    strokeLinejoin: "round"
                  })
                })
              })
            ]
          }),
          u.jsxs("div", {
            className: "hv-lb-foot",
            children: [
              u.jsxs("div", {
                className: "hv-lb-meta",
                children: [
                  u.jsx("h3", { className: "hv-lb-name", children: i.name }),
                  u.jsxs("p", {
                    className: "hv-lb-sub",
                    children: [
                      i.cat,
                      i.size ? " · " + i.size : "",
                      effectivePrice(i) !== null ? " · " + Vn(effectivePrice(i)) + " ج.م" : ""
                    ]
                  })
                ]
              }),
              u.jsxs("a", {
                className: "hv-btn hv-btn-solid hv-lb-order",
                href: productOrderText(i),
                target: "_blank",
                rel: "noreferrer",
                children: [
                  u.jsx(WhatsAppIcon, {}),
                  u.jsx("span", { children: "اطلب على واتساب" })
                ]
              })
            ]
          })
        ]
      })
    ]
  });
}
function Rail({ label, className = "", resetKey = null, children }) {
  const scroller = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const pos = rtl ? -el.scrollLeft : el.scrollLeft;
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    setEdge({ start: pos <= 1, end: pos >= max - 1 });
  }, []);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ left: 0, top: 0, behavior: "auto" });
  }, [resetKey]);
  const move = useCallback((direction) => {
    const el = scroller.current;
    if (!el) return;
    const box = el.querySelector("[data-rail-items]") || el;
    const first = box.firstElementChild;
    if (!first) return;
    const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
    const step = first.getBoundingClientRect().width + gap;
    const rtl = getComputedStyle(el).direction === "rtl";
    const delta = direction === "next" ? step : -step;
    el.scrollBy({ left: rtl ? -delta : delta, behavior: "smooth" });
  }, []);
  const onKeyDown = (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const forward = event.key === (rtl ? "ArrowLeft" : "ArrowRight");
    move(forward ? "next" : "prev");
  };
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: `hv-rail ${className}` + (edge.start ? " hv-rail-at-start" : "") + (edge.end ? " hv-rail-at-end" : ""),
      role: "group",
      "aria-label": label,
      onKeyDown,
      children: [
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            className: "hv-rail-btn hv-rail-prev",
            "aria-label": "السابق",
            disabled: edge.start,
            onClick: () => move("prev"),
            children: /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "›" })
          }
        ),
        /* @__PURE__ */ jsx("div", { className: "hv-rail-scroll", ref: scroller, children }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            className: "hv-rail-btn hv-rail-next",
            "aria-label": "التالي",
            disabled: edge.end,
            onClick: () => move("next"),
            children: /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "‹" })
          }
        )
      ]
    }
  );
}
const pageSize = () => typeof window !== "undefined" && window.innerWidth >= 720 ? 40 : 24;
function CatalogPage({ cart: e, go: t }) {
  const { products: n, categories: r } = getSettings(), l = _.useMemo(() => categoryCounts(n), [n]), [i, s] = _.useState("all"), [o, a] = _.useState(""), [c, v] = _.useState("all"), [h, m] = _.useState("default"), [y, k] = _.useState(pageSize), [S, O] = _.useState(null), [p, d] = _.useState(null), f = _.useMemo(() => {
    const P = o.trim(), ze = PRICE_BUCKETS.find((Q) => Q.key === c) ?? PRICE_BUCKETS[0], xe = n.filter(
      (Q) => (
        // a search covers the whole catalogue; the category chip only filters when the box is empty
        (P !== "" || i === "all" || Q.cat === i) && (P === "" || matchesQuery(haystackOf(Q), P)) && ze.test(effectivePrice(Q) ?? 0)
      )
    );
    if (h === "default") return xe;
    const te = [...xe];
    return h === "cheap" && te.sort((Q, j) => (effectivePrice(Q) ?? 0) - (effectivePrice(j) ?? 0)), h === "expensive" && te.sort((Q, j) => (effectivePrice(j) ?? 0) - (effectivePrice(Q) ?? 0)), h === "name" && te.sort((Q, j) => Q.name.localeCompare(j.name, "ar")), te;
  }, [n, i, o, c, h]);
  _.useEffect(() => {
    k(pageSize());
  }, [n, i, o, c, h]);
  const g = _.useCallback(
    (P) => {
      e.add(P.id, 1);
    },
    [e]
  ), x = _.useMemo(() => {
    const P = getSettings().catalogFeatured || [];
    return P.map((id) => n.find((te) => te.id === id)).filter(Boolean);
  }, [n]), N = useStageReveal(), C = i === "all" && o.trim() === "" && c === "all" && h === "default", z = f.slice(0, y), F = f.length - z.length, T = _.useCallback(
    (P, ze) => {
      const xe = f.findIndex((j) => j.id === P.id);
      if (xe < 0) return;
      const te = ze.getBoundingClientRect(), Q = te.top + window.scrollY + te.height / 2;
      O({ index: xe, anchorTop: Q });
    },
    [f]
  ), we = _.useCallback(() => O(null), []), Nt = _.useCallback(
    (P) => {
      if (f.length === 0) return;
      const ze = (P + f.length) % f.length;
      O((xe) => xe && { ...xe, index: ze });
    },
    [f.length]
  );
  return u.jsxs(u.Fragment, {
    children: [
      u.jsxs("div", {
        className: "hv-tools",
        children: [
          u.jsxs("label", {
            className: "hv-search",
            children: [
              u.jsxs("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true",
                children: [
                  u.jsx("circle", {
                    cx: "11",
                    cy: "11",
                    r: "6.4",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6"
                  }),
                  u.jsx("path", {
                    d: "M16 16l4.2 4.2",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round"
                  })
                ]
              }),
              u.jsx("input", {
                type: "search",
                value: o,
                onChange: (P) => a(P.target.value),
                placeholder: "ابحث باسم المنتج",
                "aria-label": "ابحث باسم المنتج",
                // a search box is not a saved address or a card: the browser must not offer to fill it
                autoComplete: "off",
                enterKeyHint: "search"
              })
            ]
          }),
          u.jsxs("p", {
            className: "hv-count",
            "aria-live": "polite",
            children: [ce(String(f.length)), " منتج"]
          })
        ]
      }),
      u.jsxs("div", {
        className: "hv-controls",
        children: [
          u.jsxs("label", {
            className: "hv-select",
            children: [
              u.jsx("span", { children: "السعر" }),
              u.jsx("select", {
                value: c,
                onChange: (P) => v(P.target.value),
                "aria-label": "فلتر السعر",
                children: PRICE_BUCKETS.map(
                  (P) => u.jsx("option", { value: P.key, children: P.label }, P.key)
                )
              })
            ]
          }),
          u.jsxs("label", {
            className: "hv-select",
            children: [
              u.jsx("span", { children: "الترتيب" }),
              u.jsxs("select", {
                value: h,
                onChange: (P) => m(P.target.value),
                "aria-label": "ترتيب المنتجات",
                children: [
                  u.jsx("option", {
                    value: "default",
                    children: "الترتيب الأصلي"
                  }),
                  u.jsx("option", { value: "cheap", children: "الأرخص الأول" }),
                  u.jsx("option", {
                    value: "expensive",
                    children: "الأغلى الأول"
                  }),
                  u.jsx("option", { value: "name", children: "الاسم أبجدياً" })
                ]
              })
            ]
          })
        ]
      }),
      u.jsx(Rail, {
        label: "أقسام المنتجات",
        className: "hv-chips-rail",
        resetKey: o.trim() !== "",
        children: u.jsxs("div", {
          className: "hv-chips",
          "data-rail-items": "",
          children: [
            u.jsxs("a", {
              className: "hv-chip",
              href: "/",
              "aria-pressed": o.trim() !== "" || i === "all",
              onClick: (P) => {
                P.preventDefault(), s("all");
                if (o.trim() !== "") a("");
              },
              children: ["الكل", u.jsx("i", { children: ce(String(n.length)) })]
            }),
            r.filter((P) => (l.get(P) ?? 0) > 0).map(
              (P) => u.jsxs(
                "a",
                {
                  className: "hv-chip",
                  href: categoryPath(P),
                  "aria-pressed": o.trim() === "" && i === P,
                  onClick: (ze) => {
                    ze.preventDefault(), o.trim() !== "" && a(""), s(P);
                  },
                  children: [
                    P,
                    u.jsx("i", { children: ce(String(l.get(P) ?? 0)) })
                  ]
                },
                P
              )
            )
          ]
        })
      }),
      C && x.length > 0 ? u.jsxs("section", {
        className: "hv-featured",
        "aria-labelledby": "hv-featured-title",
        ref: N,
        children: [
          u.jsx("div", {
            className: "hv-featured-head",
            children: u.jsxs("div", {
              children: [
                u.jsx("h2", {
                  className: "hv-featured-title",
                  id: "hv-featured-title",
                  children: "مختارات HAVIX المميزة"
                }),
                u.jsx("p", {
                  className: "hv-featured-sub",
                  children: "اختيار HAVIX من الكتالوج."
                })
              ]
            })
          }),
          u.jsx("div", {
            className: "hv-featured-grid",
            children: x.map(
              (P, ze) => u.jsx(
                "div",
                {
                  className: "hv-featured-cell",
                  style: { "--i": ze },
                  children: u.jsx(ProductCard, {
                    product: P,
                    onOpen: T,
                    onAdd: g,
                    go: t,
                    eager: ze < 2
                  })
                },
                "featured-" + P.id
              )
            )
          })
        ]
      }) : null,
      f.length === 0 ? u.jsx("p", {
        className: "hv-empty",
        children: "مفيش منتج بالاسم دا. جرّب كلمة تانية أو ابعت لنا على واتساب."
      }) : u.jsx("div", {
        className: "hv-grid",
        children: z.map(
          (P, zi) => (
            // the first screenful is what the customer sees immediately: it loads with the page
            u.jsx(ProductCard, { product: P, onOpen: T, onAdd: g, go: t, eager: zi < 8 }, P.id)
          )
        )
      }),
      F > 0 ? u.jsx("div", {
        className: "hv-more",
        children: u.jsxs("button", {
          type: "button",
          className: "hv-more-btn",
          onClick: () => k((P) => P + pageSize()),
          children: [
            "شوف باقي المنتجات",
            u.jsx("span", { children: ce(String(F)) })
          ]
        })
      }) : null,
      f.length > 0 && F === 0 ? u.jsx("p", { className: "hv-more-end", children: "دي كل المنتجات في القسم ده." }) : null,
      S ? u.jsx(Lightbox, {
        items: f,
        index: S.index,
        anchorTop: S.anchorTop,
        onClose: we,
        onMove: Nt
      }) : null
    ]
  });
}
function CategoryPage({ cat: address, cart, go }) {
  const cat = resolveCategory(address, getSettings().categories);
  const products = getSettings().products.filter((p) => p.cat === cat);
  const [shot, setShot] = _.useState(null);
  const add = _.useCallback((p) => cart.add(p.id, 1), [cart]);
  const open = _.useCallback(
    (p, el) => {
      const index = products.findIndex((x) => x.id === p.id);
      if (index < 0) return;
      const box = el.getBoundingClientRect();
      setShot({ index, anchorTop: box.top + window.scrollY + box.height / 2 });
    },
    [products]
  );
  const move = _.useCallback(
    (i) => {
      if (products.length === 0) return;
      setShot((s) => s && { ...s, index: (i + products.length) % products.length });
    },
    [products.length]
  );
  return u.jsxs(u.Fragment, {
    children: [
      u.jsxs("nav", {
        className: "hv-eyebrow hv-crumbs",
        "aria-label": "مسار التنقل",
        children: [
          u.jsx("a", {
            href: "/",
            onClick: (e) => {
              e.preventDefault(), go({ name: "home" });
            },
            children: "HAVIX"
          }),
          u.jsx("span", { "aria-hidden": "true", children: " / " }),
          u.jsx("span", { "aria-current": "page", children: cat })
        ]
      }),
      u.jsxs("div", {
        className: "hv-section-head hv-cat-head",
        children: [
          u.jsx("h1", { className: "hv-section-title", children: cat }),
          u.jsx("p", { className: "hv-section-lede", children: categoryCopy(cat) }),
          u.jsx("p", {
            className: "hv-cat-count",
            children: [productCountLabel(products.length), " في القسم"]
          })
        ]
      }),
      products.length === 0 ? u.jsx("p", {
        className: "hv-empty",
        children: "مفيش منتجات في القسم دا دلوقتي."
      }) : u.jsx("div", {
        className: "hv-grid",
        children: products.map(
          (p, i) => u.jsx(
            ProductCard,
            { product: p, onOpen: open, onAdd: add, go, eager: i < 8 },
            p.id
          )
        )
      }),
      u.jsx("p", {
        className: "hv-cat-more",
        children: u.jsx("a", {
          href: "/",
          onClick: (e) => {
            e.preventDefault(), go({ name: "home" });
          },
          children: "شوف كل منتجات HAVIX"
        })
      }),
      shot ? u.jsx(Lightbox, {
        items: products,
        index: shot.index,
        anchorTop: shot.anchorTop,
        onClose: () => setShot(null),
        onMove: move
      }) : null
    ]
  });
}
function NotFoundPage({ go }) {
  return u.jsxs("div", {
    className: "hv-notfound",
    children: [
      u.jsx("p", { className: "hv-eyebrow", children: "404" }),
      u.jsx("h1", { className: "hv-section-title", children: "الصفحة مش موجودة" }),
      u.jsx("p", {
        className: "hv-section-lede",
        children: "يمكن اللينك قديم، أو المنتج اتشال من الكتالوج."
      }),
      u.jsx("p", {
        className: "hv-cat-more",
        children: u.jsx("a", {
          href: "/",
          onClick: (e) => {
            e.preventDefault(), go({ name: "home" });
          },
          children: "كل منتجات HAVIX"
        })
      })
    ]
  });
}
function QtyStepper({ value, onChange, floor }) {
  return u.jsxs("div", {
    className: "hv-qty",
    role: "group",
    "aria-label": "الكمية",
    children: [
      u.jsx("button", {
        type: "button",
        onClick: () => onChange(value - 1),
        "aria-label": "قلل الكمية",
        disabled: floor === void 0 ? void 0 : value <= floor,
        children: "−"
      }),
      u.jsx("span", { "aria-live": "polite", children: ce(String(value)) }),
      u.jsx("button", {
        type: "button",
        onClick: () => onChange(value + 1),
        "aria-label": "زود الكمية",
        children: "+"
      })
    ]
  });
}
const ProductQty = (props) => u.jsx(QtyStepper, { ...props, floor: 1 });
const CartQty = (props) => u.jsx(QtyStepper, props);
function ProductPage({ product: e, cart: t, go: n, back: r }) {
  const [l, i] = _.useState(1), [s, o] = _.useState(false), features = Array.isArray(e.features) ? e.features : [], usage = Array.isArray(e.usage) ? e.usage : [], hasNotes = features.length > 0 || usage.length > 0;
  _.useEffect(() => {
    i(1), o(false);
  }, [e.id]);
  const a = _.useMemo(
    () => getSettings().products.filter((h) => h.cat === e.cat && h.id !== e.id).slice(0, 4),
    [e]
  ), c = CATEGORY_COPY[e.cat] ?? "من كتالوج HAVIX.";
  function v() {
    t.add(e.id, l), o(true), window.setTimeout(() => o(false), 2200);
  }
  return u.jsxs("div", {
    className: "hv-pdp",
    children: [
      u.jsxs("button", {
        type: "button",
        className: "hv-back",
        onClick: r,
        children: [
          u.jsx("svg", {
            viewBox: "0 0 24 24",
            "aria-hidden": "true",
            children: u.jsx("path", {
              d: "M15 5l-7 7 7 7",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "1.6",
              strokeLinecap: "round",
              strokeLinejoin: "round"
            })
          }),
          u.jsx("span", { children: "رجوع" })
        ]
      }),
      u.jsxs("div", {
        className: "hv-pdp-grid",
        children: [
          u.jsx("div", {
            className: "hv-pdp-media",
            style: { "--shot": `url("${e.img}")` },
            children: [
              u.jsx("img", {
                src: e.img,
                alt: "عبوة " + e.name + (e.size ? "، " + e.size : ""),
                onLoad: shotLoaded,
                width: 680,
                height: 900,
                decoding: "async"
              }),
              hasOffer(e) ? u.jsx("span", {
                className: "hv-off-badge hv-off-badge-pdp",
                children: offerLabel(e)
              }) : null
            ]
          }),
          u.jsxs("div", {
            className: "hv-pdp-info",
            children: [
              u.jsxs("nav", {
                className: "hv-eyebrow hv-crumbs",
                "aria-label": "مسار التنقل",
                children: [
                  u.jsx("a", {
                    href: "/",
                    onClick: (h) => {
                      h.preventDefault(), n({ name: "home" });
                    },
                    children: "HAVIX"
                  }),
                  u.jsx("span", { "aria-hidden": "true", children: " / " }),
                  u.jsx("a", {
                    href: categoryPath(e.cat),
                    onClick: (h) => {
                      h.preventDefault(), n({ name: "category", cat: e.cat });
                    },
                    children: e.cat
                  }),
                  u.jsx("span", { "aria-hidden": "true", children: " / " }),
                  u.jsx("span", { "aria-current": "page", children: e.name })
                ]
              }),
              u.jsx("h1", { className: "hv-pdp-title", children: e.name }),
              e.latin ? u.jsx("p", { className: "hv-pdp-latin", children: e.latin }) : null,
              e.price !== null ? u.jsxs("p", {
                className: "hv-pdp-price",
                children: [
                  Te(effectivePrice(e)),
                  u.jsx("i", { children: e.size ? " · " + e.size : "" }),
                  hasOffer(e) ? u.jsx("s", { children: "بدل " + Te(e.price) }) : null
                ]
              }) : u.jsx("p", {
                className: "hv-pdp-price",
                children: "السعر على واتساب"
              }),
              u.jsxs("p", {
                className: "hv-pdp-lede",
                children: [e.note ? e.note + ". " : "", c]
              }),
              stockOf(e) !== "in" ? u.jsx("p", {
                className: "hv-stock-line hv-stock-" + stockOf(e),
                children: stockOf(e) === "out" ? "خلص من المخزن" : "آخر قطعة"
              }) : null,
              u.jsxs("div", {
                className: "hv-pdp-buy",
                children: [
                  u.jsx(ProductQty, {
                    value: l,
                    onChange: (h) => i(Math.max(1, Math.min(20, h)))
                  }),
                  u.jsx("button", {
                    type: "button",
                    className: "hv-btn hv-btn-solid hv-pdp-add",
                    disabled: stockOf(e) === "out",
                    onClick: v,
                    children: stockOf(e) === "out" ? "خلص من المخزن" : s ? "اتضاف للسلة ✓" : "ضيف للسلة"
                  })
                ]
              }),
              u.jsxs("a", {
                className: "hv-pdp-wa",
                href: productOrderText(e),
                target: "_blank",
                rel: "noreferrer",
                children: [
                  u.jsx(WhatsAppIcon, {}),
                  u.jsx("span", { children: "أو اطلبه على واتساب على طول" })
                ]
              }),
              hasNotes ? u.jsxs("div", {
                className: "hv-pdp-notes",
                children: [
                  features.length ? u.jsxs("section", {
                    className: "hv-note-block",
                    children: [
                      u.jsx("h2", {
                        className: "hv-note-title",
                        children: "المميزات"
                      }),
                      u.jsx("ul", {
                        className: "hv-note-list",
                        children: features.map(
                          (h) => u.jsx("li", { children: h }, h)
                        )
                      })
                    ]
                  }) : null,
                  usage.length ? u.jsxs("section", {
                    className: "hv-note-block",
                    children: [
                      u.jsx("h2", {
                        className: "hv-note-title",
                        children: "طريقة الاستخدام"
                      }),
                      u.jsx("ul", {
                        className: "hv-note-list",
                        children: usage.map(
                          (h) => u.jsx("li", { children: h }, h)
                        )
                      })
                    ]
                  }) : null
                ]
              }) : null,
              u.jsxs("dl", {
                className: "hv-pdp-details",
                children: [
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "القسم" }),
                      u.jsx("dd", { children: e.cat })
                    ]
                  }),
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "الحجم" }),
                      u.jsx("dd", {
                        children: e.size ?? "زي ما هو موضح في الصورة"
                      })
                    ]
                  }),
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "السعر" }),
                      u.jsx("dd", {
                        children: e.price !== null ? Te(effectivePrice(e)) : "على واتساب"
                      })
                    ]
                  }),
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "التوصيل" }),
                      u.jsx("dd", {
                        children: "لكل محافظات مصر، ويتأكد معاكم على واتساب"
                      })
                    ]
                  })
                ]
              })
            ]
          })
        ]
      }),
      a.length > 0 ? u.jsxs("section", {
        className: "hv-pdp-related",
        children: [
          u.jsx("h2", {
            className: "hv-section-title hv-pdp-related-title",
            children: "من نفس القسم"
          }),
          u.jsx("ul", {
            className: "hv-pdp-related-list",
            children: a.map(
              (h) => u.jsx(
                "li",
                {
                  key: h.id,
                  children: u.jsxs("a", {
                    href: routeHref({ name: "product", id: h.id }),
                    onClick: (m) => {
                      m.preventDefault(), n({ name: "product", id: h.id });
                    },
                    children: [
                      u.jsx("span", {
                        className: "hv-rel-media",
                        style: { "--shot": `url("${thumbSmall(h.thumb, 256)}")` },
                        children: u.jsx("img", {
                          src: thumbSmall(h.thumb, 256),
                          srcSet: thumbSmall(h.thumb, 96) + " 96w, " + thumbSmall(h.thumb, 256) + " 256w, " + h.thumb + " 360w",
                          sizes: "(max-width: 700px) 40vw, 158px",
                          alt: "عبوة " + h.name,
                          width: 120,
                          height: 160,
                          loading: "lazy",
                          decoding: "async",
                          onLoad: shotLoaded,
                          onError: thumbFallback(h.thumb)
                        })
                      }),
                      u.jsx("span", {
                        className: "hv-pdp-related-name",
                        children: h.name
                      }),
                      u.jsx("span", {
                        className: "hv-pdp-related-price",
                        children: h.price !== null ? Te(effectivePrice(h)) : "على واتساب"
                      })
                    ]
                  })
                },
                h.id
              )
            )
          })
        ]
      }) : null
    ]
  });
}
function CartPage({ cart: e, go: t, back: n }) {
  return u.jsxs("div", {
    className: "hv-cart",
    children: [
      u.jsxs("button", {
        type: "button",
        className: "hv-back",
        onClick: n,
        children: [
          u.jsx("svg", {
            viewBox: "0 0 24 24",
            "aria-hidden": "true",
            children: u.jsx("path", {
              d: "M15 5l-7 7 7 7",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "1.6",
              strokeLinecap: "round",
              strokeLinejoin: "round"
            })
          }),
          u.jsx("span", { children: "رجوع" })
        ]
      }),
      u.jsx("h1", { className: "hv-cart-title", children: "السلة" }),
      e.lines.length === 0 ? u.jsxs("div", {
        className: "hv-cart-empty",
        children: [
          u.jsx("p", { children: "السلة فاضية لسه." }),
          u.jsx("button", {
            type: "button",
            className: "hv-btn hv-btn-solid",
            onClick: () => t({ name: "home" }),
            children: "شوف المنتجات"
          })
        ]
      }) : u.jsxs(u.Fragment, {
        children: [
          u.jsx("ul", {
            className: "hv-cart-list",
            children: e.lines.map(
              (r) => u.jsxs(
                "li",
                {
                  className: "hv-cart-line",
                  children: [
                    u.jsx("span", {
                      className: "hv-thumb",
                      style: { "--shot": `url("${thumbSmall(r.product.thumb, 96)}")` },
                      children: u.jsx("img", {
                        src: thumbSmall(r.product.thumb, 96),
                        alt: "عبوة " + r.product.name,
                        width: 90,
                        height: 120,
                        loading: "lazy",
                        decoding: "async",
                        onLoad: shotLoaded,
                        onError: thumbFallback(r.product.thumb)
                      })
                    }),
                    u.jsxs("div", {
                      className: "hv-cart-line-main",
                      children: [
                        u.jsxs("div", {
                          className: "hv-cart-line-name",
                          children: [
                            u.jsx("a", {
                              href: routeHref({ name: "product", id: r.id }),
                              onClick: (l) => {
                                l.preventDefault(), t({ name: "product", id: r.id });
                              },
                              children: r.product.name
                            }),
                            r.product.size ? u.jsx("span", {
                              className: "hv-cart-line-size",
                              children: r.product.size
                            }) : null
                          ]
                        }),
                        u.jsxs("p", {
                          className: "hv-cart-line-price",
                          children: [
                            r.product.price === null ? u.jsx("span", { children: "السعر على واتساب" }) : hasOffer(r.product) ? [
                              u.jsx(
                                "s",
                                {
                                  className: "hv-cart-line-old",
                                  children: Te(r.product.price)
                                },
                                "old"
                              ),
                              u.jsx(
                                "span",
                                {
                                  className: "hv-cart-line-sep",
                                  "aria-hidden": "true",
                                  children: "·"
                                },
                                "sep"
                              ),
                              u.jsx(
                                "span",
                                {
                                  className: "hv-cart-line-off",
                                  children: offerLabel(r.product)
                                },
                                "off"
                              ),
                              u.jsx(
                                "b",
                                {
                                  className: "hv-cart-line-now",
                                  children: Te(effectivePrice(r.product))
                                },
                                "now"
                              )
                            ] : u.jsx("span", {
                              children: Te(effectivePrice(r.product))
                            })
                          ]
                        }),
                        u.jsxs("div", {
                          className: "hv-cart-line-actions",
                          children: [
                            u.jsx(CartQty, {
                              value: r.qty,
                              onChange: (l) => e.setQty(r.id, l)
                            }),
                            u.jsx("button", {
                              type: "button",
                              className: "hv-cart-remove",
                              onClick: () => e.remove(r.id),
                              children: "شيل"
                            })
                          ]
                        })
                      ]
                    }),
                    u.jsx("p", {
                      className: "hv-cart-line-total",
                      children: effectivePrice(r.product) === null ? "—" : Te(r.total)
                    })
                  ]
                },
                r.id
              )
            )
          }),
          u.jsxs("div", {
            className: "hv-cart-sum",
            children: [
              u.jsxs("p", {
                children: [
                  u.jsx("span", { children: "عدد القطع" }),
                  u.jsx("b", { children: ce(String(e.count)) })
                ]
              }),
              e.saved > 0 ? u.jsxs("p", {
                className: "hv-cart-sum-saved",
                children: [
                  u.jsx("span", { children: "الإجمالي قبل الخصم" }),
                  u.jsx("b", { children: Te(e.before) })
                ]
              }) : null,
              e.saved > 0 ? u.jsxs("p", {
                className: "hv-cart-sum-saved",
                children: [
                  u.jsx("span", { children: "خصم العروض" }),
                  u.jsx("b", { children: "− " + Te(e.saved) })
                ]
              }) : null,
              u.jsxs("p", {
                className: "hv-cart-sum-total",
                children: [
                  u.jsx("span", { children: "إجمالي المنتجات" }),
                  u.jsx("b", {
                    children: e.unknownPrice ? "السعر على واتساب" : Te(e.subtotal)
                  })
                ]
              }),
              u.jsx("p", {
                className: "hv-cart-sum-note",
                children: "التوصيل بيتحدد حسب المحافظة، ونأكده معاكم على واتساب."
              })
            ]
          }),
          u.jsxs("div", {
            className: "hv-cart-actions",
            children: [
              u.jsx("button", {
                type: "button",
                className: "hv-btn hv-btn-solid",
                onClick: () => t({ name: "checkout" }),
                children: "كمّل الطلب"
              }),
              u.jsx("button", {
                type: "button",
                className: "hv-btn hv-btn-ghost",
                onClick: () => t({ name: "home" }),
                children: "ضيف منتجات تانية"
              })
            ]
          })
        ]
      })
    ]
  });
}
const GOVERNORATES = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "القليوبية",
  "الدقهلية",
  "الشرقية",
  "الغربية",
  "المنوفية",
  "البحيرة",
  "كفر الشيخ",
  "دمياط",
  "بورسعيد",
  "الإسماعيلية",
  "السويس",
  "شمال سيناء",
  "جنوب سيناء",
  "الفيوم",
  "بني سويف",
  "المنيا",
  "أسيوط",
  "سوهاج",
  "قنا",
  "الأقصر",
  "أسوان",
  "البحر الأحمر",
  "الوادي الجديد",
  "مطروح"
];
const EMPTY_FORM = { name: "", phone: "", governorate: "", address: "", notes: "" };
function validateCheckout(e) {
  const t = {};
  e.name.trim().length < 2 && (t.name = "اكتب اسمك بالكامل");
  const digits = phoneDigits(e.phone);
  (digits.length < 10 || digits.length > 15) && (t.phone = "رقم موبايل صح، من 10 ل 15 رقم");
  e.address.trim() === "" && (t.address = "اكتب العنوان");
  return t;
}
const QUEUE_KEY = "havix-order-queue-v1";
const QUEUE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1e3;
const RETRY_DELAYS = [1200, 3500, 9e3];
const RETRY_STATUS = /* @__PURE__ */ new Set([0, 500, 502, 503, 504]);
const QUEUE_STATUS = /* @__PURE__ */ new Set([0, 429, 500, 502, 503, 504]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let dedupe = false;
let warmPromise = null;
const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function orderCode(ref) {
  let h = 2166136261;
  for (let i = 0; i < String(ref || "").length; i++) {
    h ^= String(ref).charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += CODE_ALPHABET[h & 31];
    h = Math.floor(h / 32);
  }
  return out;
}
function newOrderRef() {
  return "hx-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}
async function attempt(payload) {
  try {
    const r = await fetch("/api/order", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
      // the page may be leaving for WhatsApp right now
    });
    if (!r.ok) return { ok: false, status: r.status, reason: "http " + r.status };
    const j = await r.json().catch(() => null);
    if (!j || j.ok !== true || !j.orderNo) return { ok: false, status: r.status, reason: "no confirmation from the sheet" };
    return { ok: true, orderNo: String(j.orderNo) };
  } catch (e) {
    return { ok: false, status: 0, reason: String(e && e.message ? e.message : e).slice(0, 80) };
  }
}
async function postOrder(payload) {
  let res = await attempt(payload);
  if (res.ok) return res;
  const canRetry = dedupe || await warmOrderEndpoint();
  for (const delay of RETRY_DELAYS) {
    if (!canRetry || !RETRY_STATUS.has(res.status)) break;
    await sleep(delay);
    res = await attempt(payload);
  }
  return res;
}
function shouldQueue(res) {
  return dedupe && !res.ok && QUEUE_STATUS.has(res.status);
}
function readQueue() {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(QUEUE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x) => x && x.payload && x.payload.ref) : [];
  } catch {
    return [];
  }
}
function writeQueue(list) {
  try {
    if (typeof localStorage === "undefined") return;
    if (list.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(list));
    else localStorage.removeItem(QUEUE_KEY);
  } catch {
  }
}
function queueOrder(payload) {
  const list = readQueue().filter((x) => x.payload.ref !== payload.ref);
  list.push({ payload, at: Date.now() });
  writeQueue(list.slice(-10));
}
async function flushOrderQueue() {
  if (!await warmOrderEndpoint()) return { sent: 0, left: readQueue().length };
  const list = readQueue();
  if (!list.length) return { sent: 0, left: list.length };
  const now = Date.now();
  const left = [];
  let sent = 0;
  for (const item of list) {
    if (now - (item.at || 0) > QUEUE_MAX_AGE_MS) continue;
    const res = await attempt(item.payload);
    if (res.ok) sent++;
    else left.push(item);
  }
  writeQueue(left);
  return { sent, left: left.length };
}
function warmOrderEndpoint() {
  if (!warmPromise) {
    try {
      warmPromise = fetch("/api/order?warm=1", { cache: "no-store", keepalive: true }).then((r) => r.json()).then((j) => dedupe = !!(j && j.dedupe === true)).catch(() => dedupe = false);
    } catch {
      warmPromise = Promise.resolve(false);
    }
  }
  return warmPromise;
}
function orderPayload(lines, form, subtotal, message) {
  return {
    name: form.name.trim(),
    phone: form.phone.trim(),
    governorate: form.governorate,
    address: form.address.trim(),
    notes: (form.notes || "").trim(),
    // only what the server cannot work out for itself: the id and how many. The name, the unit
    // price and the line total are recomputed there from the catalogue.
    lines: lines.map((l) => ({ id: l.id, qty: l.qty })),
    total: subtotal
  };
}
function CheckoutPage({ cart: e, go: t, back: n }) {
  const [r, l] = _.useState(EMPTY_FORM), [i, s] = _.useState(false), [sentOrder, setSentOrder] = _.useState(null), [sending, setSending] = _.useState(false), [sendFailed, setSendFailed] = _.useState(false), lastAttempt = _.useRef(null), c = _.useMemo(() => validateCheckout(r), [r]), v = Object.keys(c).length === 0, h = _.useMemo(
    () => isBigCart(e.lines) ? summaryMessage(e.lines, r, e.subtotal) : checkoutMessage(e.lines, r, e.subtotal),
    [e.lines, e.subtotal, r]
  );
  _.useEffect(() => {
    warmOrderEndpoint();
  }, []);
  function m(y) {
    return {
      value: r[y],
      onChange: (k) => l((S) => ({ ...S, [y]: k.target.value }))
    };
  }
  if (sentOrder)
    return u.jsxs("div", {
      className: "hv-cart hv-checkout hv-confirm",
      children: [
        u.jsx("h1", { className: "hv-cart-title", children: "طلبك اتسجل" }),
        u.jsxs("div", {
          className: "hv-cart-empty",
          children: [
            u.jsx("p", {
              children: "اتسجل عندنا برقم " + sentOrder.orderNo + ". فتحنا واتساب برسالة الطلب، ولو مفتحش لوحده اضغط الزرار ده:"
            }),
            u.jsxs("div", {
              className: "hv-confirm-actions",
              children: [
                u.jsx("a", {
                  className: "hv-btn hv-btn-solid hv-confirm-primary",
                  href: sentOrder.href,
                  target: "_blank",
                  rel: "noreferrer",
                  children: "افتح واتساب تاني"
                }),
                u.jsx("button", {
                  type: "button",
                  className: "hv-btn hv-btn-ghost hv-confirm-secondary",
                  onClick: () => t({ name: "home" }),
                  children: "شوف منتجات تانية"
                }),
                u.jsx("button", {
                  type: "button",
                  className: "hv-confirm-quiet",
                  onClick: () => {
                    e.restore(sentOrder.lines), setSentOrder(null);
                  },
                  children: "رجّع السلة"
                })
              ]
            }),
            u.jsx("p", {
              className: "hv-cart-sum-note hv-confirm-note",
              children: "السلة اتفضت. لو الطلب مابعتهوش، رجّعه من هنا."
            })
          ]
        })
      ]
    });
  return e.lines.length === 0 ? u.jsxs("div", {
    className: "hv-cart",
    children: [
      u.jsx("button", {
        type: "button",
        className: "hv-back",
        onClick: n,
        children: u.jsx("span", { children: "رجوع" })
      }),
      u.jsx("h1", { className: "hv-cart-title", children: "السلة فاضية" }),
      u.jsxs("div", {
        className: "hv-cart-empty",
        children: [
          u.jsx("p", { children: "ضيف منتجات الأول وبعدين كمّل الطلب." }),
          u.jsx("button", {
            type: "button",
            className: "hv-btn hv-btn-solid",
            onClick: () => t({ name: "home" }),
            children: "شوف المنتجات"
          })
        ]
      })
    ]
  }) : u.jsxs("div", {
    className: "hv-cart hv-checkout",
    children: [
      u.jsxs("button", {
        type: "button",
        className: "hv-back",
        onClick: n,
        children: [
          u.jsx("svg", {
            viewBox: "0 0 24 24",
            "aria-hidden": "true",
            children: u.jsx("path", {
              d: "M15 5l-7 7 7 7",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "1.6",
              strokeLinecap: "round",
              strokeLinejoin: "round"
            })
          }),
          u.jsx("span", { children: "رجوع للسلة" })
        ]
      }),
      u.jsxs("header", {
        className: "hv-checkout-head",
        children: [
          u.jsx("h1", {
            className: "hv-cart-title",
            children: "بيانات التوصيل"
          }),
          u.jsx("p", {
            className: "hv-checkout-lede",
            children: "اكتب بياناتك، ونبعت الطلب على واتساب برسالة فيها المنتجات والكميات والإجمالي. مفيش دفع أونلاين."
          })
        ]
      }),
      u.jsxs("div", {
        className: "hv-checkout-grid",
        children: [
          u.jsxs("div", {
            className: "hv-checkout-form",
            children: [
              u.jsx("h2", {
                className: "hv-checkout-card-title",
                children: "بياناتك"
              }),
              u.jsxs("form", {
                className: "hv-form",
                onSubmit: (y) => y.preventDefault(),
                noValidate: true,
                children: [
                  u.jsxs("label", {
                    className: "hv-field",
                    children: [
                      u.jsx("span", { children: "الاسم" }),
                      u.jsx("input", {
                        type: "text",
                        name: "name",
                        autoComplete: "name",
                        ...m("name"),
                        "aria-invalid": i && !!c.name
                      }),
                      i && c.name ? u.jsx("i", { children: c.name }) : null
                    ]
                  }),
                  u.jsxs("label", {
                    className: "hv-field",
                    children: [
                      u.jsx("span", { children: "الموبايل" }),
                      u.jsx("input", {
                        type: "tel",
                        name: "phone",
                        inputMode: "numeric",
                        autoComplete: "tel",
                        dir: "ltr",
                        placeholder: "01xxxxxxxxx",
                        // the symbols leave as they are typed; the digits and a leading + stay
                        value: r.phone,
                        onChange: (k) => l((S) => ({ ...S, phone: sanitizeTypedPhone(k.target.value) })),
                        "aria-invalid": i && !!c.phone
                      }),
                      i && c.phone ? u.jsx("i", { children: c.phone }) : null
                    ]
                  }),
                  u.jsxs("label", {
                    className: "hv-field",
                    children: [
                      u.jsx("span", { children: "المحافظة" }),
                      u.jsxs("select", {
                        name: "governorate",
                        ...m("governorate"),
                        "aria-invalid": i && !!c.governorate,
                        children: [
                          u.jsx("option", {
                            value: "",
                            children: "اختار المحافظة"
                          }),
                          GOVERNORATES.map(
                            (y) => u.jsx("option", { value: y, children: y }, y)
                          )
                        ]
                      }),
                      i && c.governorate ? u.jsx("i", { children: c.governorate }) : null
                    ]
                  }),
                  u.jsxs("label", {
                    className: "hv-field hv-field-wide",
                    children: [
                      u.jsx("span", { children: "العنوان" }),
                      u.jsx("textarea", {
                        name: "address",
                        rows: 3,
                        autoComplete: "street-address",
                        placeholder: "الشارع، رقم العمارة، الدور، علامة مميزة",
                        ...m("address"),
                        "aria-invalid": i && !!c.address
                      }),
                      i && c.address ? u.jsx("i", { children: c.address }) : null
                    ]
                  }),
                  u.jsxs("label", {
                    className: "hv-field hv-field-wide",
                    children: [
                      u.jsx("span", { children: "ملاحظات (اختياري)" }),
                      u.jsx("textarea", {
                        name: "notes",
                        rows: 2,
                        placeholder: "أي حاجة تحب تقولها عن الطلب",
                        ...m("notes")
                      })
                    ]
                  })
                ]
              })
            ]
          }),
          u.jsxs("aside", {
            className: "hv-checkout-sum",
            children: [
              u.jsx("h2", {
                className: "hv-checkout-card-title",
                children: "طلبك"
              }),
              u.jsx("ul", {
                className: "hv-checkout-lines",
                children: e.lines.map(
                  (y) => u.jsxs(
                    "li",
                    {
                      className: "hv-checkout-line",
                      children: [
                        u.jsx("span", {
                          className: "hv-thumb hv-thumb-sm",
                          style: { "--shot": `url("${y.product.thumb}")` },
                          children: u.jsx("img", {
                            src: y.product.thumb,
                            alt: "عبوة " + y.product.name,
                            width: 46,
                            height: 46,
                            loading: "lazy",
                            decoding: "async",
                            onLoad: shotLoaded
                          })
                        }),
                        u.jsxs("div", {
                          className: "hv-checkout-line-main",
                          children: [
                            u.jsx("b", { children: y.product.name }),
                            u.jsxs("span", {
                              children: [
                                y.product.size ? y.product.size + " · " : "",
                                ce(String(y.qty)) + " × ",
                                effectivePrice(y.product) != null ? Te(effectivePrice(y.product)) : "السعر على واتساب"
                              ]
                            })
                          ]
                        }),
                        u.jsx("em", {
                          children: effectivePrice(y.product) === null ? "—" : Te(y.total)
                        })
                      ]
                    },
                    y.id
                  )
                )
              }),
              u.jsxs("div", {
                className: "hv-checkout-totals",
                children: [
                  e.saved > 0 ? u.jsxs("p", {
                    children: [
                      u.jsx("span", { children: "الإجمالي قبل الخصم" }),
                      u.jsx("b", { children: Te(e.before) })
                    ]
                  }) : null,
                  e.saved > 0 ? u.jsxs("p", {
                    children: [
                      u.jsx("span", { children: "خصم العروض" }),
                      u.jsx("b", { children: "− " + Te(e.saved) })
                    ]
                  }) : null,
                  u.jsxs("p", {
                    className: "hv-checkout-total",
                    children: [
                      u.jsx("span", { children: "إجمالي المنتجات" }),
                      u.jsx("b", {
                        children: e.unknownPrice ? "السعر على واتساب" : Te(e.subtotal)
                      })
                    ]
                  })
                ]
              }),
              u.jsxs("button", {
                type: "button",
                className: "hv-btn hv-btn-solid hv-checkout-send",
                disabled: sending,
                onClick: async (y) => {
                  if (s(true), !v) {
                    const order = ["name", "phone", "governorate", "address"];
                    const first = order.find((k) => c[k]);
                    if (first) {
                      const el = document.querySelector('[name="' + first + '"]');
                      if (el) {
                        el.focus({ preventScroll: true });
                        el.scrollIntoView({ block: "center", behavior: "smooth" });
                      }
                    }
                    return;
                  }
                  setSendFailed(false);
                  setSending(true);
                  const base = orderPayload(e.lines, r, e.subtotal);
                  const key = JSON.stringify(base);
                  const ref = lastAttempt.current && lastAttempt.current.key === key ? lastAttempt.current.ref : newOrderRef();
                  lastAttempt.current = { key, ref };
                  const payload = { ...base, ref };
                  const href = waText(withCode(h, orderCode(ref)));
                  window.open(href, "_blank");
                  const res = await postOrder(payload);
                  setSending(false);
                  if (!res.ok) {
                    if (shouldQueue(res)) queueOrder(payload);
                    setSendFailed(true);
                    return;
                  }
                  lastAttempt.current = null;
                  setSentOrder({
                    href,
                    orderNo: res.orderNo,
                    lines: e.lines.map((line) => ({ id: line.id, qty: line.qty }))
                  });
                  e.clear();
                  setTimeout(() => {
                    const head = document.querySelector(".hv-checkout h1");
                    if (head) {
                      head.setAttribute("tabindex", "-1");
                      head.focus({ preventScroll: true });
                    }
                  }, 0);
                },
                children: [
                  u.jsx(WhatsAppIcon, {}),
                  u.jsx("span", { children: sending ? "بنسجل الطلب..." : "أرسل الطلب على واتساب" })
                ]
              }),
              i && !v ? u.jsx("p", {
                className: "hv-checkout-hint",
                children: "لسه فيه بيانات ناقصة فوق."
              }) : null,
              sendFailed ? u.jsx("p", {
                className: "hv-checkout-hint",
                children: "حصلت مشكلة في تسجيل الطلب عندنا، وبنحاول تاني لوحدنا. رسالة الواتساب اللي فتحناها فيها الطلب كله، ابعتّها وخلاص، ولو واتساب مفتحش اضغط الزرار ده."
              }) : null,
              sendFailed ? u.jsx("a", {
                className: "hv-btn hv-btn-ghost",
                href: waText(h),
                target: "_blank",
                rel: "noreferrer",
                children: "ابعت على واتساب"
              }) : null,
              u.jsx("p", {
                className: "hv-checkout-note",
                children: "التوصيل بيتحدد حسب المحافظة، ونأكده معاكم على واتساب."
              })
            ]
          })
        ]
      }),
      i && !v ? u.jsx("p", {
        className: "hv-checkout-hint",
        children: "لسه فيه بيانات ناقصة فوق."
      }) : null
    ]
  });
}
initAnalytics();
const hlSmall = hl.replace(/havix-emblem[^/]*\.webp$/, "emblem-128.webp");
function siteRoot() {
  const e = import.meta;
  return e.url ? new URL("../", e.url) : new URL(".", document.baseURI);
}
const BASE_URL = siteRoot();
function absoluteUrl(path) {
  const p = String(path || "");
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(p)) return p;
  if (!BASE_URL || BASE_URL.protocol === "file:") return "/" + p.replace(/^\.?\//, "");
  const u2 = new URL(p, BASE_URL);
  return u2.pathname + u2.search;
}
function App() {
  const e = useReveal("all"), [s, o] = _.useState(() => typeof window !== "undefined" && window.__HV_CATALOG__ ? "ready" : "loading"), t = useCart(s === "ready"), { route: n, go: r, back: l, resync: i } = useRouter();
  _.useEffect(() => {
    if (typeof window !== "undefined" && window.__HV_CATALOG__) return;
    let c = true;
    return loadCatalog(absoluteUrl).then(() => {
      c && (i(), o("ready"));
    }).catch(() => c && o("failed")), () => {
      c = false;
    };
  }, [i]);
  _.useEffect(() => {
    flushOrderQueue();
  }, []);
  const a = n.name === "product" ? productById(n.id) : void 0;
  _.useEffect(() => {
    if (s !== "ready") return;
    applyHead(n, n.name === "product" ? productById(n.id) : void 0);
  }, [n, s]);
  return u.jsx("div", {
    dir: "rtl",
    lang: "ar",
    children: u.jsxs("div", {
      className: "hv",
      ref: e,
      children: [
        u.jsx("a", {
          className: "hv-skip",
          href: "#hv-main",
          children: "تخطي إلى المحتوى"
        }),
        u.jsx("svg", {
          className: "hv-defs",
          "aria-hidden": "true",
          focusable: "false",
          children: u.jsx("defs", {
            children: u.jsxs("linearGradient", {
              id: "hv-gold-line",
              x1: "0",
              y1: "0",
              x2: "1",
              y2: "0",
              children: [
                u.jsx("stop", {
                  offset: "0",
                  stopColor: "#ce9a89",
                  stopOpacity: "0.05"
                }),
                u.jsx("stop", {
                  offset: "0.5",
                  stopColor: "#ce9a89",
                  stopOpacity: "0.55"
                }),
                u.jsx("stop", {
                  offset: "1",
                  stopColor: "#ce9a89",
                  stopOpacity: "0.05"
                })
              ]
            })
          })
        }),
        u.jsxs("header", {
          className: "hv-head",
          children: [
            u.jsx("a", {
              className: "hv-brand",
              href: routeHref({ name: "home" }),
              onClick: (c) => {
                c.preventDefault(), r({ name: "home" });
              },
              "aria-label": "HAVIX — الصفحة الرئيسية",
              children: [
                u.jsx(
                  "img",
                  {
                    className: "hv-brand-img",
                    src: hlSmall,
                    alt: "HAVIX Cosmetics",
                    width: 320,
                    height: 320,
                    decoding: "async",
                    onError: (c) => {
                      const el = c.currentTarget;
                      if (!el.dataset.emblemFallback) {
                        el.dataset.emblemFallback = "1";
                        el.src = hl;
                      }
                    }
                  },
                  "brand-mark"
                ),
                u.jsx("span", { className: "hv-brand-word", children: "HAVIX" }, "brand-word")
              ]
            }),
            u.jsxs("div", {
              className: "hv-head-actions",
              children: [
                u.jsxs("a", {
                  className: "hv-cart-btn",
                  href: routeHref({ name: "cart" }),
                  onClick: (c) => {
                    c.preventDefault(), r({ name: "cart" });
                  },
                  "aria-label": "السلة، " + (t.count === 1 ? "قطعة واحدة" : t.count === 2 ? "قطعتين" : ce(String(t.count)) + (t.count >= 3 && t.count <= 10 ? " قطع" : " قطعة")),
                  children: [
                    u.jsxs("svg", {
                      viewBox: "0 0 24 24",
                      "aria-hidden": "true",
                      children: [
                        u.jsx("path", {
                          d: "M4 7h16l-1.4 11.2A2 2 0 0 1 16.6 20H7.4a2 2 0 0 1-2-1.8L4 7Z",
                          fill: "none",
                          stroke: "currentColor",
                          strokeWidth: "1.5",
                          strokeLinejoin: "round"
                        }),
                        u.jsx("path", {
                          d: "M9 7a3 3 0 0 1 6 0",
                          fill: "none",
                          stroke: "currentColor",
                          strokeWidth: "1.5",
                          strokeLinecap: "round"
                        })
                      ]
                    }),
                    u.jsx("span", { children: "السلة" }),
                    t.count > 0 ? u.jsx("b", { children: ce(String(t.count)) }) : null
                  ]
                }),
                u.jsxs("a", {
                  className: "hv-head-link",
                  href: cartWaHref(t),
                  target: "_blank",
                  rel: "noreferrer",
                  children: [
                    u.jsx(WhatsAppIcon, {}),
                    u.jsx("span", { children: "اطلب" })
                  ]
                })
              ]
            })
          ]
        }),
        s === "ready" ? u.jsx(CampaignBanner, {}) : null,
        u.jsx("main", {
          id: "hv-main",
          className: "hv-main",
          children: s !== "ready" ? u.jsx("section", {
            className: "hv-section hv-route",
            children: s === "loading" ? u.jsx("p", {
              className: "hv-loading",
              children: "بنجهز المنتجات…"
            }) : u.jsxs("p", {
              className: "hv-loading",
              children: [
                "مش قادرين نحمّل المنتجات دلوقتي. جرّب تحديث الصفحة، أو",
                " ",
                u.jsx("a", {
                  className: "hv-phone",
                  href: cartWaHref(t),
                  target: "_blank",
                  rel: "noreferrer",
                  children: "كلمنا على واتساب"
                }),
                "."
              ]
            })
          }) : n.name === "home" ? u.jsxs(u.Fragment, {
            children: [
              u.jsx(Hero, { waHref: cartWaHref(t), products: getSettings().products, sections: getSettings().categories.length, activity: getSettings().activity }),
              u.jsx(FeaturedRail, { go: r }),
              u.jsx(Rule, {}),
              u.jsxs("section", {
                className: "hv-section",
                id: "products",
                children: [
                  u.jsxs("div", {
                    className: "hv-section-head",
                    "data-reveal": true,
                    children: [
                      u.jsx("p", {
                        className: "hv-eyebrow",
                        children: "المنتجات"
                      }),
                      u.jsx("h2", {
                        className: "hv-section-title",
                        children: "كتالوج HAVIX كامل"
                      }),
                      u.jsx("p", {
                        className: "hv-section-lede",
                        children: "بروتينات ومجموعات عناية وترميمات وأجهزة ومستلزمات صالونات، في مكان واحد. كل صورة تفتح بالحجم الكامل، والطلب من واتساب."
                      })
                    ]
                  }),
                  u.jsx(CatalogPage, { cart: t, go: r })
                ]
              }),
              u.jsx(Rule, {}),
              u.jsxs("section", {
                className: "hv-section hv-why",
                children: [
                  u.jsxs("div", {
                    className: "hv-section-head",
                    "data-reveal": true,
                    children: [
                      u.jsx("p", {
                        className: "hv-eyebrow",
                        children: "ليه HAVIX"
                      }),
                      u.jsx("h2", {
                        className: "hv-section-title",
                        children: "حاجات صغيرة بتفرق في النتيجة"
                      })
                    ]
                  }),
                  u.jsxs("ul", {
                    className: "hv-why-list",
                    children: [
                      u.jsxs("li", {
                        "data-reveal": true,
                        children: [
                          u.jsx("span", {
                            className: "hv-why-num",
                            children: "1"
                          }),
                          u.jsxs("div", {
                            children: [
                              u.jsx("h3", { children: "لتر كامل" }),
                              u.jsx("p", {
                                children: "1000 مل في العبوة، تكفي البيت وتكفي الصالون."
                              })
                            ]
                          })
                        ]
                      }),
                      u.jsxs("li", {
                        "data-reveal": true,
                        children: [
                          u.jsx("span", {
                            className: "hv-why-num",
                            children: "2"
                          }),
                          u.jsxs("div", {
                            children: [
                              u.jsx("h3", {
                                children: "تركيبات بدرجة احترافية"
                              }),
                              u.jsx("p", {
                                children: "كل تركيبة مكتوب عليها استخدام احترافي، وبعضها بدون فورمالين."
                              })
                            ]
                          })
                        ]
                      }),
                      u.jsxs("li", {
                        "data-reveal": true,
                        children: [
                          u.jsx("span", {
                            className: "hv-why-num",
                            children: "3"
                          }),
                          u.jsxs("div", {
                            children: [
                              u.jsx("h3", {
                                children: "اختيار على حسب شعرك"
                              }),
                              u.jsx("p", {
                                children: "من الكولاجين للترميم، للكافيار للتنعيم، لأرجان ضد التساقط."
                              })
                            ]
                          })
                        ]
                      }),
                      u.jsxs("li", {
                        "data-reveal": true,
                        children: [
                          u.jsx("span", {
                            className: "hv-why-num",
                            children: "4"
                          }),
                          u.jsxs("div", {
                            children: [
                              u.jsx("h3", { children: "الطلب في دقيقة" }),
                              u.jsx("p", {
                                children: "تحط المنتجات في السلة، وتبعت الطلب كله على واتساب مرة واحدة."
                              })
                            ]
                          })
                        ]
                      })
                    ]
                  })
                ]
              }),
              u.jsx(Rule, {}),
              u.jsxs("section", {
                className: "hv-delivery",
                "data-reveal": true,
                children: [
                  u.jsx(Motes, { count: 5 }),
                  u.jsx("p", {
                    className: "hv-eyebrow",
                    children: "التوصيل"
                  }),
                  u.jsx("h2", {
                    className: "hv-delivery-title",
                    children: "توصيل لكل محافظات مصر"
                  }),
                  u.jsxs("p", {
                    className: "hv-delivery-note",
                    children: [
                      "حط طلبك في السلة وابعته على واتساب على الرقم",
                      " ",
                      u.jsx("a", {
                        className: "hv-phone",
                        href: cartWaHref(t),
                        target: "_blank",
                        rel: "noreferrer",
                        children: u.jsx("bdi", {
                          dir: "ltr",
                          children: displayPhone()
                        })
                      }),
                      "، وإحنا نأكد الطلب والتوصيل."
                    ]
                  }),
                  u.jsxs("a", {
                    className: "hv-btn hv-btn-solid",
                    href: cartWaHref(t),
                    target: "_blank",
                    rel: "noreferrer",
                    children: [
                      u.jsx(WhatsAppIcon, {}),
                      u.jsx("span", { children: "اطلب على واتساب" })
                    ]
                  })
                ]
              })
            ]
          }) : n.name === "product" ? u.jsx("section", {
            className: "hv-section hv-route",
            children: a ? u.jsx(ProductPage, { product: a, cart: t, go: r, back: l }) : u.jsx(NotFoundPage, { go: r })
          }) : n.name === "category" ? u.jsx("section", {
            className: "hv-section hv-route",
            children: u.jsx(CategoryPage, { cat: n.cat, cart: t, go: r })
          }) : n.name === "cart" ? u.jsx("section", {
            className: "hv-section hv-route",
            children: u.jsx(CartPage, { cart: t, go: r, back: l })
          }) : n.name === "checkout" ? u.jsx("section", {
            className: "hv-section hv-route",
            children: u.jsx(CheckoutPage, { cart: t, go: r, back: l })
          }) : u.jsx("section", {
            className: "hv-section hv-route",
            children: u.jsx(NotFoundPage, { go: r })
          })
        }),
        u.jsx(Rule, {}),
        u.jsxs("footer", {
          className: "hv-foot",
          children: [
            u.jsxs("div", {
              className: "hv-foot-grid",
              children: [
                u.jsxs("div", {
                  className: "hv-foot-block",
                  children: [
                    u.jsx("p", {
                      className: "hv-foot-title",
                      children: "الطلب والتواصل"
                    }),
                    u.jsxs("a", {
                      className: "hv-foot-wa",
                      href: cartWaHref(t),
                      target: "_blank",
                      rel: "noreferrer",
                      children: [
                        u.jsx(WhatsAppIcon, {}),
                        u.jsx("span", { children: "اطلب على واتساب" })
                      ]
                    }),
                    u.jsx("a", {
                      className: "hv-foot-phone",
                      href: "tel:+" + String(getSettings().whatsapp || "").replace(/\D/g, ""),
                      children: u.jsx("bdi", { dir: "ltr", children: displayPhone() })
                    })
                  ]
                }),
                u.jsxs("div", {
                  className: "hv-foot-block",
                  children: [
                    u.jsx("p", {
                      className: "hv-foot-title",
                      children: "التوصيل"
                    }),
                    u.jsx("p", {
                      className: "hv-foot-note",
                      children: "توصيل لكل محافظات مصر. مصاريف التوصيل بتتحدد حسب المحافظة، ونأكدها معاكم على واتساب قبل الشحن."
                    })
                  ]
                }),
                u.jsxs("div", {
                  className: "hv-foot-block",
                  children: [
                    u.jsx("p", {
                      className: "hv-foot-title",
                      children: "تصفح"
                    }),
                    u.jsx("a", {
                      className: "hv-foot-link",
                      href: routeHref({ name: "home" }),
                      onClick: (c) => {
                        c.preventDefault(), r({ name: "home" });
                      },
                      children: "كل المنتجات"
                    }),
                    u.jsx("a", {
                      className: "hv-foot-link",
                      href: routeHref({ name: "cart" }),
                      onClick: (c) => {
                        c.preventDefault(), r({ name: "cart" });
                      },
                      children: "السلة"
                    })
                  ]
                })
              ]
            }),
            u.jsxs("div", {
              className: "hv-foot-base",
              children: [
                u.jsx("img", {
                  className: "hv-brand-img hv-brand-img-foot",
                  src: hlSmall,
                  onError: (c) => {
                    const el = c.currentTarget;
                    if (!el.dataset.emblemFallback) {
                      el.dataset.emblemFallback = "1";
                      el.src = hl;
                    }
                  },
                  alt: "HAVIX Cosmetics",
                  width: 320,
                  height: 320,
                  loading: "lazy",
                  decoding: "async"
                }),
                u.jsx("p", {
                  className: "hv-foot-line",
                  children: "عناية احترافية بالشعر. توصيل لكل محافظات مصر."
                })
              ]
            })
          ]
        }),
        n.name === "home" ? u.jsx(SiteHeader, { cart: t }) : null,
        u.jsx(AddedBar, { cart: t, route: n, go: r })
      ]
    })
  });
}
document.documentElement.classList.add("hv-motion");
for (const [rel, type] of [["icon", "image/png"], ["apple-touch-icon", null]]) {
  const link = document.createElement("link");
  link.rel = rel;
  if (type) link.type = type;
  link.href = hl;
  document.head.appendChild(link);
}
if (typeof window !== "undefined" && window.__HV_CATALOG__) loadCatalog(absoluteUrl);
const _el = typeof document !== "undefined" && document.getElementById ? document.getElementById("root") : null;
if (_el) {
  const tree = u.jsx(u.Fragment, { children: u.jsx(App, {}) });
  createRoot(_el).render(tree);
}
function render() {
  return renderToString(u.jsx(u.Fragment, { children: u.jsx(App, {}) }));
}
export {
  render
};
