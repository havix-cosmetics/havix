// Every number the site shows is Latin, so every number he types is turned into Latin on
// save, whatever keyboard produced it. The fields keep accepting Arabic input; this is the
// one place it is converted, and it runs on the whole file before it is written.

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN = "۰۱۲۳۴۵۶۷۸۹";

export function toLatinDigits(value) {
  return String(value ?? "").replace(/[٠-٩۰-۹]/g, (digit) => {
    const arabic = ARABIC_INDIC.indexOf(digit);
    return String(arabic >= 0 ? arabic : PERSIAN.indexOf(digit));
  });
}

// Walks the whole document: every string value is converted, keys are left alone.
export function latinizeDeep(node) {
  if (typeof node === "string") return toLatinDigits(node);
  if (Array.isArray(node)) return node.map(latinizeDeep);
  if (node && typeof node === "object") {
    const out = {};
    for (const [key, value] of Object.entries(node)) out[key] = latinizeDeep(value);
    return out;
  }
  return node;
}
