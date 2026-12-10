import * as _ from "react";
import * as u from "react/jsx-runtime";
import { createRoot as _c } from "react-dom/client";
import "./styles.css";
import Hero from "./Hero.jsx";
import { initAnalytics } from "./analytics.js";
import { haystack, matchesQuery } from "./search.js";
import {
  productPrices,
  lineTotal,
  cartTotals,
  discountLabel,
  discountPercent as discountPercentOf,
  linesOf,
  campaignLive,
  bannerText,
} from "../public/pricing.js";
import Rail from "./Rail.jsx";
import Band from "./Band.jsx";
const haystackCache = new WeakMap();
const haystackOf = (p) => haystackCache.get(p) ?? (haystackCache.set(p, haystack(p)), haystackCache.get(p));
initAnalytics();
import hl from "./photos/havix-emblem.webp";
import caviarPhoto from "./photos/caviar-botox.webp";

function lp(e) {
  return u.jsx("div", { ...e });
}
function ip({ children: e }) {
  return u.jsx(u.Fragment, { children: e });
}
function op() {
  const e = import.meta;
  return e.url ? new URL("../", e.url) : new URL(".", document.baseURI);
}
const Pc = op();
function ao(e) {
  return new URL(e, Pc).href;
}
// A running campaign shows a banner under the header. It never changes prices:
// prices come from each product's own `offer`.
function normalizeCampaign(c) {
  if (!c || c.active !== true) return null;
  const title = typeof c.title === "string" ? c.title.trim() : "";
  const v = Number(c.value);
  const scope = ["product", "products", "category", "all"].includes(c.scope) ? c.scope : "all";
  const out = {
    id: c.id != null ? String(c.id) : undefined,
    active: true,
    title,
    type: c.type === "fixed" || c.type === "percent" ? c.type : "",
    value: Number.isFinite(v) && v > 0 ? v : 0,
    scope,
  };
  // the scope fields decide which products the campaign reaches, so they have to survive
  if (scope === "category" && typeof c.category === "string") out.category = c.category;
  if (scope === "products" && Array.isArray(c.ids)) out.ids = c.ids.map(Number).filter((n) => Number.isFinite(n));
  if (scope === "product" && Number.isFinite(Number(c.productId))) out.productId = Number(c.productId);
  // and a campaign with an end date must stop on the site when that date passes
  if (c.schedule && c.schedule.on === true && c.schedule.to) {
    out.schedule = { on: true, to: String(c.schedule.to) };
    if (c.schedule.from) out.schedule.from = String(c.schedule.from);
  }
  return out;
}
// Hero activity line: typed by hand in admin, shown verbatim. Off or empty means nothing renders.
function normalizeActivity(a) {
  if (!a || a.on !== true || typeof a.text !== "string") return null;
  const text = a.text.trim();
  return text ? text : null;
}
let Un = {
  products: [],
  categories: [],
  whatsapp: "201555036015",
  currency: "EGP",
  campaigns: [],
  featured: [],
  featuredOn: true,
  activity: null,
};
function Gs() {
  return Un;
}
function ml(e) {
  return Un.products.find((t) => t.id === e);
}
function ap(e) {
  const t = new Map();
  return (e.forEach((n) => t.set(n.cat, (t.get(n.cat) ?? 0) + 1)), t);
}
function co(e) {
  const t = e ?? {},
    r = (Array.isArray(t.products) ? t.products : [])
      .map((i) => i)
      .filter((i) => i && typeof i.id == "number" && typeof i.name == "string")
      .map((i) => ({
        ...i,
        price: typeof i.price == "number" ? i.price : null,
        offer: typeof i.offer == "number" ? i.offer : null,
        img: ao(i.img),
        thumb: ao(i.thumb || i.img),
      })),
    l =
      Array.isArray(t.categories) && t.categories.length > 0
        ? t.categories
        : Array.from(new Set(r.map((i) => i.cat))),
    cmp = linesOf(t).filter((c) => normalizeCampaign(c)).map((c) => normalizeCampaign(c)),
    pr = cmp.some((c) => campaignLive(c)) ? r : r.map((i) => (i.offerBy === "campaign" ? { ...i, offer: null } : i));
  return {
    products: pr,
    categories: l,
    whatsapp: typeof t.whatsapp == "string" ? t.whatsapp : "201555036015",
    currency: typeof t.currency == "string" ? t.currency : "EGP",
    campaigns: cmp,
    featured: Array.isArray(t.featured)
      ? t.featured.filter((id) => typeof id == "number")
      : [],
    featuredOn: t.featuredOn !== false,
    activity: normalizeActivity(t.activity),
  };
}
async function cp() {
  try {
    const e = new URL("products.json", Pc).href,
      t = await fetch(e, { cache: "no-cache" });
    if (!t.ok) throw new Error("products.json " + t.status);
    Un = co(await t.json());
  } catch (error) {
    // No stale copy of the catalog: wrong prices are worse than an error and a WhatsApp link.
    throw error;
  }
  return Un;
}
function Rl() {
  return u.jsx("svg", {
    className: "hv-wa",
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    focusable: "false",
    children: u.jsx("path", {
      fill: "currentColor",
      d: "M12.04 2.4a9.5 9.5 0 0 0-8.1 14.44L2.4 21.6l4.88-1.5a9.5 9.5 0 1 0 4.76-17.7Zm0 1.72a7.78 7.78 0 0 1 6.6 11.88 7.78 7.78 0 0 1-10.9 2.3l-.3-.19-2.86.88.88-2.8-.2-.3A7.78 7.78 0 0 1 12.04 4.12Zm-3.1 3.5c-.18 0-.46.06-.7.32-.24.26-.9.88-.9 2.12 0 1.24.9 2.44 1.02 2.6.12.16 1.72 2.74 4.24 3.72 2.1.82 2.52.66 2.98.62.46-.04 1.48-.6 1.7-1.2.2-.58.2-1.08.14-1.18-.06-.1-.22-.16-.46-.28-.24-.12-1.44-.7-1.66-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.42-1.34-1.66-.14-.24-.02-.38.1-.5.12-.12.28-.32.42-.48.14-.16.18-.28.28-.46.1-.18.04-.34-.02-.46-.06-.12-.54-1.32-.74-1.8-.18-.44-.36-.44-.5-.45h-.46Z",
    }),
  });
}
function waNumber() {
  return Gs().whatsapp;
}
const dp = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
function ce(e) {
  return e.replace(/[0-9]/g, (t) => dp[Number(t)]);
}
function Vn(e) {
  return ce(e.toLocaleString("en-US"));
}
function Te(e) {
  return Vn(e) + " ج.م";
}
// ---- pricing: `price` is the base price, `offer` the discounted price ----
// Prices are resolved in public/pricing.js and nowhere else: these are the only entry
// points the site uses, and each one just forwards to the shared module.
function priceOf(product) {
  return productPrices(product, Gs().campaigns);
}
function hasOffer(product) {
  return priceOf(product).hasOffer;
}
function stockOf(product) {
  const v = String((product && product.stock) || "").trim();
  if (v === "خلص") return "out";
  if (v === "آخر قطعة") return "last";
  return "in";
}
function effectivePrice(product) {
  return priceOf(product).final;
}
function discountPercent(product) {
  return discountPercentOf(product, Gs().campaigns);
}
// The badge text for a discounted product.
function offerLabel(product) {
  return discountLabel(product, Gs().campaigns);
}
// ---- WhatsApp order messages -------------------------------------------------
// Every WhatsApp link on the site is built here. None of them ever carry a name, phone or
// address: those travel only from the checkout send, where the customer typed them.
// One line: name (size) — qty × price (بدل old) = total
function orderRow(p, qty) {
  const size = p.size ? " (" + p.size + ")" : "",
    price = effectivePrice(p);
  if (typeof price !== "number")
    return "• " + p.name + size + " — السعر بالاستفسار";
  const note = hasOffer(p) ? " (بدل " + Te(p.price) + ")" : "";
  return (
    "• " +
    p.name +
    size +
    " — " +
    ce(String(qty)) +
    " × " +
    Te(price) +
    note +
    " = " +
    Te(lineTotal(p, qty, Gs().campaigns))
  );
}
const GREETING_TEXT = "أهلاً HAVIX، عايز أعرف تفاصيل المنتجات والتوصيل";
// A line with no price cannot be summed. Saying "0 ج.م" there would be a wrong number in a
// real order, so the total says the price is on WhatsApp instead.
function priceUnknown(lines) {
  return (lines || []).some((l) => l && l.product && effectivePrice(l.product) === null);
}
function totalText(lines, subtotal) {
  return priceUnknown(lines) ? "السعر على واتساب" : Te(subtotal);
}
function orderText(rows, subtotal, unknown) {
  if (!rows || rows.length === 0) return GREETING_TEXT;
  return (
    "أهلاً HAVIX، عايز أطلب:\n" +
    rows.join("\n") +
    "\n\nإجمالي المنتجات: " +
    (unknown ? "السعر على واتساب" : Te(subtotal))
  );
}
function waText(text) {
  return "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(text);
}
// A product button orders that one product, in the same shape.
function Js(p) {
  const price = effectivePrice(p),
    size = p.size ? " (" + p.size + ")" : "";
  return waText(
    typeof price === "number"
      ? orderText([orderRow(p, 1)], price)
      : "أهلاً HAVIX، عايز أستفسر عن سعر " + p.name + size
  );
}
const Lc = "havix-cart-v1",
  Br = 20;
