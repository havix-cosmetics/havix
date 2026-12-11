// A cart line for a product that no longer exists is dead weight: it is never shown and never
// counted, but its id stays in storage, and if that id is ever reused the old quantity would
// come back as a real line. This drops those lines, and only those.
//
// It refuses to act on a catalogue that is missing or empty: a failed or empty fetch must never
// empty a customer's cart. It returns the same array when nothing changed, so the caller can
// tell "nothing to do" from "write this back" without comparing contents.
export function pruneCart(lines, products) {
  if (!Array.isArray(lines) || lines.length === 0) return lines;
  if (!Array.isArray(products) || products.length === 0) return lines;
  const known = new Set(products.map((p) => (p && typeof p.id === "number" ? p.id : null)));
  const kept = lines.filter((line) => line && known.has(line.id));
  return kept.length === lines.length ? lines : kept;
}
