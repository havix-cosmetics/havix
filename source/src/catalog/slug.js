// The address of a category page, derived from the category's own name.
//
// One function, used by the app (a chip's href), by the router (which category a /c/ address
// means) and by the build (the file name and the sitemap entry), so a page can never exist at an
// address the links do not point at. It is a pure function of the name: a category added in admin
// gets its address on the next build with nobody typing a slug.
//
// Arabic stays Arabic — it is the shop's language and Google reads it — with the marks that only
// change spelling (harakat, tatweel) removed and every run of punctuation or space turned into a
// single dash. The encoded form is what goes into hrefs, canonicals and the sitemap.
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export function categorySlug(name) {
  return String(name == null ? "" : name)
    .replace(MARKS, "")
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

// "/c/<slug>", percent-encoded so the same string can go in an attribute, a canonical and a
// sitemap without a browser or an XML parser having to guess.
export function categoryPath(name) {
  return "/c/" + encodeURI(categorySlug(name));
}