function sanitizeCart(t) {
  return Array.isArray(t)
    ? t
        .filter((n) => !!n && typeof n.id == "number" && typeof n.qty == "number")
        .map((n) => ({
          id: n.id,
          qty: Math.min(Br, Math.max(1, Math.round(n.qty))),
        }))
    : [];
}
function fp() {
  try {
    const e = localStorage.getItem(Lc);
    return e ? sanitizeCart(JSON.parse(e)) : [];
  } catch {
    return [];
  }
}
function pp(catalogReady) {
  const [e, t] = _.useState(fp);
  _.useEffect(() => {
    try {
      localStorage.setItem(Lc, JSON.stringify(e));
    } catch {}
  }, [e]);
  // Another tab cleared the cart (for example after sending an order): follow it, so this
  // tab can never write its old lines back over the cleared one.
  _.useEffect(() => {
    const onStorage = (event) => {
      if (event.key === Lc || event.key === null) t(fp());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const [added, setAdded] = _.useState(null);
  const n = _.useCallback((c, v = 1) => {
      setAdded({ id: c, nonce: Date.now() + Math.random() });
      t((h) =>
        h.find((y) => y.id === c)
          ? h.map((y) =>
              y.id === c ? { ...y, qty: Math.min(Br, y.qty + v) } : y,
            )
          : [...h, { id: c, qty: Math.min(Br, v) }],
      );
    }, []),
    r = _.useCallback((c, v) => {
      t((h) =>
        v <= 0
          ? h.filter((m) => m.id !== c)
          : h.map((m) => (m.id === c ? { ...m, qty: Math.min(Br, v) } : m)),
      );
    }, []),
    l = _.useCallback((c) => {
      t((v) => v.filter((h) => h.id !== c));
    }, []),
    i = _.useCallback(() => t([]), []),
    // undo for "the order went out": put the exact lines back
    restore = _.useCallback((lines) => t(sanitizeCart(lines)), []),
    s = _.useMemo(
      () =>
        e
          .map((c) => {
            const v = ml(c.id);
            return v
              ? { ...c, product: v, total: lineTotal(v, c.qty, Gs().campaigns) }
              : null;
          })
          .filter((c) => !!c),
      // re-resolve lines once products.json has loaded (fixes empty cart after reload)
      [e, catalogReady],
    ),
    o = s.reduce((c, v) => c + v.qty, 0),
    totals = cartTotals(s, Gs().campaigns),
    a = totals.subtotal,
    // what the same lines would cost at their original prices, so the cart can show the saving
    b4 = totals.before;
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
    restore,
  };
}
const hp = [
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
    "مطروح",
  ],
  mp = { name: "", phone: "", governorate: "", address: "", notes: "" };
// Egyptian mobile numbers arrive in many shapes: Arabic digits, spaces, dashes, +20 / 0020 prefix.
function normalizePhone(value) {
  let digits = String(value)
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[\s\-().]/g, "");
  if (digits.startsWith("+20")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("0020")) digits = "0" + digits.slice(4);
  else if (/^20 ?1\d{9}$/.test(digits)) digits = "0" + digits.slice(2);
  return digits;
}
function vp(e) {
  const t = {};
  e.name.trim().length < 3 && (t.name = "اكتب اسمك بالكامل");
  const n = normalizePhone(e.phone);
  return (
    /^01[0125][0-9]{8}$/.test(n) ||
      (t.phone = "رقم موبايل مصري، ١١ رقم يبدأ ب ٠١"),
    e.governorate || (t.governorate = "اختار المحافظة"),
    e.address.trim().length < 10 &&
      (t.address = "اكتب العنوان بالتفصيل: الشارع، رقم العمارة، علامة مميزة"),
    t
  );
}
function gp(e, t, n) {
  const r = ["طلب جديد من HAVIX", ""];
  return (
    e.forEach((l, i) => {
      const s = l.product.size ? " (" + l.product.size + ")" : "",
        o =
          effectivePrice(l.product) !== null
            ? Te(effectivePrice(l.product)) +
              (hasOffer(l.product) ? " (بدل " + Te(l.product.price) + ")" : "")
            : "السعر على واتساب";
      r.push(
        ce(String(i + 1)) +
          ". " +
          l.product.name +
          s +
          " — " +
          ce(String(l.qty)) +
          " × " +
          o +
          " = " +
          Te(l.total),
      );
    }),
    r.push("", "إجمالي المنتجات: " + (e.some((l) => effectivePrice(l.product) === null) ? "السعر على واتساب" : Te(n))),
    r.push("التوصيل: يتأكد معاكم حسب المحافظة"),
    r.push("", "الاسم: " + t.name.trim()),
    r.push("الموبايل: " + normalizePhone(t.phone)),
    r.push("المحافظة: " + t.governorate),
    r.push("العنوان: " + t.address.trim()),
    t.notes.trim() && r.push("ملاحظات: " + t.notes.trim()),
    r.join(`
`)
  );
}
function yp(e) {
  return "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(e);
}
// Every WhatsApp button outside the checkout sends the cart and nothing else: no name, no
// phone, no address, nothing typed in the checkout form. The checkout send is the one place
// the customer's own details travel, because there they typed them on purpose.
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
function ui() {
  const e = window.location.hash.replace(/^#\/?/, ""),
    t = Number(window.__HV_PRODUCT__);
  // /p/N.html opens straight on its product, but only until the visitor navigates (any hash, even "#/")
  if (window.location.hash === "" && t && ml(t)) return { name: "product", id: t };
  if (e.startsWith("p/")) {
    const n = Number(e.slice(2));
    return ml(n) ? { name: "product", id: n } : { name: "home" };
  }
  return e === "cart"
    ? { name: "cart" }
    : e === "checkout"
      ? { name: "checkout" }
      : { name: "home" };
}
// ---- head: the title, description and canonical follow the route --------------------
// The static /p/N.html pages carry their own head; when the visitor moves inside the app
// (hash routes) nothing used to change, so every product looked like the home page to a
// browser tab, to a share preview and to a crawler. This keeps them in step.
const HOME_HEAD = {
  title: "HAVIX | بروتينات وأجهزة ومستلزمات الصالونات",
  desc: "HAVIX: بروتينات علاجية للشعر، أجهزة، مستلزمات صالونات ومجموعات عناية. ١٠٩ منتج بسعر واضح، وتوصيل لكل محافظات مصر، والطلب على واتساب.",
};
function hvOrigin() {
  const link = document.head.querySelector('link[rel="canonical"]');
  try {
    if (link && link.href) return new URL(link.href).origin;
  } catch (e) {}
  return window.location.origin;
}
function hvPutMeta(selector, create, attr, value) {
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
function hvSetLd(type, obj) {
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
function hvHeadFor(route, product) {
  const origin = hvOrigin();
  const meta = () =>
    document.createElement("meta");
  const isProduct = route.name === "product" && product;
  let title = HOME_HEAD.title,
    desc = HOME_HEAD.desc,
    url = origin + "/",
    img = origin + "/og-image.jpg",
    robots = "index,follow";
  if (isProduct) {
    const size = product.size ? " " + product.size : "";
    const price = effectivePrice(product);
    title = product.name + size + " | HAVIX";
    desc =
      "HAVIX — " +
      product.name +
      (product.size ? "، " + product.size : "") +
      ". " +
      product.cat +
      "." +
      (price != null ? " السعر " + Vn(price) + " جنيه." : "") +
      " توصيل لكل محافظات مصر والطلب على واتساب.";
    url = origin + "/p/" + product.id;
    img =
      origin +
      "/" +
      String(product.img || "").replace(/^https?:\/\/[^/]+/, "").replace(/^\/+/, "");
  } else if (route.name === "cart") {
    title = "السلة | HAVIX";
    desc = "سلة الطلب في HAVIX: راجع القطع، وكمّل الطلب على واتساب.";
    robots = "noindex,follow";
  } else if (route.name === "checkout") {
    title = "إتمام الطلب | HAVIX";
    desc = "إتمام الطلب في HAVIX على واتساب.";
    robots = "noindex,follow";
  }
  document.title = title;
  hvPutMeta('meta[name="description"]', meta, "content", desc);
  hvPutMeta('meta[name="robots"]', meta, "content", robots);
  hvPutMeta('link[rel="canonical"]', () => document.createElement("link"), "href", url);
  hvPutMeta('meta[property="og:title"]', meta, "content", title);
  hvPutMeta('meta[property="og:description"]', meta, "content", desc);
  hvPutMeta('meta[property="og:url"]', meta, "content", url);
  hvPutMeta('meta[property="og:image"]', meta, "content", img);
  hvSetLd("Organization", {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "HAVIX",
    url: origin + "/",
    logo: origin + "/og-image.jpg",
    areaServed: "EG",
  });
  hvSetLd(
    "Product",
    isProduct
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name + (product.size ? " " + product.size : ""),
          image: [img],
          description: desc,
          category: product.cat,
          sku: String(product.id),
          brand: { "@type": "Brand", name: "HAVIX" },
          ...(effectivePrice(product) != null
            ? {
                offers: {
                  "@type": "Offer",
                  price: effectivePrice(product),
                  priceCurrency: "EGP",
                  availability:
                    stockOf(product) === "out"
                      ? "https://schema.org/OutOfStock"
                      : stockOf(product) === "last"
                        ? "https://schema.org/LimitedAvailability"
                        : "https://schema.org/InStock",
                  itemCondition: "https://schema.org/NewCondition",
                  url: url,
                },
              }
            : {}),
        }
      : null,
  );
}
function Ze(e) {
  return e.name === "product"
    ? "#/p/" + e.id
    : e.name === "cart"
      ? "#/cart"
      : e.name === "checkout"
        ? "#/checkout"
        : "#/";
}
function wp() {
  const [e, t] = _.useState(ui);
  (_.useEffect(() => {
    const i = () => t(ui());
    return (
      window.addEventListener("hashchange", i),
      () => window.removeEventListener("hashchange", i)
    );
  }, []),
    _.useEffect(() => {
      window.scrollTo({ top: 0, behavior: "auto" });
    }, [e]));
  const n = _.useCallback((i) => {
      window.location.hash = Ze(i);
    }, []),
    r = _.useCallback(() => {
      window.history.length > 1
        ? window.history.back()
        : (window.location.hash = "#/");
    }, []),
    l = _.useCallback(() => t(ui()), []);
  return { route: e, go: n, back: r, resync: l };
}
const oi = [
  { key: "all", label: "كل الأسعار", test: () => !0 },
  { key: "u500", label: "أقل من ٥٠٠", test: (e) => e < 500 },
  { key: "500-1000", label: "٥٠٠ – ١٠٠٠", test: (e) => e >= 500 && e <= 1e3 },
  { key: "1000-2000", label: "١٠٠٠ – ٢٠٠٠", test: (e) => e > 1e3 && e <= 2e3 },
  { key: "o2000", label: "أكتر من ٢٠٠٠", test: (e) => e > 2e3 },
];
function fo({ product: e, onOpen: t, onAdd: n, go: r }) {
  return u.jsxs("article", {
    className: "hv-card",
    children: [
      u.jsxs("button", {
        type: "button",
        className: "hv-card-media",
        style: { "--shot": `url("${e.thumb}")` },
        onClick: (l) => t(e, l.currentTarget),
        "aria-label": "اعرض صورة " + e.name + " بالحجم الكامل",
        children: [
          u.jsx("img", {
            src: e.thumb,
            alt: "عبوة " + e.name + (e.size ? "، " + e.size : ""),
            loading: "lazy",
            decoding: "async",
            width: 360,
            height: 480,
          }),
          u.jsx("span", { className: "hv-card-fade", "aria-hidden": "true" }),
          hasOffer(e)
            ? u.jsx("span", {
                className: "hv-off-badge",
                children: offerLabel(e),
              })
            : null,
          stockOf(e) !== "in"
            ? u.jsx("span", {
                className: "hv-stock-badge hv-stock-" + stockOf(e),
                children: stockOf(e) === "out" ? "خلص" : "آخر قطعة",
              })
            : null,
        ],
      }),
      u.jsxs("div", {
        className: "hv-card-body",
        children: [
          u.jsx("h3", {
            className: "hv-card-name",
            children: u.jsx("a", {
              href: Ze({ name: "product", id: e.id }),
              onClick: (l) => {
                (l.preventDefault(), r({ name: "product", id: e.id }));
              },
              children: e.name,
            }),
          }),
          u.jsxs("p", {
            className: "hv-card-cat",
            children: [e.cat, e.size ? " · " + e.size : ""],
          }),
          u.jsxs("div", {
            className: "hv-card-foot",
            children: [
              e.price !== null
                ? hasOffer(e)
                  ? u.jsxs("span", {
                      className: "hv-price hv-price-off",
                      children: [
                        u.jsxs("b", {
                          className: "hv-price-now",
                          children: [Vn(e.offer), u.jsx("i", { children: "ج.م" })],
                        }),
                        u.jsxs("s", {
                          className: "hv-price-old",
                          children: [Vn(e.price), u.jsx("i", { children: "ج.م" })],
                        }),
                      ],
                    })
                  : u.jsxs("span", {
                      className: "hv-price",
                      children: [Vn(e.price), u.jsx("i", { children: "ج.م" })],
                    })
                : u.jsx("span", {
                    className: "hv-price hv-price-na",
                    children: "اسأل على السعر",
                  }),
              u.jsxs("a", {
                className: "hv-order hv-order-sm",
                href: Js(e),
                target: "_blank",
                rel: "noreferrer",
                "aria-label": "اطلب " + e.name + " على واتساب",
                children: [u.jsx(Rl, {}), u.jsx("span", { children: "اطلب" })],
              }),
            ],
          }),
          u.jsxs("button", {
            type: "button",
            className: "hv-add",
            disabled: stockOf(e) === "out",
            onClick: () => n(e),
            "aria-label":
              stockOf(e) === "out"
                ? e.name + " خلص من المخزن"
                : "ضيف " + e.name + " للسلة",
            children:
              stockOf(e) === "out"
                ? "خلص من المخزن"
                : [
                    u.jsx("span", { "aria-hidden": "true", children: "+" }),
                    " ضيف للسلة",
                  ],
          }),
        ],
      }),
    ],
  });
}
function xp() {
  const e = _.useRef(null);
  return (
    _.useLayoutEffect(() => {
      const t = e.current;
      if (
        !t ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        typeof IntersectionObserver > "u" ||
        t.getBoundingClientRect().top < window.innerHeight * 0.9
      )
        return;
      t.dataset.stage = "armed";
      const n = new IntersectionObserver(
        (r) => {
          r.some((l) => l.isIntersecting) &&
            ((t.dataset.stage = "in"), n.disconnect());
        },
        { threshold: 0.15 },
      );
      return (n.observe(t), () => n.disconnect());
    }, []),
    e
  );
}
function kp({ items: e, index: t, anchorTop: n, onClose: r, onMove: l }) {
  const i = e[t],
    s = _.useRef(null),
    o = _.useRef(null),
    [a, c] = _.useState(1),
    [v, h] = _.useState({ x: 0, y: 0 }),
    m = _.useRef({
      pointers: new Map(),
      startX: 0,
      startY: 0,
      startDist: 0,
      startZoom: 1,
      startPan: { x: 0, y: 0 },
      swiped: !1,
      lastTap: 0,
    });
  (_.useEffect(() => {
    (c(1), h({ x: 0, y: 0 }));
  }, [t]),
    _.useEffect(() => {
      var d, f;
      ((d = s.current) == null ||
        d.scrollIntoView({ block: "center", inline: "nearest" }),
        (f = o.current) == null || f.focus({ preventScroll: !0 }));
    }, []),
    _.useEffect(() => {
      const d = { hvLightbox: !0 };
      try {
        history.pushState(d, "");
      } catch {
        return;
      }
      const f = () => r();
      return (
        window.addEventListener("popstate", f),
        () => {
          (window.removeEventListener("popstate", f),
            history.state && history.state.hvLightbox && history.back());
        }
      );
    }, [r]),
    _.useEffect(() => {
      const d = (f) => {
        f.key === "Escape"
          ? (f.preventDefault(), r())
          : (f.key === "ArrowRight" || f.key === "ArrowLeft") &&
            (f.preventDefault(), l(f.key === "ArrowRight" ? t - 1 : t + 1));
      };
      return (
        window.addEventListener("keydown", d),
        () => window.removeEventListener("keydown", d)
      );
    }, [t, r, l]));
  const y = _.useCallback((d, f) => {
      var C;
      const g = (C = s.current) == null ? void 0 : C.getBoundingClientRect();
      if (!g) return d;
      const x = (g.width * (f - 1)) / 2,
        N = (g.height * (f - 1)) / 2;
      return {
        x: Math.max(-x, Math.min(x, d.x)),
        y: Math.max(-N, Math.min(N, d.y)),
      };
    }, []),
    k = (d) => {
      const f = m.current;
      if (
        (f.pointers.set(d.pointerId, { x: d.clientX, y: d.clientY }),
        f.pointers.size === 1)
      )
        ((f.startX = d.clientX),
          (f.startY = d.clientY),
          (f.startPan = v),
          (f.swiped = !1));
      else if (f.pointers.size === 2) {
        const [g, x] = Array.from(f.pointers.values());
        ((f.startDist = Math.hypot(g.x - x.x, g.y - x.y)), (f.startZoom = a));
      }
    },
    S = (d) => {
      const f = m.current;
      if (!f.pointers.has(d.pointerId)) return;
      if (
        (f.pointers.set(d.pointerId, { x: d.clientX, y: d.clientY }),
        f.pointers.size === 2)
      ) {
        const [N, C] = Array.from(f.pointers.values()),
          z = Math.hypot(N.x - C.x, N.y - C.y);
        if (f.startDist > 0) {
          const F = Math.max(1, Math.min(4, (z / f.startDist) * f.startZoom));
          (c(F), h((T) => y(T, F)));
        }
        return;
      }
      const g = d.clientX - f.startX,
        x = d.clientY - f.startY;
      a > 1
        ? h(y({ x: f.startPan.x + g, y: f.startPan.y + x }, a))
        : Math.abs(g) > 12 && Math.abs(g) > Math.abs(x) && (f.swiped = !0);
    },
    O = (d) => {
      const f = m.current,
        g = f.pointers.get(d.pointerId);
      if ((f.pointers.delete(d.pointerId), !g)) return;
      const x = d.clientX - f.startX;
      if (
        (f.pointers.size === 0 &&
          (a > 1
            ? a < 1.15 && (c(1), h({ x: 0, y: 0 }))
            : f.swiped && Math.abs(x) > 48 && l(x > 0 ? t + 1 : t - 1),
          (f.swiped = !1)),
        d.pointerType === "touch" && f.pointers.size === 0)
      ) {
        const N = Date.now();
        N - f.lastTap < 320 && Math.abs(x) < 12
          ? (c((C) => (C > 1 ? 1 : 2.4)), h({ x: 0, y: 0 }), (f.lastTap = 0))
          : (f.lastTap = N);
      }
    },
    p = e.length;
  return u.jsxs("div", {
    className: "hv-lb",
    role: "presentation",
    children: [
      u.jsx("div", {
        className: "hv-lb-backdrop",
        onClick: r,
        "aria-hidden": "true",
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
                    strokeLinecap: "round",
                  }),
                }),
              }),
              u.jsxs("span", {
                className: "hv-lb-count",
                "aria-live": "polite",
                dir: "ltr",
                children: [t + 1, " / ", p],
              }),
            ],
          }),
          u.jsxs("div", {
            className: "hv-lb-stage" + (a > 1 ? " hv-lb-zoomed" : ""),
            children: [
              u.jsx("img", {
                src: i.img,
                alt: "عبوة " + i.name + (i.size ? "، " + i.size : ""),
                width: 680,
                height: 900,
                decoding: "async",
                draggable: !1,
                style: {
                  transform:
                    "translate3d(" +
                    v.x +
                    "px," +
                    v.y +
                    "px,0) scale(" +
                    a +
                    ")",
                },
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
                    strokeLinejoin: "round",
                  }),
                }),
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
                    strokeLinejoin: "round",
                  }),
                }),
              }),
            ],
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
                      effectivePrice(i) !== null ? " · " + Vn(effectivePrice(i)) + " ج.م" : "",
                    ],
                  }),
                ],
              }),
              u.jsxs("a", {
                className: "hv-btn hv-btn-solid hv-lb-order",
                href: Js(i),
                target: "_blank",
                rel: "noreferrer",
                children: [
                  u.jsx(Rl, {}),
                  u.jsx("span", { children: "اطلب على واتساب" }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
const ai = 24;
function Sp({ cart: e, go: t }) {
  const { products: n, categories: r } = Gs(),
    l = _.useMemo(() => ap(n), [n]),
    [i, s] = _.useState("all"),
    [o, a] = _.useState(""),
    [c, v] = _.useState("all"),
    [h, m] = _.useState("default"),
    [y, k] = _.useState(ai),
    [S, O] = _.useState(null),
    [p, d] = _.useState(null),
    f = _.useMemo(() => {
      const P = o.trim(),
        ze = oi.find((Q) => Q.key === c) ?? oi[0],
        xe = n.filter(
          (Q) =>
            // a search covers the whole catalogue; the category chip only filters when the box is empty
            (P !== "" || i === "all" || Q.cat === i) &&
            (P === "" ||
              matchesQuery(haystackOf(Q), P)) &&
            ze.test(effectivePrice(Q) ?? 0),
        );
      if (h === "default") return xe;
      const te = [...xe];
      return (
        h === "cheap" && te.sort((Q, j) => (effectivePrice(Q) ?? 0) - (effectivePrice(j) ?? 0)),
        h === "expensive" && te.sort((Q, j) => (effectivePrice(j) ?? 0) - (effectivePrice(Q) ?? 0)),
        h === "name" && te.sort((Q, j) => Q.name.localeCompare(j.name, "ar")),
        te
      );
    }, [n, i, o, c, h]);
  _.useEffect(() => {
    k(ai);
  }, [n, i, o, c, h]);
  const g = _.useCallback(
      (P) => {
        e.add(P.id, 1);
      },
      [e],
    ),
    x = _.useMemo(() => {
      const P = (te) =>
          [...te].sort(
            (Q, j) => (effectivePrice(j) ?? 0) - (effectivePrice(Q) ?? 0) || Q.id - j.id,
          ),
        ze = P(n.filter((te) => te.cat === "البروتينات")).slice(0, 4),
        xe = P(n.filter((te) => te.cat.startsWith("مجموعة"))).slice(0, 2);
      return [...ze, ...xe];
    }, [n]),
    N = xp(),
    C = i === "all" && o.trim() === "" && c === "all" && h === "default",
    z = f.slice(0, y),
    F = f.length - z.length,
    T = _.useCallback(
      (P, ze) => {
        const xe = f.findIndex((j) => j.id === P.id);
        if (xe < 0) return;
        const te = ze.getBoundingClientRect(),
          Q = te.top + window.scrollY + te.height / 2;
        O({ index: xe, anchorTop: Q });
      },
      [f],
    ),
    we = _.useCallback(() => O(null), []),
    Nt = _.useCallback(
      (P) => {
        if (f.length === 0) return;
        const ze = (P + f.length) % f.length;
        O((xe) => xe && { ...xe, index: ze });
      },
      [f.length],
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
                    strokeWidth: "1.6",
                  }),
                  u.jsx("path", {
                    d: "M16 16l4.2 4.2",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round",
                  }),
                ],
              }),
              u.jsx("input", {
                type: "search",
                value: o,
                onChange: (P) => a(P.target.value),
                placeholder: "ابحث باسم المنتج",
                "aria-label": "ابحث باسم المنتج",
                enterKeyHint: "search",
              }),
            ],
          }),
          u.jsxs("p", {
            className: "hv-count",
            "aria-live": "polite",
            children: [ce(String(f.length)), " منتج"],
          }),
        ],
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
                children: oi.map((P) =>
                  u.jsx("option", { value: P.key, children: P.label }, P.key),
                ),
              }),
            ],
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
                    children: "الترتيب الأصلي",
                  }),
                  u.jsx("option", { value: "cheap", children: "الأرخص الأول" }),
                  u.jsx("option", {
                    value: "expensive",
                    children: "الأغلى الأول",
                  }),
                  u.jsx("option", { value: "name", children: "الاسم أبجدياً" }),
                ],
              }),
            ],
          }),
        ],
      }),
      u.jsx(Rail, {
        label: "أقسام المنتجات",
        resetKey: o.trim() !== "",
        children: u.jsxs("div", {
          className: "hv-chips",
          "data-rail-items": "",
          children: [
          u.jsxs("button", {
            type: "button",
            className: "hv-chip",
            "aria-pressed": o.trim() !== "" || i === "all",
            onClick: () => {
              s("all");
              if (o.trim() !== "") a("");
            },
            children: ["الكل", u.jsx("i", { children: ce(String(n.length)) })],
          }),
          r.map((P) =>
            u.jsxs(
              "button",
              {
                type: "button",
                className: "hv-chip",
                "aria-pressed": o.trim() === "" && i === P,
                onClick: () => {
                  if (o.trim() !== "") a("");
                  s(P);
                },
                children: [
                  P,
                  u.jsx("i", { children: ce(String(l.get(P) ?? 0)) }),
                ],
              },
              P,
            ),
          ),
        ],
        }),
      }),
      C && x.length > 0
        ? u.jsxs("section", {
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
                      children: "مختارات HAVIX المميزة",
                    }),
                    u.jsx("p", {
                      className: "hv-featured-sub",
                      children: "بروتينات ومجموعات من أعلى فئة في الكتالوج.",
                    }),
                  ],
                }),
              }),
              u.jsx("div", {
                className: "hv-featured-grid",
                children: x.map((P, ze) =>
                  u.jsx(
                    "div",
                    {
                      className: "hv-featured-cell",
                      style: { "--i": ze },
                      children: u.jsx(fo, {
                        product: P,
                        onOpen: T,
                        onAdd: g,
                        go: t,
                      }),
                    },
                    "featured-" + P.id,
                  ),
                ),
              }),
            ],
          })
        : null,
      f.length === 0
        ? u.jsx("p", {
            className: "hv-empty",
            children:
              "مفيش منتج بالاسم دا. جرّب كلمة تانية أو ابعت لنا على واتساب.",
          })
        : u.jsx("div", {
            className: "hv-grid",
            children: z.map((P) =>
              u.jsx(fo, { product: P, onOpen: T, onAdd: g, go: t }, P.id),
            ),
          }),
      F > 0
        ? u.jsx("div", {
            className: "hv-more",
            children: u.jsxs("button", {
              type: "button",
              className: "hv-more-btn",
              onClick: () => k((P) => P + ai),
              children: [
                "شوف باقي المنتجات",
                u.jsx("span", { children: ce(String(F)) }),
              ],
            }),
          })
        : null,
      S
        ? u.jsx(kp, {
            items: f,
            index: S.index,
            anchorTop: S.anchorTop,
            onClose: we,
            onMove: Nt,
          })
        : null,
    ],
  });
}
const Pr = {
    1: {
      features: [
        "بيرطب الشعر بعمق وبيسيبه ناعم وبلمعة طبيعية.",
        "بيغذي الشعر من الداخل وبيقلل التقصف والتكسر.",
        "البروتينات والكولاجين اللي فيه بيساعدوا على إعادة بناء ألياف الشعر التالف.",
        "بيحمي الشعر من الحرارة والملوثات والعوامل الخارجية.",
        "من غير فورمالين.",
      ],
      usage: ["للاستخدام الاحترافي."],
    },
    2: {
      features: [
        "بوتوكس شعر بخلاصة الكافيار والكولاجين والسيراميد.",
        "غني بحمض الهيالورونيك.",
      ],
      usage: ["للاستخدام الاحترافي."],
    },
    3: {
      features: ["فيلر بخلاصة الكولاجين والسيراميد.", "من غير فورمالين."],
      usage: ["للاستخدام الاحترافي."],
    },
    4: {
      features: [
        "ترميم للشعر بخلاصة البيوتين والكولاجين ومستخلص الكافيار.",
        "بيرطب الشعر وبيدي لمعة وترميم.",
        "من غير فورمالين.",
      ],
      usage: ["للاستخدام الاحترافي."],
    },
    5: {
      features: [
        "إصلاح عميق: بيعالج التلف من الجذور لحد الأطراف.",
        "ترطيب مكثف: بيرطب الشعر الجاف والمتقصف وبيسيبه ناعم ولامع.",
        "تقوية وحماية: بيقوي الشعر من الداخل وبيحميه من العوامل الخارجية.",
        "من غير سلفات ومن غير فورمالدهيد.",
      ],
      usage: [
        "مناسب لجميع أنواع الشعر: المجعد أو المموج، الناعم والمستقيم، الجاف والمتقصف، المصبوغ أو المعالج، الضعيف والباهت.",
      ],
    },
    6: {
      features: [
        "كافيار: بيغذي الشعر وبيرجع له حيويته.",
        "كولاجين: بيقوي البنية الداخلية ويقلل التقصف.",
        "أفوكادو: بيرطب بعمق وبيدي نعومة ولمعان.",
        "فيتامينات A و D و C: بتحمي الشعر وبتديه صحة وإشراق.",
        "بيقلل الهيشان والتجعد وبيسهل التصفيف.",
      ],
      usage: ["مناسب لجميع أنواع الشعر.", "للاستخدام الاحترافي."],
    },
    7: {
      features: [
        "بتقنية النانو.",
        "بيقوي الشعر من الجذور.",
        "بيدي لمعان صحي بيدوم.",
        "فيه كيراتين مركز وزيت خروع.",
        "بيقلل حجم الشعر وبيخليه أكثر انسيابية.",
        "من غير فورمالين.",
      ],
      usage: ["مناسب لجميع أنواع الشعر.", "للاستخدام الاحترافي."],
    },
    8: {
      features: [
        "ترميم من الداخل: بيصلح التلف وبيعيد بناء الشعر من الجذور للأطراف.",
        "ترطيب عميق: بيدي نعومة ولمعان.",
        "بخلاصة الكولاجين والسيراميد والكافيار.",
      ],
      usage: ["للاستخدام الاحترافي."],
    },
    9: {
      features: [
        "نعومة وانسيابية للشعر.",
        "حماية من الهيشان والتقصف.",
        "ترطيب عميق ولمعان طبيعي.",
        "بيقلل حجم الشعر في خطوة واحدة.",
        "من غير فورمالين.",
      ],
      usage: ["مناسب لجميع أنواع الشعر.", "للاستخدام الاحترافي."],
    },
    10: {
      features: [
        "تنعيم عميق: بيغذي الشعر وبيديه نعومة.",
        "بيدي لمعان صحي وإطلالة حلوة.",
        "فيه زيوت طبيعية: زيت جوز الهند وزيت الخروع.",
        "من غير فورمالين.",
      ],
    },
    11: {
      features: [
        "بيقوي جذور الشعر وبيقلل من التساقط والتقصف.",
        "زيت الأرجان الطبيعي: بيغذي الشعر بعمق وبيدي نعومة ولمعان.",
        "غني بفيتامين E اللي بيحمي الشعر من التلف.",
        "من غير سلفات.",
      ],
      usage: ["مناسب لجميع أنواع الشعر."],
    },
    12: {
      features: [
        "ترميم عميق: بيصلح الشعر التالف وبيعيد بناءه من الداخل.",
        "تنعيم وانسيابية: بيدي ملمس ناعم وإطلالة صحية.",
        "بيحمي الشعر من الحرارة والعوامل الخارجية.",
        "سيراميد وبوتوكس في تركيبة واحدة.",
      ],
      usage: ["للاستخدام الاحترافي."],
    },
  },
  jp = {
    البروتينات:
      "بروتين علاجي للشعر بتركيز الصالونات، للاستخدام في البيت أو في الصالون.",
    "مجموعة العناية-نص لتر":
      "مجموعة عناية بالشعر بحجم نص لتر، مناسبة للتجربة أو للسفر.",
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
    الرفايع: "من رفايع الصالون.",
  };
