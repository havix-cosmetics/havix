// Catalogue search. Matches a query against name, latin name, note, category and size/tags,
// after normalising Arabic spelling so variations still find the product.
const DIGITS = "٠١٢٣٤٥٦٧٨٩";
export function normalizeArabic(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "") // tashkeel
    .replace(/\u0640/g, "") // tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/[٠-٩]/g, (d) => String(DIGITS.indexOf(d)))
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
export function haystack(p) {
  const tags = Array.isArray(p.tags) ? p.tags.join(" ") : (p.tags ?? "");
  return normalizeArabic([p.name, p.latin, p.note, p.cat, p.size, tags].filter(Boolean).join(" "));
}
// every word of the query must appear somewhere in the product's text; a leading "ال" is optional
export function matchesQuery(hay, query) {
  const words = normalizeArabic(query).split(" ").filter(Boolean);
  return words.every((w) => hay.includes(w) || (w.length > 3 && w.startsWith("ال") && hay.includes(w.slice(2))));
}

// The haystack for a product is rebuilt only when the product object changes.
const haystackCache = new WeakMap();
export const haystackOf = (p) =>
  haystackCache.get(p) ?? (haystackCache.set(p, haystack(p)), haystackCache.get(p));
