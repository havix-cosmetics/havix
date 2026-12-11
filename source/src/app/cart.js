// The cart: what a stored cart is allowed to be, and the one hook the pages use to read
// and change it. A cart cleared in another tab is followed, so this tab cannot write its
// old lines back over the cleared one.
import * as _ from "react";
import { lineTotal, cartTotals } from "../../public/pricing.js";
import { getSettings } from "./settings.js";
import { productById } from "../catalog/catalog.js";
import { priceUnknown } from "../lib/order-message.js";
import { pruneCart } from "./cart-prune.js";

const STORAGE_KEY = "havix-cart-v1";
const MAX_QTY = 20;

export function sanitizeCart(t) {
  return Array.isArray(t)
    ? t
        .filter((n) => !!n && typeof n.id == "number" && typeof n.qty == "number")
        .map((n) => ({
          id: n.id,
          qty: Math.min(MAX_QTY, Math.max(1, Math.round(n.qty))),
        }))
    : [];
}

function readCart() {
  try {
    const e = localStorage.getItem(STORAGE_KEY);
    return e ? sanitizeCart(JSON.parse(e)) : [];
  } catch {
    return [];
  }
}

export function useCart(catalogReady) {
  const [e, t] = _.useState(readCart);
  _.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(e));
    } catch {}
  }, [e]);
  // Once the catalogue is really loaded, a line for a product that no longer exists goes.
  // A failed or empty catalogue leaves the cart exactly as it is; see cart-prune.js.
  _.useEffect(() => {
    if (!catalogReady) return;
    const products = getSettings().products;
    t((prev) => pruneCart(prev, products));
  }, [catalogReady]);
  // Another tab cleared the cart (for example after sending an order): follow it, so this
  // tab can never write its old lines back over the cleared one.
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
      t((h) =>
        h.find((y) => y.id === c)
          ? h.map((y) =>
              y.id === c ? { ...y, qty: Math.min(MAX_QTY, y.qty + v) } : y,
            )
          : [...h, { id: c, qty: Math.min(MAX_QTY, v) }],
      );
    }, []),
    r = _.useCallback((c, v) => {
      t((h) =>
        v <= 0
          ? h.filter((m) => m.id !== c)
          : h.map((m) => (m.id === c ? { ...m, qty: Math.min(MAX_QTY, v) } : m)),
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
            const v = productById(c.id);
            return v
              ? { ...c, product: v, total: lineTotal(v, c.qty, getSettings().campaigns) }
              : null;
          })
          .filter((c) => !!c),
      // re-resolve lines once products.json has loaded (fixes empty cart after reload)
      [e, catalogReady],
    ),
    o = s.reduce((c, v) => c + v.qty, 0),
    totals = cartTotals(s, getSettings().campaigns),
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