function Np({ value: e, onChange: t }) {
  return u.jsxs("div", {
    className: "hv-qty",
    role: "group",
    "aria-label": "الكمية",
    children: [
      u.jsx("button", {
        type: "button",
        onClick: () => t(e - 1),
        "aria-label": "قلل الكمية",
        disabled: e <= 1,
        children: "−",
      }),
      u.jsx("span", { "aria-live": "polite", children: ce(String(e)) }),
      u.jsx("button", {
        type: "button",
        onClick: () => t(e + 1),
        "aria-label": "زود الكمية",
        children: "+",
      }),
    ],
  });
}
function Cp({ product: e, cart: t, go: n, back: r }) {
  const [l, i] = _.useState(1),
    [s, o] = _.useState(!1);
  _.useEffect(() => {
    (i(1), o(!1));
  }, [e.id]);
  const a = _.useMemo(
      () =>
        Gs()
          .products.filter((h) => h.cat === e.cat && h.id !== e.id)
          .slice(0, 4),
      [e],
    ),
    c = jp[e.cat] ?? "من كتالوج HAVIX.";
  function v() {
    (t.add(e.id, l), o(!0), window.setTimeout(() => o(!1), 2200));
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
              strokeLinejoin: "round",
            }),
          }),
          u.jsx("span", { children: "رجوع" }),
        ],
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
                width: 680,
                height: 900,
                decoding: "async",
              }),
              hasOffer(e)
                ? u.jsx("span", {
                    className: "hv-off-badge hv-off-badge-pdp",
                    children: offerLabel(e),
                  })
                : null,
            ],
          }),
          u.jsxs("div", {
            className: "hv-pdp-info",
            children: [
              u.jsx("p", { className: "hv-eyebrow", children: e.cat }),
              u.jsx("h1", { className: "hv-pdp-title", children: e.name }),
              e.latin
                ? u.jsx("p", { className: "hv-pdp-latin", children: e.latin })
                : null,
              e.price !== null
                ? u.jsxs("p", {
                    className: "hv-pdp-price",
                    children: [
                      Te(effectivePrice(e)),
                      u.jsx("i", { children: e.size ? " · " + e.size : "" }),
                      hasOffer(e)
                        ? u.jsx("s", { children: "بدل " + Te(e.price) })
                        : null,
                    ],
                  })
                : u.jsx("p", {
                    className: "hv-pdp-price",
                    children: "السعر على واتساب",
                  }),
              u.jsxs("p", {
                className: "hv-pdp-lede",
                children: [e.note ? e.note + ". " : "", c],
              }),
              stockOf(e) !== "in"
                ? u.jsx("p", {
                    className: "hv-stock-line hv-stock-" + stockOf(e),
                    children:
                      stockOf(e) === "out" ? "خلص من المخزن" : "آخر قطعة",
                  })
                : null,
              u.jsxs("div", {
                className: "hv-pdp-buy",
                children: [
                  u.jsx(Np, {
                    value: l,
                    onChange: (h) => i(Math.max(1, Math.min(20, h))),
                  }),
                  u.jsx("button", {
                    type: "button",
                    className: "hv-btn hv-btn-solid hv-pdp-add",
                    disabled: stockOf(e) === "out",
                    onClick: v,
                    children:
                      stockOf(e) === "out"
                        ? "خلص من المخزن"
                        : s
                          ? "اتضاف للسلة ✓"
                          : "ضيف للسلة",
                  }),
                ],
              }),
              u.jsxs("a", {
                className: "hv-pdp-wa",
                href: Js(e),
                target: "_blank",
                rel: "noreferrer",
                children: [
                  u.jsx(Rl, {}),
                  u.jsx("span", { children: "أو اطلبه على واتساب على طول" }),
                ],
              }),
              Pr[e.id]
                ? u.jsxs("div", {
                    className: "hv-pdp-notes",
                    children: [
                      u.jsxs("section", {
                        className: "hv-note-block",
                        children: [
                          u.jsx("h2", {
                            className: "hv-note-title",
                            children: "المميزات",
                          }),
                          u.jsx("ul", {
                            className: "hv-note-list",
                            children: Pr[e.id].features.map((h) =>
                              u.jsx("li", { children: h }, h),
                            ),
                          }),
                        ],
                      }),
                      Pr[e.id].usage
                        ? u.jsxs("section", {
                            className: "hv-note-block",
                            children: [
                              u.jsx("h2", {
                                className: "hv-note-title",
                                children: "طريقة الاستخدام",
                              }),
                              u.jsx("ul", {
                                className: "hv-note-list",
                                children: Pr[e.id].usage.map((h) =>
                                  u.jsx("li", { children: h }, h),
                                ),
                              }),
                            ],
                          })
                        : null,
                    ],
                  })
                : null,
              u.jsxs("dl", {
                className: "hv-pdp-details",
                children: [
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "القسم" }),
                      u.jsx("dd", { children: e.cat }),
                    ],
                  }),
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "الحجم" }),
                      u.jsx("dd", {
                        children: e.size ?? "زي ما هو موضح في الصورة",
                      }),
                    ],
                  }),
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "السعر" }),
                      u.jsx("dd", {
                        children: e.price !== null ? Te(effectivePrice(e)) : "على واتساب",
                      }),
                    ],
                  }),
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "التوصيل" }),
                      u.jsx("dd", {
                        children: "لكل محافظات مصر، ويتأكد معاكم على واتساب",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      a.length > 0
        ? u.jsxs("section", {
            className: "hv-pdp-related",
            children: [
              u.jsx("h2", {
                className: "hv-section-title hv-pdp-related-title",
                children: "من نفس القسم",
              }),
              u.jsx("ul", {
                className: "hv-pdp-related-list",
                children: a.map((h) =>
                  u.jsx(
                    "li",
                    {
                      children: u.jsxs("a", {
                        href: Ze({ name: "product", id: h.id }),
                        onClick: (m) => {
                          (m.preventDefault(),
                            n({ name: "product", id: h.id }));
                        },
                        children: [
                          u.jsx("img", {
                            src: h.thumb,
                            alt: "عبوة " + h.name,
                            width: 120,
                            height: 160,
                            loading: "lazy",
                            decoding: "async",
                          }),
                          u.jsx("span", {
                            className: "hv-pdp-related-name",
                            children: h.name,
                          }),
                          u.jsx("span", {
                            className: "hv-pdp-related-price",
                            children:
                              h.price !== null ? Te(effectivePrice(h)) : "على واتساب",
                          }),
                        ],
                      }),
                    },
                    h.id,
                  ),
                ),
              }),
            ],
          })
        : null,
    ],
  });
}
function Ep({ value: e, onChange: t }) {
  return u.jsxs("div", {
    className: "hv-qty",
    role: "group",
    "aria-label": "الكمية",
    children: [
      u.jsx("button", {
        type: "button",
        onClick: () => t(e - 1),
        "aria-label": "قلل الكمية",
        children: "−",
      }),
      u.jsx("span", { "aria-live": "polite", children: ce(String(e)) }),
      u.jsx("button", {
        type: "button",
        onClick: () => t(e + 1),
        "aria-label": "زود الكمية",
        children: "+",
      }),
    ],
  });
}
function zp({ cart: e, go: t, back: n }) {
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
              strokeLinejoin: "round",
            }),
          }),
          u.jsx("span", { children: "رجوع" }),
        ],
      }),
      u.jsx("h1", { className: "hv-cart-title", children: "السلة" }),
      e.lines.length === 0
        ? u.jsxs("div", {
            className: "hv-cart-empty",
            children: [
              u.jsx("p", { children: "السلة فاضية لسه." }),
              u.jsx("button", {
                type: "button",
                className: "hv-btn hv-btn-solid",
                onClick: () => t({ name: "home" }),
                children: "شوف المنتجات",
              }),
            ],
          })
        : u.jsxs(u.Fragment, {
            children: [
              u.jsx("ul", {
                className: "hv-cart-list",
                children: e.lines.map((r) =>
                  u.jsxs(
                    "li",
                    {
                      className: "hv-cart-line",
                      children: [
                        u.jsx("img", {
                          src: r.product.thumb,
                          alt: "عبوة " + r.product.name,
                          width: 90,
                          height: 120,
                          loading: "lazy",
                          decoding: "async",
                        }),
                        u.jsxs("div", {
                          className: "hv-cart-line-main",
                          children: [
                            u.jsxs("div", {
                              className: "hv-cart-line-name",
                              children: [
                                u.jsx("a", {
                                  href: Ze({ name: "product", id: r.id }),
                                  onClick: (l) => {
                                    (l.preventDefault(),
                                      t({ name: "product", id: r.id }));
                                  },
                                  children: r.product.name,
                                }),
                                r.product.size
                                  ? u.jsx("span", {
                                      className: "hv-cart-line-size",
                                      children: r.product.size,
                                    })
                                  : null,
                              ],
                            }),
                            u.jsxs("p", {
                              className: "hv-cart-line-price",
                              children: [
                                r.product.price === null
                                  ? u.jsx("span", { children: "السعر على واتساب" })
                                  : hasOffer(r.product)
                                    ? [
                                        u.jsx(
                                          "s",
                                          {
                                            className: "hv-cart-line-old",
                                            children: Te(r.product.price),
                                          },
                                          "old",
                                        ),
                                        u.jsx(
                                          "span",
                                          {
                                            className: "hv-cart-line-sep",
                                            "aria-hidden": "true",
                                            children: "·",
                                          },
                                          "sep",
                                        ),
                                        u.jsx(
                                          "span",
                                          {
                                            className: "hv-cart-line-off",
                                            children: offerLabel(r.product),
                                          },
                                          "off",
                                        ),
                                        u.jsx(
                                          "b",
                                          {
                                            className: "hv-cart-line-now",
                                            children: Te(effectivePrice(r.product)),
                                          },
                                          "now",
                                        ),
                                      ]
                                    : u.jsx("span", {
                                        children: Te(effectivePrice(r.product)),
                                      }),
                              ],
                            }),
                            u.jsxs("div", {
                              className: "hv-cart-line-actions",
                              children: [
                                u.jsx(Ep, {
                                  value: r.qty,
                                  onChange: (l) => e.setQty(r.id, l),
                                }),
                                u.jsx("button", {
                                  type: "button",
                                  className: "hv-cart-remove",
                                  onClick: () => e.remove(r.id),
                                  children: "شيل",
                                }),
                              ],
                            }),
                          ],
                        }),
                        u.jsx("p", {
                          className: "hv-cart-line-total",
                          children:
                            effectivePrice(r.product) === null
                              ? "—"
                              : Te(r.total),
                        }),
                      ],
                    },
                    r.id,
                  ),
                ),
              }),
              u.jsxs("div", {
                className: "hv-cart-sum",
                children: [
                  u.jsxs("p", {
                    children: [
                      u.jsx("span", { children: "عدد القطع" }),
                      u.jsx("b", { children: ce(String(e.count)) }),
                    ],
                  }),
                  e.saved > 0
                    ? u.jsxs("p", {
                        className: "hv-cart-sum-saved",
                        children: [
                          u.jsx("span", { children: "الإجمالي قبل الخصم" }),
                          u.jsx("b", { children: Te(e.before) }),
                        ],
                      })
                    : null,
                  e.saved > 0
                    ? u.jsxs("p", {
                        className: "hv-cart-sum-saved",
                        children: [
                          u.jsx("span", { children: "خصم العروض" }),
                          u.jsx("b", { children: "− " + Te(e.saved) }),
                        ],
                      })
                    : null,
                  u.jsxs("p", {
                    className: "hv-cart-sum-total",
                    children: [
                      u.jsx("span", { children: "إجمالي المنتجات" }),
                      u.jsx("b", {
                        children: e.unknownPrice
                          ? "السعر على واتساب"
                          : Te(e.subtotal),
                      }),
                    ],
                  }),
                  u.jsx("p", {
                    className: "hv-cart-sum-note",
                    children:
                      "التوصيل بيتحدد حسب المحافظة، ونأكده معاكم على واتساب.",
                  }),
                ],
              }),
              u.jsxs("div", {
                className: "hv-cart-actions",
                children: [
                  u.jsx("button", {
                    type: "button",
                    className: "hv-btn hv-btn-solid",
                    onClick: () => t({ name: "checkout" }),
                    children: "كمّل الطلب",
                  }),
                  u.jsx("button", {
                    type: "button",
                    className: "hv-btn hv-btn-ghost",
                    onClick: () => t({ name: "home" }),
                    children: "ضيف منتجات تانية",
                  }),
                ],
              }),
            ],
          }),
    ],
  });
}
function _p({ cart: e, go: t, back: n }) {
  const [r, l] = _.useState(mp),
    [i, s] = _.useState(!1),
    [sentOrder, setSentOrder] = _.useState(null),
    c = _.useMemo(() => vp(r), [r]),
    v = Object.keys(c).length === 0,
    h = _.useMemo(() => gp(e.lines, r, e.subtotal), [e.lines, e.subtotal, r]);
  function m(y) {
    return {
      value: r[y],
      onChange: (k) => l((S) => ({ ...S, [y]: k.target.value })),
    };
  }
  if (sentOrder)
    return u.jsxs("div", {
      className: "hv-cart hv-checkout",
      children: [
        u.jsx("h1", { className: "hv-cart-title", children: "الطلب اتبعت" }),
        u.jsxs("div", {
          className: "hv-cart-empty",
          children: [
            u.jsx("p", {
              children:
                "فتحنا واتساب برسالة الطلب. لو مفتحش لوحده، اضغط الزرار ده:",
            }),
            u.jsx("a", {
              className: "hv-btn hv-btn-solid",
              href: sentOrder.href,
              target: "_blank",
              rel: "noreferrer",
              children: "افتح واتساب تاني",
            }),
            u.jsx("p", {
              className: "hv-cart-sum-note",
              children: "السلة اتفضت. لو الطلب مابعتهوش، رجّعه من هنا.",
            }),
            u.jsxs("div", {
              className: "hv-cart-actions",
              children: [
                u.jsx("button", {
                  type: "button",
                  className: "hv-btn hv-btn-ghost",
                  onClick: () => {
                    (e.restore(sentOrder.lines), setSentOrder(null));
                  },
                  children: "رجّع السلة",
                }),
                u.jsx("button", {
                  type: "button",
                  className: "hv-btn hv-btn-solid",
                  onClick: () => t({ name: "home" }),
                  children: "شوف منتجات تانية",
                }),
              ],
            }),
          ],
        }),
      ],
    });
  return e.lines.length === 0
    ? u.jsxs("div", {
        className: "hv-cart",
        children: [
          u.jsx("button", {
            type: "button",
            className: "hv-back",
            onClick: n,
            children: u.jsx("span", { children: "رجوع" }),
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
                children: "شوف المنتجات",
              }),
            ],
          }),
        ],
      })
    : u.jsxs("div", {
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
                  strokeLinejoin: "round",
                }),
              }),
              u.jsx("span", { children: "رجوع للسلة" }),
            ],
          }),
          u.jsxs("header", {
            className: "hv-checkout-head",
            children: [
              u.jsx("h1", {
                className: "hv-cart-title",
                children: "بيانات التوصيل",
              }),
              u.jsx("p", {
                className: "hv-checkout-lede",
                children:
                  "اكتب بياناتك، ونبعت الطلب على واتساب برسالة فيها المنتجات والكميات والإجمالي. مفيش دفع أونلاين.",
              }),
            ],
          }),
          u.jsxs("div", {
            className: "hv-checkout-grid",
            children: [
              u.jsxs("div", {
                className: "hv-checkout-form",
                children: [
                  u.jsx("h2", {
                    className: "hv-checkout-card-title",
                    children: "بياناتك",
                  }),
                  u.jsxs("form", {
                    className: "hv-form",
                    onSubmit: (y) => y.preventDefault(),
                    noValidate: !0,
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
                            "aria-invalid": i && !!c.name,
                          }),
                          i && c.name ? u.jsx("i", { children: c.name }) : null,
                        ],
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
                            ...m("phone"),
                            "aria-invalid": i && !!c.phone,
                          }),
                          i && c.phone ? u.jsx("i", { children: c.phone }) : null,
                        ],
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
                                children: "اختار المحافظة",
                              }),
                              hp.map((y) =>
                                u.jsx("option", { value: y, children: y }, y),
                              ),
                            ],
                          }),
                          i && c.governorate
                            ? u.jsx("i", { children: c.governorate })
                            : null,
                        ],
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
                            "aria-invalid": i && !!c.address,
                          }),
                          i && c.address ? u.jsx("i", { children: c.address }) : null,
                        ],
                      }),
                      u.jsxs("label", {
                        className: "hv-field hv-field-wide",
                        children: [
                          u.jsx("span", { children: "ملاحظات (اختياري)" }),
                          u.jsx("textarea", {
                            name: "notes",
                            rows: 2,
                            placeholder: "أي حاجة تحب تقولها عن الطلب",
                            ...m("notes"),
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              u.jsxs("aside", {
                className: "hv-checkout-sum",
                children: [
                  u.jsx("h2", {
                    className: "hv-checkout-card-title",
                    children: "طلبك",
                  }),
                  u.jsx("ul", {
                    className: "hv-checkout-lines",
                    children: e.lines.map((y) =>
                      u.jsxs(
                        "li",
                        {
                          className: "hv-checkout-line",
                          children: [
                            u.jsx("img", {
                              src: y.product.thumb,
                              alt: "عبوة " + y.product.name,
                              width: 46,
                              height: 46,
                              loading: "lazy",
                              decoding: "async",
                            }),
                            u.jsxs("div", {
                              className: "hv-checkout-line-main",
                              children: [
                                u.jsx("b", { children: y.product.name }),
                                u.jsxs("span", {
                                  children: [
                                    y.product.size ? y.product.size + " · " : "",
                                    ce(String(y.qty)) + " × ",
                                    effectivePrice(y.product) != null
                                      ? Te(effectivePrice(y.product))
                                      : "السعر على واتساب",
                                  ],
                                }),
                              ],
                            }),
                            u.jsx("em", {
                              children:
                                effectivePrice(y.product) === null
                                  ? "—"
                                  : Te(y.total),
                            }),
                          ],
                        },
                        y.id,
                      ),
                    ),
                  }),
                  u.jsxs("div", {
                    className: "hv-checkout-totals",
                    children: [
                      e.saved > 0
                        ? u.jsxs("p", {
                            children: [
                              u.jsx("span", { children: "الإجمالي قبل الخصم" }),
                              u.jsx("b", { children: Te(e.before) }),
                            ],
                          })
                        : null,
                      e.saved > 0
                        ? u.jsxs("p", {
                            children: [
                              u.jsx("span", { children: "خصم العروض" }),
                              u.jsx("b", { children: "− " + Te(e.saved) }),
                            ],
                          })
                        : null,
                      u.jsxs("p", {
                        className: "hv-checkout-total",
                        children: [
                          u.jsx("span", { children: "إجمالي المنتجات" }),
                          u.jsx("b", {
                            children: e.unknownPrice
                              ? "السعر على واتساب"
                              : Te(e.subtotal),
                          }),
                        ],
                      }),
                    ],
                  }),
                  u.jsxs("a", {
                    className: "hv-btn hv-btn-solid hv-checkout-send",
                    href: v ? yp(h) : "#/checkout",
                    target: "_blank",
                    rel: "noreferrer",
                    onClick: (y) => {
                      if ((s(!0), !v)) {
                        y.preventDefault();
                        return;
                      }
                      // the order is going to WhatsApp now: keep a copy for undo, then empty the cart
                      setSentOrder({
                        href: yp(h),
                        lines: e.lines.map((line) => ({ id: line.id, qty: line.qty })),
                      });
                      e.clear();
                    },
                    children: [
                      u.jsx(Rl, {}),
                      u.jsx("span", { children: "أرسل الطلب على واتساب" }),
                    ],
                  }),
                  i && !v
                    ? u.jsx("p", {
                        className: "hv-checkout-hint",
                        children: "لسه فيه بيانات ناقصة فوق.",
                      })
                    : null,
                  u.jsx("p", {
                    className: "hv-checkout-note",
                    children:
                      "التوصيل بيتحدد حسب المحافظة، ونأكده معاكم على واتساب.",
                  }),
                ],
              }),
            ],
          }),
          i && !v
            ? u.jsx("p", {
                className: "hv-checkout-hint",
                children: "لسه فيه بيانات ناقصة فوق.",
              })
            : null,
        ],
      });
}
const Pp = caviarPhoto;
// shop phone as customers dial it (the WhatsApp number without the 20 country code)
function displayPhone() {
  return "0" + waNumber().replace(/^20/, "");
}
function Ln() {
  return u.jsx("svg", {
    className: "hv-wa",
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    focusable: "false",
    children: u.jsx("path", {
      fill: "currentColor",
      d: "M12.04 2.4a9.5 9.5 0 0 0-8.1 14.44L2.4 21.6l4.88-1.5a9.5 9.5 0 1 0 4.76-17.7Zm0 1.72a7.78 7.78 0 0 1 6.6 11.88 7.78 7.78 0 0 1-10.9 2.3l-.3-.19-2.86.88.88-2.8-.2-.3A7.78 7.78 0 0 1 12.04 4.12Zm-3.1 3.5c-.18 0-.46.06-.7.32-.24.26-.9.88-.9 2.12 0 1.24.9 2.44 1.02 2.6.12.16 1.72 2.74 4.24 3.72 2.1.82 2.52.66 2.98.62.46-.04 1.48-.6 1.7-1.2.2-.58.2-1.08.14-1.18-.06-.1-.22-.16-.46-.28-.24-.12-1.44-.7-1.66-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.42-1.34-1.66-.14-.24-.02-.38.1-.5.12-.12.28-.32.42-.48.14-.16.18-.28.28-.46.1-.18.04-.34-.02-.46-.06-.12-.54-1.32-.74-1.8-.18-.44-.36-.44-.5-.45h-.46Z",
    }),
  });
}
function Lr() {
  return u.jsx("div", {
    className: "hv-rule",
    "data-reveal": !0,
    "aria-hidden": "true",
    children: u.jsx("svg", {
      viewBox: "0 0 1000 2",
      preserveAspectRatio: "none",
      children: u.jsx("path", { d: "M0 1H1000" }),
    }),
  });
}
function CampaignBanner({ onShop }) {
  const { products, campaigns } = Gs();
  // the figure is read off the resolved prices, never typed, so it cannot promise more
  // than the cards actually give
  const text = bannerText(products, campaigns);
  if (!text) return null;
  return u.jsx("aside", {
    className: "hv-campaign",
    role: "note",
    children: u.jsx("strong", { className: "hv-campaign-title", children: text }),
  });
}
function ho({ count: e }) {
  return u.jsx("div", {
    className: "hv-motes",
    "aria-hidden": "true",
    children: Array.from({ length: e }, (t, n) =>
      u.jsx("i", { className: "hv-mote hv-mote-" + (n + 1) }, n),
    ),
  });
}
function Lp(e) {
  const t = _.useRef(null),
    n = _.useRef(null),
    r = _.useRef(!0);
  return (
    _.useEffect(() => {
      const l = t.current;
      if (!l) return;
      if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        typeof IntersectionObserver > "u"
      ) {
        l.querySelectorAll("[data-reveal]").forEach((a) =>
          a.classList.add("hv-in", "hv-instant"),
        );
        return;
      }
      n.current ||
        (n.current = new IntersectionObserver(
          (a) => {
            (a.forEach((c) => {
              var v;
              c.isIntersecting &&
                (c.target.classList.add("hv-in"),
                r.current && c.target.classList.add("hv-instant"),
                (v = n.current) == null || v.unobserve(c.target));
            }),
              (r.current = !1));
          },
          { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
        ));
      const s = () => {
        Array.from(l.querySelectorAll("[data-reveal]:not(.hv-in)")).forEach(
          (c) => {
            var v;
            return (v = n.current) == null ? void 0 : v.observe(c);
          },
        );
      };
      s();
      const o = new MutationObserver(s);
      return (
        o.observe(l, { childList: !0, subtree: !0 }),
        () => o.disconnect()
      );
    }, [e]),
    _.useEffect(
      () => () => {
        var l;
        return (l = n.current) == null ? void 0 : l.disconnect();
      },
      [],
    ),
    t
  );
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
function Tp({ cart: e }) {
  const hidden = useHideOnScrollDown();

  return u.jsxs("a", {
    className: "hv-sticky-wa" + (hidden ? " hv-sticky-hidden" : ""),
    tabIndex: hidden ? -1 : void 0,
    href: cartWaHref(e),
    target: "_blank",
    rel: "noreferrer",
    "aria-label": e.count > 0 ? "اطلب السلة على واتساب" : "اطلب على واتساب",
    children: [
      u.jsx(Ln, {}),
      u.jsx("span", { children: "اطلب" }),
      e.count > 0
        ? u.jsx("i", {
            className: "hv-sticky-count",
            children: ce(String(e.count)),
          })
        : null,
    ],
  });
}
const mo = 14;
function Rp({ go: e }) {
  const { products: t, campaigns } = Gs();
  if (t.length === 0) return null;
  const n = Math.max(1, Math.floor(t.length / mo)),
    r = t.filter((l, i) => i % n === 0).slice(0, mo);
  // One slot, two fills: while a campaign is running the row shows the discounted
  // products, otherwise it shows the featured picks. Same component either way.
  // capped: a site-wide campaign used to put all 109 products in the strip three times over
  const deals = t.filter(hasOffer).slice(0, mo);
  // normalizeCampaign only yields a campaign while one is switched on in admin
  const showDeals = !!(campaigns && campaigns.some((c) => campaignLive(c)) && deals.length >= 2);
  // the picks he makes in admin, in his order; empty means the automatic spread
  const picks = Gs().featured.map((id) => ml(id)).filter((x) => !!x);
  const row = showDeals ? deals : picks.length ? picks : r;
  // fixed heading on purpose: the campaign title already shows in the banner under the header
  const headLabel = showDeals ? "خصومات HAVIX" : "مختارات من HAVIX";
  const need = showDeals ? 2 : picks.length ? 1 : 4;
  // he can hide the strip from التحكم; a running campaign still shows, because a sale is
  // a promise the site is making right now
  if (!showDeals && Gs().featuredOn === false) return null;
  return row.length < need
    ? null
    : u.jsxs("section", {
        className: "hv-band",
        "aria-label": headLabel,
        children: [
          u.jsxs("div", {
            className: "hv-band-head",
            children: [
              u.jsx("p", {
                className: "hv-band-label",
                children: headLabel,
              }),
              u.jsx("span", {
                className: "hv-band-rule",
                "aria-hidden": "true",
              }),
            ],
          }),
          u.jsx(Band, {
            label: headLabel,
            items: row,
            renderItem: (i, copy) =>
              u.jsxs(
                "a",
                {
                  className: "hv-band-item",
                  style: { "--shot": `url("${i.thumb}")` },
                  href: Ze({ name: "product", id: i.id }),
                  tabIndex: copy === 0 ? undefined : -1,
                  onClick: (ev) => {
                    (ev.preventDefault(), e({ name: "product", id: i.id }));
                  },
                  children: [
                    u.jsx("img", {
                      src: i.thumb,
                      alt: "عبوة " + i.name,
                      width: 132,
                      height: 176,
                      loading: "lazy",
                      decoding: "async",
                      draggable: false,
                    }),
                    hasOffer(i)
                      ? u.jsx("span", {
                          className: "hv-off-ribbon",
                          children: offerLabel(i),
                        })
                      : null,
                    u.jsx("span", { className: "hv-band-name", children: i.name }),
                  ],
                },
                copy + "-" + i.id,
              ),
          }),
        ],
      });
}
// Shown after every add-to-cart: what was added, how many pieces are in the cart now,
// and a direct button to the cart (the header pill was the only way in).
function AddedBar({ cart: e, route: n, go: t }) {
  const a = e.added,
    dismiss = e.dismissAdded;
  _.useEffect(() => {
    if (!a) return;
    const id = window.setTimeout(dismiss, 8000);
    return () => window.clearTimeout(id);
  }, [a && a.nonce]);
  const hidden = !a || n.name === "cart" || n.name === "checkout";
  _.useEffect(() => {
    document.documentElement.classList.toggle("hv-added-open", !hidden);
    return () => document.documentElement.classList.remove("hv-added-open");
  }, [hidden]);
  if (hidden) return null;
  const p = ml(a.id);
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
            children: (p ? p.name + " · " : "") + "في السلة " + ce(String(e.count)) + " قطعة",
          }),
        ],
      }),
      u.jsx("button", {
        type: "button",
        className: "hv-added-go",
        onClick: () => {
          dismiss();
          t({ name: "cart" });
        },
        children: "روح للسلة",
      }),
      u.jsx("button", {
        type: "button",
        className: "hv-added-x",
        "aria-label": "إغلاق",
        onClick: dismiss,
        children: "×",
      }),
    ],
  });
}
function Mp() {
  const e = Lp("all"),
    [s, o] = _.useState("loading"),
    t = pp(s === "ready"),
    { route: n, go: r, back: l, resync: i } = wp();
  _.useEffect(() => {
    let c = !0;
    return (
      cp()
        .then(() => {
          c && (i(), o("ready"));
        })
        .catch(() => c && o("failed")),
      () => {
        c = !1;
      }
    );
  }, [i]);
  const a = n.name === "product" ? ml(n.id) : void 0;
  _.useEffect(() => {
    hvHeadFor(n, n.name === "product" ? ml(n.id) : void 0);
  }, [n, s]);
  return u.jsx(lp, {
    dir: "rtl",
    lang: "ar",
    children: u.jsxs("div", {
      className: "hv",
      ref: e,
      children: [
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
                  stopOpacity: "0.05",
                }),
                u.jsx("stop", {
                  offset: "0.5",
                  stopColor: "#ce9a89",
                  stopOpacity: "0.55",
                }),
                u.jsx("stop", {
                  offset: "1",
                  stopColor: "#ce9a89",
                  stopOpacity: "0.05",
                }),
              ],
            }),
          }),
        }),
        u.jsxs("header", {
          className: "hv-head",
          children: [
            u.jsx("a", {
              className: "hv-brand",
              href: Ze({ name: "home" }),
              onClick: (c) => {
                (c.preventDefault(), r({ name: "home" }));
              },
              "aria-label": "HAVIX — الصفحة الرئيسية",
              children: [
                u.jsx("img", {
                className: "hv-brand-img",
                src: hl,
                alt: "HAVIX Cosmetics",
                width: 320,
                height: 320,
                decoding: "async",
              }),
                u.jsx("span", { className: "hv-brand-word", children: "HAVIX" }),
              ],
            }),
            u.jsxs("div", {
              className: "hv-head-actions",
              children: [
                u.jsxs("a", {
                  className: "hv-cart-btn",
                  href: Ze({ name: "cart" }),
                  onClick: (c) => {
                    (c.preventDefault(), r({ name: "cart" }));
                  },
                  "aria-label": "السلة، " + ce(String(t.count)) + " قطعة",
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
                          strokeLinejoin: "round",
                        }),
                        u.jsx("path", {
                          d: "M9 7a3 3 0 0 1 6 0",
                          fill: "none",
                          stroke: "currentColor",
                          strokeWidth: "1.5",
                          strokeLinecap: "round",
                        }),
                      ],
                    }),
                    u.jsx("span", { children: "السلة" }),
                    t.count > 0
                      ? u.jsx("b", { children: ce(String(t.count)) })
                      : null,
                  ],
                }),
                u.jsxs("a", {
                  className: "hv-head-link",
                  href: cartWaHref(t),
                  target: "_blank",
                  rel: "noreferrer",
                  children: [
                    u.jsx(Ln, {}),
                    u.jsx("span", { children: "اطلب" }),
                  ],
                }),
              ],
            }),
          ],
        }),
        s === "ready" ? u.jsx(CampaignBanner, {}) : null,
        s !== "ready"
          ? u.jsx("section", {
              className: "hv-section hv-route",
              children:
                s === "loading"
                  ? u.jsx("p", {
                      className: "hv-loading",
                      children: "بنجهز المنتجات…",
                    })
                  : u.jsxs("p", {
                      className: "hv-loading",
                      children: [
                        "مش قادرين نحمّل المنتجات دلوقتي. جرّب تحديث الصفحة، أو",
                        " ",
                        u.jsx("a", {
                          className: "hv-phone",
                          href: cartWaHref(t),
                          target: "_blank",
                          rel: "noreferrer",
                          children: "كلمنا على واتساب",
                        }),
                        ".",
                      ],
                    }),
            })
          : n.name === "home"
            ? u.jsxs(u.Fragment, {
                children: [
                  u.jsx(Hero, { waHref: cartWaHref(t), products: Gs().products, sections: Gs().categories.length, activity: Gs().activity }),
                  u.jsx(Rp, { go: r }),
                  u.jsx(Lr, {}),
                  u.jsxs("section", {
                    className: "hv-section",
                    id: "products",
                    children: [
                      u.jsxs("div", {
                        className: "hv-section-head",
                        "data-reveal": !0,
                        children: [
                          u.jsx("p", {
                            className: "hv-eyebrow",
                            children: "المنتجات",
                          }),
                          u.jsx("h2", {
                            className: "hv-section-title",
                            children: "كتالوج HAVIX كامل",
                          }),
                          u.jsx("p", {
                            className: "hv-section-lede",
                            children:
                              "بروتينات ومجموعات عناية وترميمات وأجهزة ومستلزمات صالونات، في مكان واحد. كل صورة تفتح بالحجم الكامل، والطلب من واتساب.",
                          }),
                        ],
                      }),
                      u.jsx(Sp, { cart: t, go: r }),
                    ],
                  }),
                  u.jsx(Lr, {}),
                  u.jsxs("section", {
                    className: "hv-section hv-why",
                    children: [
                      u.jsxs("div", {
                        className: "hv-section-head",
                        "data-reveal": !0,
                        children: [
                          u.jsx("p", {
                            className: "hv-eyebrow",
                            children: "ليه HAVIX",
                          }),
                          u.jsx("h2", {
                            className: "hv-section-title",
                            children: "حاجات صغيرة بتفرق في النتيجة",
                          }),
                        ],
                      }),
                      u.jsxs("ul", {
                        className: "hv-why-list",
                        children: [
                          u.jsxs("li", {
                            "data-reveal": !0,
                            children: [
                              u.jsx("span", {
                                className: "hv-why-num",
                                children: "١",
                              }),
                              u.jsxs("div", {
                                children: [
                                  u.jsx("h3", { children: "لتر كامل" }),
                                  u.jsx("p", {
                                    children:
                                      "١٠٠٠ مل في العبوة، تكفي البيت وتكفي الصالون.",
                                  }),
                                ],
                              }),
                            ],
                          }),
                          u.jsxs("li", {
                            "data-reveal": !0,
                            children: [
                              u.jsx("span", {
                                className: "hv-why-num",
                                children: "٢",
                              }),
                              u.jsxs("div", {
                                children: [
                                  u.jsx("h3", {
                                    children: "تركيبات بدرجة احترافية",
                                  }),
                                  u.jsx("p", {
                                    children:
                                      "كل تركيبة مكتوب عليها استخدام احترافي، وبعضها بدون فورمالين.",
                                  }),
                                ],
                              }),
                            ],
                          }),
                          u.jsxs("li", {
                            "data-reveal": !0,
                            children: [
                              u.jsx("span", {
                                className: "hv-why-num",
                                children: "٣",
                              }),
                              u.jsxs("div", {
                                children: [
                                  u.jsx("h3", {
                                    children: "اختيار على حسب شعرك",
                                  }),
                                  u.jsx("p", {
                                    children:
                                      "من الكولاجين للترميم، للكافيار للتنعيم، لأرجان ضد التساقط.",
                                  }),
                                ],
                              }),
                            ],
                          }),
                          u.jsxs("li", {
                            "data-reveal": !0,
                            children: [
                              u.jsx("span", {
                                className: "hv-why-num",
                                children: "٤",
                              }),
                              u.jsxs("div", {
                                children: [
                                  u.jsx("h3", { children: "الطلب في دقيقة" }),
                                  u.jsx("p", {
                                    children:
                                      "تحط المنتجات في السلة، وتبعت الطلب كله على واتساب مرة واحدة.",
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                  u.jsx(Lr, {}),
                  u.jsxs("section", {
                    className: "hv-delivery",
                    "data-reveal": !0,
                    children: [
                      u.jsx(ho, { count: 5 }),
                      u.jsx("p", {
                        className: "hv-eyebrow",
                        children: "التوصيل",
                      }),
                      u.jsx("h2", {
                        className: "hv-delivery-title",
                        children: "توصيل لكل محافظات مصر",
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
                              children: displayPhone(),
                            }),
                          }),
                          "، وإحنا نأكد الطلب والتوصيل.",
                        ],
                      }),
                      u.jsxs("a", {
                        className: "hv-btn hv-btn-solid",
                        href: cartWaHref(t),
                        target: "_blank",
                        rel: "noreferrer",
                        children: [
                          u.jsx(Ln, {}),
                          u.jsx("span", { children: "اطلب على واتساب" }),
                        ],
                      }),
                    ],
                  }),
                ],
              })
            : n.name === "product" && a
              ? u.jsx("section", {
                  className: "hv-section hv-route",
                  children: u.jsx(Cp, { product: a, cart: t, go: r, back: l }),
                })
              : n.name === "cart"
                ? u.jsx("section", {
                    className: "hv-section hv-route",
                    children: u.jsx(zp, { cart: t, go: r, back: l }),
                  })
                : u.jsx("section", {
                    className: "hv-section hv-route",
                    children: u.jsx(_p, { cart: t, go: r, back: l }),
                  }),
        u.jsx(Lr, {}),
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
                      children: "الطلب والتواصل",
                    }),
                    u.jsxs("a", {
                      className: "hv-foot-wa",
                      href: cartWaHref(t),
                      target: "_blank",
                      rel: "noreferrer",
                      children: [
                        u.jsx(Ln, {}),
                        u.jsx("span", { children: "اطلب على واتساب" }),
                      ],
                    }),
                    u.jsx("a", {
                      className: "hv-foot-phone",
                      href: "tel:+" + String(Gs().whatsapp || "").replace(/\D/g, ""),
                      children: u.jsx("bdi", { dir: "ltr", children: displayPhone() }),
                    }),
                  ],
                }),
                u.jsxs("div", {
                  className: "hv-foot-block",
                  children: [
                    u.jsx("p", {
                      className: "hv-foot-title",
                      children: "التوصيل",
                    }),
                    u.jsx("p", {
                      className: "hv-foot-note",
                      children:
                        "توصيل لكل محافظات مصر. مصاريف التوصيل بتتحدد حسب المحافظة، ونأكدها معاكم على واتساب قبل الشحن.",
                    }),
                  ],
                }),
                u.jsxs("div", {
                  className: "hv-foot-block",
                  children: [
                    u.jsx("p", {
                      className: "hv-foot-title",
                      children: "تصفح",
                    }),
                    u.jsx("a", {
                      className: "hv-foot-link",
                      href: Ze({ name: "home" }),
                      onClick: (c) => {
                        (c.preventDefault(), r({ name: "home" }));
                      },
                      children: "كل المنتجات",
                    }),
                    u.jsx("a", {
                      className: "hv-foot-link",
                      href: Ze({ name: "cart" }),
                      onClick: (c) => {
                        (c.preventDefault(), r({ name: "cart" }));
                      },
                      children: "السلة",
                    }),
                  ],
                }),
              ],
            }),
            u.jsxs("div", {
              className: "hv-foot-base",
              children: [
                u.jsx("img", {
                  className: "hv-brand-img hv-brand-img-foot",
                  src: hl,
                  alt: "HAVIX Cosmetics",
                  width: 320,
                  height: 320,
                  loading: "lazy",
                  decoding: "async",
                }),
                u.jsx("p", {
                  className: "hv-foot-line",
                  children: "عناية احترافية بالشعر. توصيل لكل محافظات مصر.",
                }),
              ],
            }),
          ],
        }),
        n.name === "home"
          ? u.jsx(Tp, { cart: t })
          : null,
        u.jsx(AddedBar, { cart: t, route: n, go: r }),
      ],
    }),
  });
}
document.documentElement.classList.add("hv-motion");
const Ml = document.createElement("link");
Ml.rel = "icon";
Ml.type = "image/png";
Ml.href = hl;
document.head.appendChild(Ml);
const qs = document.createElement("link");
qs.rel = "apple-touch-icon";
qs.href = hl;
document.head.appendChild(qs);
_c(document.getElementById("root")).render(
  u.jsx(ip, { children: u.jsx(Mp, {}) }),
);
