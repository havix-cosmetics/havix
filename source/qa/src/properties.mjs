// The invariants written as quantified properties, exercised over generated inputs and, where
// the site is involved, checked against the reference model (differential testing).
import { offer, best, resolve, cartTotal, CAP_PERCENT } from "./model.mjs";
import { NUMBERS, numberShapes, pick } from "./fuzzer.mjs";

export function generatedLines(rnd, count = 400) {
  const out = [];
  const shapes = [0, 0.5, 1, 1.5, 99.99, 100.01, 399.99, 400, 400.01, 90, 91, ...NUMBERS];
  for (let i = 0; i < count; i++) {
    out.push({
      type: rnd() < 0.5 ? "percent" : "fixed",
      value: shapes[Math.floor(rnd() * shapes.length)],
    });
  }
  return out;
}

export function runProperties(rnd) {
  const results = [];
  const record = (name, runs, counterexample) => results.push({ name, runs, counterexample: counterexample || null });
  const prices = [0, 0.5, 1, 2, 9, 10, 11, 100, 399, 400, 401, 999, 1000, 1600, 2600];
  const lines = generatedLines(rnd);

  // P1: for every price and every line, a discount never leaves the price outside (0, price]
  {
    let runs = 0, bad = null;
    for (const p of prices) for (const l of lines) {
      runs++;
      const f = offer(p, l);
      if (f != null && !(f > 0 && f < p)) { bad = { price: p, line: l, final: f }; break; }
    }
    record("0 < final < price for every price and discount", runs, bad);
  }
  // P2: a percent discount never exceeds the cap
  {
    let runs = 0, bad = null;
    for (const p of prices) for (const l of lines.filter((x) => x.type === "percent")) {
      runs++;
      const f = offer(p, l);
      // one pound of rounding is allowed: the final price is a whole pound
      if (f != null && (p - f) / p > CAP_PERCENT / 100 + 1 / p + 1e-9) { bad = { price: p, line: l, final: f }; break; }
    }
    record("percent never takes more than 90% of the price", runs, bad);
  }
  // P3: a fixed amount only applies from twice its value up
  {
    let runs = 0, bad = null;
    for (const v of NUMBERS.filter((n) => n > 0)) for (const p of [2 * v - 1, 2 * v, 2 * v + 1]) {
      runs++;
      const applies = offer(p, { type: "fixed", value: v }) != null;
      if (applies !== p >= 2 * v) { bad = { v, price: p, applies }; break; }
    }
    record("a fixed amount applies exactly from twice its value up", runs, bad);
  }
  // P4: the pin wins over every line, and the biggest single line wins otherwise
  {
    let runs = 0, bad = null;
    for (const p of prices) {
      for (let k = 0; k < 20; k++) {
        runs++;
        const ls = [lines[k], lines[k + 1], lines[k + 2]].filter(Boolean);
        const b = best(p, ls);
        const all = ls.map((l) => offer(p, l)).filter((x) => x != null);
        const want = all.length ? Math.min(...all) : null;
        if (b !== want) { bad = { price: p, lines: ls, got: b, want }; break; }
        const pin = p > 10 ? Math.round(p / 2) : null;
        if (pin != null && resolve({ price: p }, ls, pin) !== pin) { bad = { price: p, pin, got: resolve({ price: p }, ls, pin) }; break; }
      }
    }
    record("the pin wins, otherwise the biggest single line wins", runs, bad);
  }
  // P5: a cart total is the sum of its line totals, in any order
  {
    let runs = 0, bad = null;
    for (let k = 0; k < 200; k++) {
      runs++;
      const cart = [];
      const n = 1 + Math.floor(rnd() * 6);
      for (let i = 0; i < n; i++) cart.push({ product: { price: pick(rnd, prices) }, qty: 1 + Math.floor(rnd() * 5) });
      const total = cartTotal(cart, lines.slice(0, 3));
      const manual = cart.reduce((s, l) => s + resolve(l.product, lines.slice(0, 3), l.pinned) * l.qty, 0);
      const shuffled = [...cart].sort(() => rnd() - 0.5);
      const total2 = cartTotal(shuffled, lines.slice(0, 3));
      if (total !== manual || total2 !== total) { bad = { cart, total, manual, total2 }; break; }
    }
    record("cart total equals the sum of line totals, order-independent", runs, bad);
  }
  // P6: resolving twice changes nothing (idempotent)
  {
    let runs = 0, bad = null;
    for (const p of prices) for (const l of lines.slice(0, 40)) {
      runs++;
      const once = resolve({ price: p }, [l]);
      const twice = resolve({ price: p, offer: once }, [l]);
      if (once !== twice) { bad = { price: p, line: l, once, twice }; break; }
    }
    record("resolving a price twice changes nothing", runs, bad);
  }
  // P7: quantity is conserved across navigation (the model side: a cart keeps its lines)
  {
    let runs = 0, bad = null;
    for (let k = 0; k < 100; k++) {
      runs++;
      const cart = [{ product: { price: pick(rnd, prices) }, qty: 1 + Math.floor(rnd() * 5) }];
      const before = cartTotal(cart, []);
      const after = cartTotal(JSON.parse(JSON.stringify(cart)), []);
      if (before !== after) { bad = { cart, before, after }; break; }
    }
    record("a cart total survives a round trip through storage", runs, bad);
  }
  return results;
}
