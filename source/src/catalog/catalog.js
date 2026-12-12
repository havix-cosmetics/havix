// The catalogue: what products.json means, once. The raw file is normalised here, products
// are looked up here, and nothing else in the app reads products.json directly.
import { linesOf, campaignLive } from "../../public/pricing.js";
import { getSettings, setSettings } from "../app/settings.js";

// A running campaign shows a banner under the header. It never changes prices:
// prices come from each product's own `offer`.
export function normalizeCampaign(c) {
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
export function normalizeActivity(a) {
  if (!a || a.on !== true || typeof a.text !== "string") return null;
  const text = a.text.trim();
  return text ? text : null;
}

export function productById(e) {
  return getSettings().products.find((t) => t.id === e);
}

export function categoryCounts(e) {
  const t = new Map();
  return (e.forEach((n) => t.set(n.cat, (t.get(n.cat) ?? 0) + 1)), t);
}

export function normalizeCatalog(raw, resolveUrl) {
  const t = raw ?? {},
    r = (Array.isArray(t.products) ? t.products : [])
      .map((i) => i)
      .filter((i) => i && typeof i.id == "number" && typeof i.name == "string")
      .map((i) => ({
        ...i,
        price: typeof i.price == "number" ? i.price : null,
        offer: typeof i.offer == "number" ? i.offer : null,
        img: resolveUrl(i.img),
        thumb: resolveUrl(i.thumb || i.img),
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
    // the featured grid inside /catalog: his own picks, in his order, any number
    catalogFeatured: Array.isArray(t.catalogFeatured)
      ? t.catalogFeatured.filter((id) => typeof id == "number")
      : [],
    activity: normalizeActivity(t.activity),
  };
}

export async function loadCatalog(resolveUrl) {
  // The generated index.html carries the catalogue inline, so the very first render already
  // has products. Fetching it after the first paint is what pushed the page around.
  if (typeof window !== "undefined" && window.__HV_CATALOG__) {
    setSettings(normalizeCatalog(window.__HV_CATALOG__, resolveUrl));
    return getSettings();
  }
  try {
    // resolveUrl gives a site-root path ("/products.json" at a domain root, "/havix/products.json"
    // under a sub-path); the URL constructor only needs the document for its origin. Resolving the
    // bare name against resolveUrl("./") instead used to land on /p/products.json on a product page,
    // whose page folder the host answers with HTML, so the product showed the failure state.
    const e = new URL(resolveUrl("products.json"), document.baseURI).href,
      t = await fetch(e, { cache: "no-cache" });
    if (!t.ok) throw new Error("products.json " + t.status);
    setSettings(normalizeCatalog(await t.json(), resolveUrl));
  } catch (error) {
    // No stale copy of the catalog: wrong prices are worse than an error and a WhatsApp link.
    throw error;
  }
  return getSettings();
}
