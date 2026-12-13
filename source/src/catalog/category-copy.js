// One plain sentence per category, shown on the category page.

export const CATEGORY_COPY = {
    البروتينات:
      "بروتين علاجي للشعر بتركيز الصالونات، للاستخدام في البيت أو في الصالون.",
    "مجموعة العناية-نص لتر":
      "مجموعة عناية بالشعر بحجم نص لتر، مناسبة للتجربة أو للسفر.",
    "مجموعة العناية-لتر": "مجموعة عناية كاملة بحجم لتر.",
    الترميمات: "تركيبة ترميم للشعر التالف والمتقصف.",
    المكاوي: "مكواة شعر احترافية.",
    استشوارات: "استشوار شعر احترافي.",
    "شفرات الديرما بلانينج": "شفرات ديرما بلانينج.",
    "الباديكير ومستلزماته": "مستلزمات باديكير.",
    الامبولات: "امبولات عناية مركزة.",
    "التساقط والانبات": "منتجات للتساقط والإنبات.",
    "كلارفينج وديتوكس القشرة": "منتجات كلارفينج وديتوكس للقشرة.",
    البشرة: "منتجات عناية بالبشرة.",
    "الصبغات ومستلزماتها": "صبغات ومستلزمات صباغة.",
    الاجهزة: "جهاز من أجهزة الصالونات.",
    "ترابيزة الاجهزة والتربوهات": "ترابيزة أجهزة وتربوهات للصالون.",
    "الكراسي والشيزلونج": "كرسي وشيزلونج للصالون.",
    "كرسي مصري لوكس": "كرسي مصري لوكس.",
    الرفايع: "من رفايع الصالون.",
  };

// The title and the description of a category page, in one place: the static page the build
// writes and the head the app swaps in after a click have to say the same thing.
export function categoryCopy(cat) {
  return CATEGORY_COPY[cat] ?? "من كتالوج HAVIX.";
}

export function categoryTitle(cat) {
  return cat + " | HAVIX";
}

export function categoryDescription(cat, count) {
  const n = Number(count) || 0;
  return (
    "HAVIX — " +
    cat +
    ": " +
    categoryCopy(cat) +
    (n > 0 ? " " + productCountLabel(n) + " في القسم" : "") +
    " بسعر واضح، وتوصيل لكل محافظات مصر والطلب على واتساب."
  );
}

// "1 منتج" reads wrong in Arabic for the small numbers, and most categories are small. The same
// rule the header already uses for pieces: 1, 2, then the plural up to ten, then the singular.
export function productCountLabel(n) {
  const c = Number(n) || 0;
  if (c === 1) return "منتج واحد";
  if (c === 2) return "منتجان";
  if (c >= 3 && c <= 10) return c + " منتجات";
  return c + " منتج";
}
