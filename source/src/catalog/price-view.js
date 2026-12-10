// The price the site shows: every helper here forwards to public/pricing.js, which owns the
// rules. Nothing else in the app does price arithmetic.
import { productPrices, discountLabel, discountPercent as discountPercentOf } from "../../public/pricing.js";
import { getSettings } from "../app/settings.js";

// ---- pricing: `price` is the base price, `offer` the discounted price ----
// Prices are resolved in public/pricing.js and nowhere else: these are the only entry
// points the site uses, and each one just forwards to the shared module.
export function priceOf(product) {
  return productPrices(product, getSettings().campaigns);
}

export function hasOffer(product) {
  return priceOf(product).hasOffer;
}

export function stockOf(product) {
  const v = String((product && product.stock) || "").trim();
  if (v === "خلص") return "out";
  if (v === "آخر قطعة") return "last";
  return "in";
}

export function effectivePrice(product) {
  return priceOf(product).final;
}

export function discountPercent(product) {
  return discountPercentOf(product, getSettings().campaigns);
}

// The badge text for a discounted product.
export function offerLabel(product) {
  return discountLabel(product, getSettings().campaigns);
}
