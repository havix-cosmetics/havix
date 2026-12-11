// Removing a product from the catalogue, in one place, so nothing is left pointing at an id
// that no longer exists: the featured strip and its order, a campaign aimed at that one
// product, a picked list, and the lines inside an offer.
//
// The photos stay on disk. The product's `img`/`thumb` files are never touched, so a deleted
// product can be put back with the same picture.
import { linesOf, resolveProducts } from "./pricing.js";

export function removeProduct(data, id) {
  const next = { ...(data || {}) };
  const target = Number(id);
  next.products = (next.products || []).filter((p) => p && p.id !== target);
  // the moving strip keeps its order, minus the product that is gone
  if (Array.isArray(next.featured)) next.featured = next.featured.filter((x) => Number(x) !== target);

  // a campaign aimed at that single product cannot mean anything any more
  if (Array.isArray(next.campaigns)) {
    next.campaigns = next.campaigns
      .filter((c) => !(c && c.scope === "product" && Number(c.productId) === target))
      .map((c) => {
        if (!c || c.scope !== "products" || !Array.isArray(c.ids)) return c;
        const ids = c.ids.filter((x) => Number(x) !== target);
        return ids.length === c.ids.length ? c : { ...c, ids };
      })
      .filter((c) => !(c && c.scope === "products" && Array.isArray(c.ids) && c.ids.length === 0));
  }

  // the same for the lines inside an offer; an offer left with no lines goes with them
  if (Array.isArray(next.offers)) {
    next.offers = next.offers
      .map((o) => {
        if (!o || !Array.isArray(o.rules)) return o;
        const rules = o.rules
          .filter((r) => !(r && r.scope === "product" && Number(r.productId) === target))
          .map((r) => {
            if (!r || r.scope !== "products" || !Array.isArray(r.ids)) return r;
            const ids = r.ids.filter((x) => Number(x) !== target);
            return ids.length === r.ids.length ? r : { ...r, ids };
          })
          .filter((r) => !(r && r.scope === "products" && Array.isArray(r.ids) && r.ids.length === 0));
        return rules.length === o.rules.length ? { ...o, rules } : { ...o, rules };
      })
      .filter((o) => !o || !Array.isArray(o.rules) || o.rules.length > 0);
  }

  // prices are recomputed without the lines that just went away
  next.products = resolveProducts(next.products, linesOf(next));
  return next;
}
