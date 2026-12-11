// A line whose product was deleted has to go, and nothing else may move. A failed or empty
// catalogue must never empty a cart, and a product that exists but is out of stock stays.
import test from "node:test";
import assert from "node:assert/strict";
import { pruneCart } from "../src/app/cart-prune.js";
import { cartTotals } from "../public/pricing.js";

const products = [
  { id: 1, name: "أ", price: 1100, stock: "متوفر" },
  { id: 9, name: "ب", price: 2600, stock: "خلص" },
  { id: 42, name: "ج", price: 1000, stock: "آخر قطعة" },
];

test("prune: a deleted product goes, the rest stay in order", () => {
  const cart = [{ id: 1, qty: 2 }, { id: 999999, qty: 1 }, { id: 9, qty: 1 }];
  assert.deepEqual(pruneCart(cart, products), [{ id: 1, qty: 2 }, { id: 9, qty: 1 }]);
});

test("prune: a cart with no dead lines is returned untouched, same reference", () => {
  const cart = [{ id: 1, qty: 2 }, { id: 9, qty: 1 }];
  assert.equal(pruneCart(cart, products), cart);
});

test("prune: a product that is out of stock stays in the cart", () => {
  const cart = [{ id: 9, qty: 3 }];
  assert.equal(pruneCart(cart, products), cart);
});

test("prune: a failed catalogue fetch leaves the cart alone", () => {
  const cart = [{ id: 1, qty: 2 }];
  assert.equal(pruneCart(cart, undefined), cart);
  assert.equal(pruneCart(cart, null), cart);
});

test("prune: an empty catalogue never empties a cart", () => {
  const cart = [{ id: 1, qty: 2 }];
  assert.equal(pruneCart(cart, []), cart);
});

test("prune: an empty or missing cart stays as it is", () => {
  assert.deepEqual(pruneCart([], products), []);
  assert.equal(pruneCart(undefined, products), undefined);
});

test("prune: only the dead line goes, quantities and order are kept", () => {
  const cart = [{ id: 42, qty: 5 }, { id: 7, qty: 1 }, { id: 1, qty: 1 }];
  assert.deepEqual(pruneCart(cart, products), [{ id: 42, qty: 5 }, { id: 1, qty: 1 }]);
});

test("prune: the total is the same before and after, for the lines that survive", () => {
  const cart = [{ id: 1, qty: 2 }, { id: 999999, qty: 4 }, { id: 9, qty: 1 }];
  const linesOf = (c) => c.map((l) => ({ ...l, product: products.find((p) => p.id === l.id) })).filter((l) => l.product);
  const before = cartTotals(linesOf(cart), []);
  const after = cartTotals(linesOf(pruneCart(cart, products)), []);
  assert.deepEqual(after, before);
  assert.equal(before.subtotal, 1100 * 2 + 2600);
});

test("prune: a cart made only of dead lines becomes empty", () => {
  assert.deepEqual(pruneCart([{ id: 5, qty: 1 }], products), []);
});
