// A reference model, written from the spec and deliberately independent of the site's code:
//   price is the shelf price and never changes; a discount produces `final`.
//   percent: final = round(price * (100 - v) / 100), and only when 0 < final < price
//            (the final price is rounded to the pound, so a 90% cut on a 2 EGP product lands on
//             zero and is refused instead of being sold for nothing)
//   fixed:   only applies when price >= 2 * v, final = price - v
//   a hand price is a pin and wins over every campaign; otherwise the single biggest
//   discount wins and nothing is ever stacked; percent is capped at 90.
export const CAP_PERCENT = 90;
export const FIXED_FLOOR = 2;

export function offer(price, line) {
  if (typeof price !== "number" || !(price > 0)) return null;
  if (!line) return null;
  const v = Number(line.value);
  if (!Number.isFinite(v) || v <= 0) return null;
  if (line.type === "percent") {
    if (v > CAP_PERCENT) return null;
    const final = Math.round((price * (100 - v)) / 100);
    return final > 0 && final < price ? final : null;
  }
  if (line.type === "fixed") {
    if (price < FIXED_FLOOR * v) return null;
    const final = price - v;
    return final > 0 && final < price ? final : null;
  }
  return null;
}

export function best(price, lines) {
  const candidates = (lines || []).map((l) => offer(price, l)).filter((x) => x != null);
  return candidates.length ? Math.min(...candidates) : null;
}

export function resolve(product, lines, pinned) {
  if (pinned != null && typeof product.price === "number" && pinned > 0 && pinned < product.price) return pinned;
  const b = best(product.price, lines);
  return b == null ? product.price : b;
}

export function cartTotal(lines, discounts) {
  return (lines || []).reduce((s, l) => s + resolve(l.product, discounts, l.pinned) * l.qty, 0);
}
