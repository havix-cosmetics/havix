import * as _ from "react";
import * as u from "react/jsx-runtime";
import { createRoot as _c } from "react-dom/client";
import "./styles.css";
import Hero from "./Hero.jsx";
import { initAnalytics } from "./app/analytics.js";
import { getSettings, setSettings } from "./app/settings.js";
import { ce, Vn, Te } from "./lib/format.js";
import { normalizePhone } from "./lib/phone.js";
import {
  orderRow,
  priceUnknown,
  orderText,
  waText,
  productOrderText,
  checkoutMessage,
  cartOrderText,
  cartWaHref,
  waNumber,
  GREETING_TEXT,
} from "./lib/order-message.js";
import { haystack, matchesQuery } from "./catalog/search.js";
import {
  productById,
  categoryCounts,
  normalizeCatalog,
  loadCatalog,
} from "./catalog/catalog.js";
import { useCart } from "./app/cart.js";
import { applyHead } from "./app/head.js";
import {
  priceOf,
  hasOffer,
  stockOf,
  effectivePrice,
  discountPercent,
  offerLabel,
} from "./catalog/price-view.js";
import { shotLoaded } from "./lib/shot-loaded.js";
import { routeHref, readRoute, useRouter } from "./app/router.js";
import {
  productPrices,
  lineTotal,
  cartTotals,
  discountLabel,
  discountPercent as discountPercentOf,
  linesOf,
  campaignLive,
  bannerText,
} from "../public/pricing.js";
import Rail from "./Rail.jsx";
import Band from "./Band.jsx";
import { WhatsAppIcon } from "./components/WhatsAppIcon.jsx";
import { ProductCard } from "./components/ProductCard.jsx";
import { Lightbox } from "./components/Lightbox.jsx";
import { SiteHeader } from "./components/SiteHeader.jsx";
import { FeaturedRail } from "./components/FeaturedRail.jsx";
import { AddedBar } from "./components/AddedBar.jsx";
import { CampaignBanner } from "./components/CampaignBanner.jsx";
import { Motes, Rule } from "./components/Ornaments.jsx";
import { useStageReveal, useReveal } from "./app/useReveal.js";
import { displayPhone } from "./lib/display-phone.js";
import { QtyStepper } from "./components/QtyStepper.jsx";
import { useHideOnScrollDown } from "./app/useHideOnScrollDown.js";
// the product page stops the stepper at 1; a cart line may reach 0 to drop the line
const Np = (props) => u.jsx(QtyStepper, { ...props, floor: 1 });
const Ep = (props) => u.jsx(QtyStepper, props);
const haystackCache = new WeakMap();
const haystackOf = (p) => haystackCache.get(p) ?? (haystackCache.set(p, haystack(p)), haystackCache.get(p));
initAnalytics();
import hl from "./photos/havix-emblem.webp";

function lp(e) {
  return u.jsx("div", { ...e });
}
function ip({ children: e }) {
  return u.jsx(u.Fragment, { children: e });
}
function op() {
  const e = import.meta;
  return e.url ? new URL("../", e.url) : new URL(".", document.baseURI);
}
const Pc = op();
function ao(e) {
  return new URL(e, Pc).href;
}
const Lc = "havix-cart-v1",
  Br = 20;
const hp = [
    "القاهرة",
    "الجيزة",
    "الإسكندرية",
    "القليوبية",
    "الدقهلية",
    "الشرقية",
    "الغربية",
    "المنوفية",
    "البحيرة",
    "كفر الشيخ",
    "دمياط",
    "بورسعيد",
    "الإسماعيلية",
    "السويس",
    "شمال سيناء",
    "جنوب سيناء",
    "الفيوم",
    "بني سويف",
    "المنيا",
    "أسيوط",
    "سوهاج",
    "قنا",
    "الأقصر",
    "أسوان",
    "البحر الأحمر",
    "الوادي الجديد",
    "مطروح",
  ],
  mp = { name: "", phone: "", governorate: "", address: "", notes: "" };
function vp(e) {
  const t = {};
  e.name.trim().length < 3 && (t.name = "اكتب اسمك بالكامل");
  const n = normalizePhone(e.phone);
  return (
    /^01[0125][0-9]{8}$/.test(n) ||
      (t.phone = "رقم موبايل مصري، 11 رقم يبدأ ب 01"),
    e.governorate || (t.governorate = "اختار المحافظة"),
    e.address.trim().length < 10 &&
      (t.address = "اكتب العنوان بالتفصيل: الشارع، رقم العمارة، علامة مميزة"),
    t
  );
}
function yp(e) {
  return "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(e);
}
const oi = [
  { key: "all", label: "كل الأسعار", test: () => !0 },
  { key: "u500", label: "أقل من 500", test: (e) => e < 500 },
  { key: "500-1000", label: "500 – 1000", test: (e) => e >= 500 && e <= 1e3 },
  { key: "1000-2000", label: "1000 – 2000", test: (e) => e > 1e3 && e <= 2e3 },
  { key: "o2000", label: "أكتر من 2000", test: (e) => e > 2e3 },
];
const ai = 24;
function Sp({ cart: e, go: t }) {
  const { products: n, categories: r } = getSettings(),
    l = _.useMemo(() => categoryCounts(n), [n]),
    [i, s] = _.useState("all"),
    [o, a] = _.useState(""),
    [c, v] = _.useState("all"),
    [h, m] = _.useState("default"),
    [y, k] = _.useState(ai),
    [S, O] = _.useState(null),
    [p, d] = _.useState(null),
    f = _.useMemo(() => {
      const P = o.trim(),
        ze = oi.find((Q) => Q.key === c) ?? oi[0],
        xe = n.filter(
          (Q) =>
            // a search covers the whole catalogue; the category chip only filters when the box is empty
            (P !== "" || i === "all" || Q.cat === i) &&
            (P === "" ||
              matchesQuery(haystackOf(Q), P)) &&
            ze.test(effectivePrice(Q) ?? 0),
        );
      if (h === "default") return xe;
      const te = [...xe];
      return (
        h === "cheap" && te.sort((Q, j) => (effectivePrice(Q) ?? 0) - (effectivePrice(j) ?? 0)),
        h === "expensive" && te.sort((Q, j) => (effectivePrice(j) ?? 0) - (effectivePrice(Q) ?? 0)),
        h === "name" && te.sort((Q, j) => Q.name.localeCompare(j.name, "ar")),
        te
      );
    }, [n, i, o, c, h]);
  _.useEffect(() => {
    k(ai);
  }, [n, i, o, c, h]);
  const g = _.useCallback(
      (P) => {
        e.add(P.id, 1);
      },
      [e],
    ),
    x = _.useMemo(() => {
      const P = (te) =>
          [...te].sort(
            (Q, j) => (effectivePrice(j) ?? 0) - (effectivePrice(Q) ?? 0) || Q.id - j.id,
          ),
        ze = P(n.filter((te) => te.cat === "البروتينات")).slice(0, 4),
        xe = P(n.filter((te) => te.cat.startsWith("مجموعة"))).slice(0, 2);
      return [...ze, ...xe];
    }, [n]),
    N = useStageReveal(),
    C = i === "all" && o.trim() === "" && c === "all" && h === "default",
    z = f.slice(0, y),
    F = f.length - z.length,
    T = _.useCallback(
      (P, ze) => {
        const xe = f.findIndex((j) => j.id === P.id);
        if (xe < 0) return;
        const te = ze.getBoundingClientRect(),
          Q = te.top + window.scrollY + te.height / 2;
        O({ index: xe, anchorTop: Q });
      },
      [f],
    ),
    we = _.useCallback(() => O(null), []),
    Nt = _.useCallback(
      (P) => {
        if (f.length === 0) return;
        const ze = (P + f.length) % f.length;
        O((xe) => xe && { ...xe, index: ze });
      },
      [f.length],
    );
  return u.jsxs(u.Fragment, {
    children: [
      u.jsxs("div", {
        className: "hv-tools",
        children: [
          u.jsxs("label", {
            className: "hv-search",
            children: [
              u.jsxs("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true",
                children: [
                  u.jsx("circle", {
                    cx: "11",
                    cy: "11",
                    r: "6.4",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                  }),
                  u.jsx("path", {
                    d: "M16 16l4.2 4.2",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round",
                  }),
                ],
              }),
              u.jsx("input", {
                type: "search",
                value: o,
                onChange: (P) => a(P.target.value),
                placeholder: "ابحث باسم المنتج",
                "aria-label": "ابحث باسم المنتج",
                enterKeyHint: "search",
              }),
            ],
          }),
          u.jsxs("p", {
            className: "hv-count",
            "aria-live": "polite",
            children: [ce(String(f.length)), " منتج"],
          }),
        ],
      }),
      u.jsxs("div", {
        className: "hv-controls",
        children: [
          u.jsxs("label", {
            className: "hv-select",
            children: [
              u.jsx("span", { children: "السعر" }),
              u.jsx("select", {
                value: c,
                onChange: (P) => v(P.target.value),
                "aria-label": "فلتر السعر",
                children: oi.map((P) =>
                  u.jsx("option", { value: P.key, children: P.label }, P.key),
                ),
              }),
            ],
          }),
          u.jsxs("label", {
            className: "hv-select",
            children: [
              u.jsx("span", { children: "الترتيب" }),
              u.jsxs("select", {
                value: h,
                onChange: (P) => m(P.target.value),
                "aria-label": "ترتيب المنتجات",
                children: [
                  u.jsx("option", {
                    value: "default",
                    children: "الترتيب الأصلي",
                  }),
                  u.jsx("option", { value: "cheap", children: "الأرخص الأول" }),
                  u.jsx("option", {
                    value: "expensive",
                    children: "الأغلى الأول",
                  }),
                  u.jsx("option", { value: "name", children: "الاسم أبجدياً" }),
                ],
              }),
            ],
          }),
        ],
      }),
      u.jsx(Rail, {
        label: "أقسام المنتجات",
        resetKey: o.trim() !== "",
        children: u.jsxs("div", {
          className: "hv-chips",
          "data-rail-items": "",
          children: [
          u.jsxs("button", {
            type: "button",
            className: "hv-chip",
            "aria-pressed": o.trim() !== "" || i === "all",
            onClick: () => {
              s("all");
              if (o.trim() !== "") a("");
            },
            children: ["الكل", u.jsx("i", { children: ce(String(n.length)) })],
          }),
          r.map((P) =>
            u.jsxs(
              "button",
              {
                type: "button",
                className: "hv-chip",
                "aria-pressed": o.trim() === "" && i === P,
                onClick: () => {
                  if (o.trim() !== "") a("");
                  s(P);
                },
                children: [
                  P,
                  u.jsx("i", { children: ce(String(l.get(P) ?? 0)) }),
                ],
              },
              P,
            ),
          ),
        ],
        }),
      }),
      C && x.length > 0
        ? u.jsxs("section", {
            className: "hv-featured",
            "aria-labelledby": "hv-featured-title",
            ref: N,
            children: [
              u.jsx("div", {
                className: "hv-featured-head",
                children: u.jsxs("div", {
                  children: [
                    u.jsx("h2", {
                      className: "hv-featured-title",
                      id: "hv-featured-title",
                      children: "مختارات HAVIX المميزة",
                    }),
                    u.jsx("p", {
                      className: "hv-featured-sub",
                      children: "بروتينات ومجموعات من أعلى فئة في الكتالوج.",
                    }),
                  ],
                }),
              }),
              u.jsx("div", {
                className: "hv-featured-grid",
                children: x.map((P, ze) =>
                  u.jsx(
                    "div",
                    {
                      className: "hv-featured-cell",
                      style: { "--i": ze },
                      children: u.jsx(ProductCard, {
                        product: P,
                        onOpen: T,
                        onAdd: g,
                        go: t,
                      }),
                    },
                    "featured-" + P.id,
                  ),
                ),
              }),
            ],
          })
        : null,
      f.length === 0
        ? u.jsx("p", {
            className: "hv-empty",
            children:
              "مفيش منتج بالاسم دا. جرّب كلمة تانية أو ابعت لنا على واتساب.",
          })
        : u.jsx("div", {
            className: "hv-grid",
            children: z.map((P) =>
              u.jsx(ProductCard, { product: P, onOpen: T, onAdd: g, go: t }, P.id),
            ),
          }),
      F > 0
        ? u.jsx("div", {
            className: "hv-more",
            children: u.jsxs("button", {
              type: "button",
              className: "hv-more-btn",
              onClick: () => k((P) => P + ai),
              children: [
                "شوف باقي المنتجات",
                u.jsx("span", { children: ce(String(F)) }),
              ],
            }),
          })
        : null,
      S
        ? u.jsx(Lightbox, {
            items: f,
            index: S.index,
            anchorTop: S.anchorTop,
            onClose: we,
            onMove: Nt,
          })
        : null,
    ],
  });
}
const jp = {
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
function Cp({ product: e, cart: t, go: n, back: r }) {
  const [l, i] = _.useState(1),
    [s, o] = _.useState(!1),
    // features and usage live on the product in products.json, so a product can never pick up
    // another product's text (they used to be a table keyed by the numeric id)
    features = Array.isArray(e.features) ? e.features : [],
    usage = Array.isArray(e.usage) ? e.usage : [],
    hasNotes = features.length > 0 || usage.length > 0;
  _.useEffect(() => {
    (i(1), o(!1));
  }, [e.id]);
  const a = _.useMemo(
      () =>
        getSettings()
          .products.filter((h) => h.cat === e.cat && h.id !== e.id)
          .slice(0, 4),
      [e],
    ),
    c = jp[e.cat] ?? "من كتالوج HAVIX.";
  function v() {
    (t.add(e.id, l), o(!0), window.setTimeout(() => o(!1), 2200));
  }
  return u.jsxs("div", {
    className: "hv-pdp",
    children: [
      u.jsxs("button", {
        type: "button",
        className: "hv-back",
        onClick: r,
        children: [
          u.jsx("svg", {
            viewBox: "0 0 24 24",
            "aria-hidden": "true",
            children: u.jsx("path", {
              d: "M15 5l-7 7 7 7",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "1.6",
              strokeLinecap: "round",
              strokeLinejoin: "round",
            }),
          }),
          u.jsx("span", { children: "رجوع" }),
        ],
      }),
      u.jsxs("div", {
        className: "hv-pdp-grid",
        children: [
          u.jsx("div", {
            className: "hv-pdp-media",
            style: { "--shot": `url("${e.img}")` },
            children: [
              u.jsx("img", {
                src: e.img,
                alt: "عبوة " + e.name + (e.size ? "، " + e.size : ""),
                onLoad: shotLoaded,
                width: 680,
                height: 900,
                decoding: "async",
              }),
              hasOffer(e)
                ? u.jsx("span", {
                    className: "hv-off-badge hv-off-badge-pdp",
                    children: offerLabel(e),
                  })
                : null,
            ],
          }),
          u.jsxs("div", {
            className: "hv-pdp-info",
            children: [
              u.jsx("p", { className: "hv-eyebrow", children: e.cat }),
              u.jsx("h1", { className: "hv-pdp-title", children: e.name }),
              e.latin
                ? u.jsx("p", { className: "hv-pdp-latin", children: e.latin })
                : null,
              e.price !== null
                ? u.jsxs("p", {
                    className: "hv-pdp-price",
                    children: [
                      Te(effectivePrice(e)),
                      u.jsx("i", { children: e.size ? " · " + e.size : "" }),
                      hasOffer(e)
                        ? u.jsx("s", { children: "بدل " + Te(e.price) })
                        : null,
                    ],
                  })
                : u.jsx("p", {
                    className: "hv-pdp-price",
                    children: "السعر على واتساب",
                  }),
              u.jsxs("p", {
                className: "hv-pdp-lede",
                children: [e.note ? e.note + ". " : "", c],
              }),
              stockOf(e) !== "in"
                ? u.jsx("p", {
                    className: "hv-stock-line hv-stock-" + stockOf(e),
                    children:
                      stockOf(e) === "out" ? "خلص من المخزن" : "آخر قطعة",
                  })
                : null,
              u.jsxs("div", {
                className: "hv-pdp-buy",
                children: [
                  u.jsx(Np, {
                    value: l,
                    onChange: (h) => i(Math.max(1, Math.min(20, h))),
                  }),
                  u.jsx("button", {
                    type: "button",
                    className: "hv-btn hv-btn-solid hv-pdp-add",
                    disabled: stockOf(e) === "out",
                    onClick: v,
                    children:
                      stockOf(e) === "out"
                        ? "خلص من المخزن"
                        : s
                          ? "اتضاف للسلة ✓"
                          : "ضيف للسلة",
                  }),
                ],
              }),
              u.jsxs("a", {
                className: "hv-pdp-wa",
                href: productOrderText(e),
                target: "_blank",
                rel: "noreferrer",
                children: [
                  u.jsx(WhatsAppIcon, {}),
                  u.jsx("span", { children: "أو اطلبه على واتساب على طول" }),
                ],
              }),
              hasNotes
                ? u.jsxs("div", {
                    className: "hv-pdp-notes",
                    children: [
                      features.length
                        ? u.jsxs("section", {
                            className: "hv-note-block",
                            children: [
                              u.jsx("h2", {
                                className: "hv-note-title",
                                children: "المميزات",
                              }),
                              u.jsx("ul", {
                                className: "hv-note-list",
                                children: features.map((h) =>
                                  u.jsx("li", { children: h }, h),
                                ),
                              }),
                            ],
                          })
                        : null,
                      usage.length
                        ? u.jsxs("section", {
                            className: "hv-note-block",
                            children: [
                              u.jsx("h2", {
                                className: "hv-note-title",
                                children: "طريقة الاستخدام",
                              }),
                              u.jsx("ul", {
                                className: "hv-note-list",
                                children: usage.map((h) =>
                                  u.jsx("li", { children: h }, h),
                                ),
                              }),
                            ],
                          })
                        : null,
                    ],
                  })
                : null,
              u.jsxs("dl", {
                className: "hv-pdp-details",
                children: [
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "القسم" }),
                      u.jsx("dd", { children: e.cat }),
                    ],
                  }),
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "الحجم" }),
                      u.jsx("dd", {
                        children: e.size ?? "زي ما هو موضح في الصورة",
                      }),
                    ],
                  }),
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "السعر" }),
                      u.jsx("dd", {
                        children: e.price !== null ? Te(effectivePrice(e)) : "على واتساب",
                      }),
                    ],
                  }),
                  u.jsxs("div", {
                    children: [
                      u.jsx("dt", { children: "التوصيل" }),
                      u.jsx("dd", {
                        children: "لكل محافظات مصر، ويتأكد معاكم على واتساب",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      a.length > 0
        ? u.jsxs("section", {
            className: "hv-pdp-related",
            children: [
              u.jsx("h2", {
                className: "hv-section-title hv-pdp-related-title",
                children: "من نفس القسم",
              }),
              u.jsx("ul", {
                className: "hv-pdp-related-list",
                children: a.map((h) =>
                  u.jsx(
                    "li",
                    {
                      children: u.jsxs("a", {
                        href: routeHref({ name: "product", id: h.id }),
                        onClick: (m) => {
                          (m.preventDefault(),
                            n({ name: "product", id: h.id }));
                        },
                        children: [
                          u.jsx("span", {
                            className: "hv-rel-media",
                            style: { "--shot": `url("${h.thumb}")` },
                            children: u.jsx("img", {
                              src: h.thumb,
                              alt: "عبوة " + h.name,
                              width: 120,
                              height: 160,
                              loading: "lazy",
                              decoding: "async",
                              onLoad: shotLoaded,
                            }),
                          }),
                          u.jsx("span", {
                            className: "hv-pdp-related-name",
                            children: h.name,
                          }),
                          u.jsx("span", {
                            className: "hv-pdp-related-price",
                            children:
                              h.price !== null ? Te(effectivePrice(h)) : "على واتساب",
                          }),
                        ],
                      }),
                    },
                    h.id,
                  ),
                ),
              }),
            ],
          })
        : null,
    ],
  });
}
function zp({ cart: e, go: t, back: n }) {
  return u.jsxs("div", {
    className: "hv-cart",
    children: [
      u.jsxs("button", {
        type: "button",
        className: "hv-back",
        onClick: n,
        children: [
          u.jsx("svg", {
            viewBox: "0 0 24 24",
            "aria-hidden": "true",
            children: u.jsx("path", {
              d: "M15 5l-7 7 7 7",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "1.6",
              strokeLinecap: "round",
              strokeLinejoin: "round",
            }),
          }),
          u.jsx("span", { children: "رجوع" }),
        ],
      }),
      u.jsx("h1", { className: "hv-cart-title", children: "السلة" }),
      e.lines.length === 0
        ? u.jsxs("div", {
            className: "hv-cart-empty",
            children: [
              u.jsx("p", { children: "السلة فاضية لسه." }),
              u.jsx("button", {
                type: "button",
                className: "hv-btn hv-btn-solid",
                onClick: () => t({ name: "home" }),
                children: "شوف المنتجات",
              }),
            ],
          })
        : u.jsxs(u.Fragment, {
            children: [
              u.jsx("ul", {
                className: "hv-cart-list",
                children: e.lines.map((r) =>
                  u.jsxs(
                    "li",
                    {
                      className: "hv-cart-line",
                      children: [
                        u.jsx("span", {
                          className: "hv-thumb",
                          style: { "--shot": `url("${r.product.thumb}")` },
                          children: u.jsx("img", {
                            src: r.product.thumb,
                            alt: "عبوة " + r.product.name,
                            width: 90,
                            height: 120,
                            loading: "lazy",
                            decoding: "async",
                            onLoad: shotLoaded,
                          }),
                        }),
                        u.jsxs("div", {
                          className: "hv-cart-line-main",
                          children: [
                            u.jsxs("div", {
                              className: "hv-cart-line-name",
                              children: [
                                u.jsx("a", {
                                  href: routeHref({ name: "product", id: r.id }),
                                  onClick: (l) => {
                                    (l.preventDefault(),
                                      t({ name: "product", id: r.id }));
                                  },
                                  children: r.product.name,
                                }),
                                r.product.size
                                  ? u.jsx("span", {
                                      className: "hv-cart-line-size",
                                      children: r.product.size,
                                    })
                                  : null,
                              ],
                            }),
                            u.jsxs("p", {
                              className: "hv-cart-line-price",
                              children: [
                                r.product.price === null
                                  ? u.jsx("span", { children: "السعر على واتساب" })
                                  : hasOffer(r.product)
                                    ? [
                                        u.jsx(
                                          "s",
                                          {
                                            className: "hv-cart-line-old",
                                            children: Te(r.product.price),
                                          },
                                          "old",
                                        ),
                                        u.jsx(
                                          "span",
                                          {
                                            className: "hv-cart-line-sep",
                                            "aria-hidden": "true",
                                            children: "·",
                                          },
                                          "sep",
                                        ),
                                        u.jsx(
                                          "span",
                                          {
                                            className: "hv-cart-line-off",
                                            children: offerLabel(r.product),
                                          },
                                          "off",
                                        ),
                                        u.jsx(
                                          "b",
                                          {
                                            className: "hv-cart-line-now",
                                            children: Te(effectivePrice(r.product)),
                                          },
                                          "now",
                                        ),
                                      ]
                                    : u.jsx("span", {
                                        children: Te(effectivePrice(r.product)),
                                      }),
                              ],
                            }),
                            u.jsxs("div", {
                              className: "hv-cart-line-actions",
                              children: [
                                u.jsx(Ep, {
                                  value: r.qty,
                                  onChange: (l) => e.setQty(r.id, l),
                                }),
                                u.jsx("button", {
                                  type: "button",
                                  className: "hv-cart-remove",
                                  onClick: () => e.remove(r.id),
                                  children: "شيل",
                                }),
                              ],
                            }),
                          ],
                        }),
                        u.jsx("p", {
                          className: "hv-cart-line-total",
                          children:
                            effectivePrice(r.product) === null
                              ? "—"
                              : Te(r.total),
                        }),
                      ],
                    },
                    r.id,
                  ),
                ),
              }),
              u.jsxs("div", {
                className: "hv-cart-sum",
                children: [
                  u.jsxs("p", {
                    children: [
                      u.jsx("span", { children: "عدد القطع" }),
                      u.jsx("b", { children: ce(String(e.count)) }),
                    ],
                  }),
                  e.saved > 0
                    ? u.jsxs("p", {
                        className: "hv-cart-sum-saved",
                        children: [
                          u.jsx("span", { children: "الإجمالي قبل الخصم" }),
                          u.jsx("b", { children: Te(e.before) }),
                        ],
                      })
                    : null,
                  e.saved > 0
                    ? u.jsxs("p", {
                        className: "hv-cart-sum-saved",
                        children: [
                          u.jsx("span", { children: "خصم العروض" }),
                          u.jsx("b", { children: "− " + Te(e.saved) }),
                        ],
                      })
                    : null,
                  u.jsxs("p", {
                    className: "hv-cart-sum-total",
                    children: [
                      u.jsx("span", { children: "إجمالي المنتجات" }),
                      u.jsx("b", {
                        children: e.unknownPrice
                          ? "السعر على واتساب"
                          : Te(e.subtotal),
                      }),
                    ],
                  }),
                  u.jsx("p", {
                    className: "hv-cart-sum-note",
                    children:
                      "التوصيل بيتحدد حسب المحافظة، ونأكده معاكم على واتساب.",
                  }),
                ],
              }),
              u.jsxs("div", {
                className: "hv-cart-actions",
                children: [
                  u.jsx("button", {
                    type: "button",
                    className: "hv-btn hv-btn-solid",
                    onClick: () => t({ name: "checkout" }),
                    children: "كمّل الطلب",
                  }),
                  u.jsx("button", {
                    type: "button",
                    className: "hv-btn hv-btn-ghost",
                    onClick: () => t({ name: "home" }),
                    children: "ضيف منتجات تانية",
                  }),
                ],
              }),
            ],
          }),
    ],
  });
}
function _p({ cart: e, go: t, back: n }) {
  const [r, l] = _.useState(mp),
    [i, s] = _.useState(!1),
    [sentOrder, setSentOrder] = _.useState(null),
    c = _.useMemo(() => vp(r), [r]),
    v = Object.keys(c).length === 0,
    h = _.useMemo(() => checkoutMessage(e.lines, r, e.subtotal), [e.lines, e.subtotal, r]);
  function m(y) {
    return {
      value: r[y],
      onChange: (k) => l((S) => ({ ...S, [y]: k.target.value })),
    };
  }
  if (sentOrder)
    return u.jsxs("div", {
      className: "hv-cart hv-checkout",
      children: [
        u.jsx("h1", { className: "hv-cart-title", children: "الطلب اتبعت" }),
        u.jsxs("div", {
          className: "hv-cart-empty",
          children: [
            u.jsx("p", {
              children:
                "فتحنا واتساب برسالة الطلب. لو مفتحش لوحده، اضغط الزرار ده:",
            }),
            u.jsx("a", {
              className: "hv-btn hv-btn-solid",
              href: sentOrder.href,
              target: "_blank",
              rel: "noreferrer",
              children: "افتح واتساب تاني",
            }),
            u.jsx("p", {
              className: "hv-cart-sum-note",
              children: "السلة اتفضت. لو الطلب مابعتهوش، رجّعه من هنا.",
            }),
            u.jsxs("div", {
              className: "hv-cart-actions",
              children: [
                u.jsx("button", {
                  type: "button",
                  className: "hv-btn hv-btn-ghost",
                  onClick: () => {
                    (e.restore(sentOrder.lines), setSentOrder(null));
                  },
                  children: "رجّع السلة",
                }),
                u.jsx("button", {
                  type: "button",
                  className: "hv-btn hv-btn-solid",
                  onClick: () => t({ name: "home" }),
                  children: "شوف منتجات تانية",
                }),
              ],
            }),
          ],
        }),
      ],
    });
  return e.lines.length === 0
    ? u.jsxs("div", {
        className: "hv-cart",
        children: [
          u.jsx("button", {
            type: "button",
            className: "hv-back",
            onClick: n,
            children: u.jsx("span", { children: "رجوع" }),
          }),
          u.jsx("h1", { className: "hv-cart-title", children: "السلة فاضية" }),
          u.jsxs("div", {
            className: "hv-cart-empty",
            children: [
              u.jsx("p", { children: "ضيف منتجات الأول وبعدين كمّل الطلب." }),
              u.jsx("button", {
                type: "button",
                className: "hv-btn hv-btn-solid",
                onClick: () => t({ name: "home" }),
                children: "شوف المنتجات",
              }),
            ],
          }),
        ],
      })
    : u.jsxs("div", {
        className: "hv-cart hv-checkout",
        children: [
          u.jsxs("button", {
            type: "button",
            className: "hv-back",
            onClick: n,
            children: [
              u.jsx("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true",
                children: u.jsx("path", {
                  d: "M15 5l-7 7 7 7",
                  fill: "none",
                  stroke: "currentColor",
                  strokeWidth: "1.6",
                  strokeLinecap: "round",
                  strokeLinejoin: "round",
                }),
              }),
              u.jsx("span", { children: "رجوع للسلة" }),
            ],
          }),
          u.jsxs("header", {
            className: "hv-checkout-head",
            children: [
              u.jsx("h1", {
                className: "hv-cart-title",
                children: "بيانات التوصيل",
              }),
              u.jsx("p", {
                className: "hv-checkout-lede",
                children:
                  "اكتب بياناتك، ونبعت الطلب على واتساب برسالة فيها المنتجات والكميات والإجمالي. مفيش دفع أونلاين.",
              }),
            ],
          }),
          u.jsxs("div", {
            className: "hv-checkout-grid",
            children: [
              u.jsxs("div", {
                className: "hv-checkout-form",
                children: [
                  u.jsx("h2", {
                    className: "hv-checkout-card-title",
                    children: "بياناتك",
                  }),
                  u.jsxs("form", {
                    className: "hv-form",
                    onSubmit: (y) => y.preventDefault(),
                    noValidate: !0,
                    children: [
                      u.jsxs("label", {
                        className: "hv-field",
                        children: [
                          u.jsx("span", { children: "الاسم" }),
                          u.jsx("input", {
                            type: "text",
                            name: "name",
                            autoComplete: "name",
                            ...m("name"),
                            "aria-invalid": i && !!c.name,
                          }),
                          i && c.name ? u.jsx("i", { children: c.name }) : null,
                        ],
                      }),
                      u.jsxs("label", {
                        className: "hv-field",
                        children: [
                          u.jsx("span", { children: "الموبايل" }),
                          u.jsx("input", {
                            type: "tel",
                            name: "phone",
                            inputMode: "numeric",
                            autoComplete: "tel",
                            dir: "ltr",
                            placeholder: "01xxxxxxxxx",
                            ...m("phone"),
                            "aria-invalid": i && !!c.phone,
                          }),
                          i && c.phone ? u.jsx("i", { children: c.phone }) : null,
                        ],
                      }),
                      u.jsxs("label", {
                        className: "hv-field",
                        children: [
                          u.jsx("span", { children: "المحافظة" }),
                          u.jsxs("select", {
                            name: "governorate",
                            ...m("governorate"),
                            "aria-invalid": i && !!c.governorate,
                            children: [
                              u.jsx("option", {
                                value: "",
                                children: "اختار المحافظة",
                              }),
                              hp.map((y) =>
                                u.jsx("option", { value: y, children: y }, y),
                              ),
                            ],
                          }),
                          i && c.governorate
                            ? u.jsx("i", { children: c.governorate })
                            : null,
                        ],
                      }),
                      u.jsxs("label", {
                        className: "hv-field hv-field-wide",
                        children: [
                          u.jsx("span", { children: "العنوان" }),
                          u.jsx("textarea", {
                            name: "address",
                            rows: 3,
                            autoComplete: "street-address",
                            placeholder: "الشارع، رقم العمارة، الدور، علامة مميزة",
                            ...m("address"),
                            "aria-invalid": i && !!c.address,
                          }),
                          i && c.address ? u.jsx("i", { children: c.address }) : null,
                        ],
                      }),
                      u.jsxs("label", {
                        className: "hv-field hv-field-wide",
                        children: [
                          u.jsx("span", { children: "ملاحظات (اختياري)" }),
                          u.jsx("textarea", {
                            name: "notes",
                            rows: 2,
                            placeholder: "أي حاجة تحب تقولها عن الطلب",
                            ...m("notes"),
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              u.jsxs("aside", {
                className: "hv-checkout-sum",
                children: [
                  u.jsx("h2", {
                    className: "hv-checkout-card-title",
                    children: "طلبك",
                  }),
                  u.jsx("ul", {
                    className: "hv-checkout-lines",
                    children: e.lines.map((y) =>
                      u.jsxs(
                        "li",
                        {
                          className: "hv-checkout-line",
                          children: [
                            u.jsx("span", {
                              className: "hv-thumb hv-thumb-sm",
                              style: { "--shot": `url("${y.product.thumb}")` },
                              children: u.jsx("img", {
                                src: y.product.thumb,
                                alt: "عبوة " + y.product.name,
                                width: 46,
                                height: 46,
                                loading: "lazy",
                                decoding: "async",
                                onLoad: shotLoaded,
                              }),
                            }),
                            u.jsxs("div", {
                              className: "hv-checkout-line-main",
                              children: [
                                u.jsx("b", { children: y.product.name }),
                                u.jsxs("span", {
                                  children: [
                                    y.product.size ? y.product.size + " · " : "",
                                    ce(String(y.qty)) + " × ",
                                    effectivePrice(y.product) != null
                                      ? Te(effectivePrice(y.product))
                                      : "السعر على واتساب",
                                  ],
                                }),
                              ],
                            }),
                            u.jsx("em", {
                              children:
                                effectivePrice(y.product) === null
                                  ? "—"
                                  : Te(y.total),
                            }),
                          ],
                        },
                        y.id,
                      ),
                    ),
                  }),
                  u.jsxs("div", {
                    className: "hv-checkout-totals",
                    children: [
                      e.saved > 0
                        ? u.jsxs("p", {
                            children: [
                              u.jsx("span", { children: "الإجمالي قبل الخصم" }),
                              u.jsx("b", { children: Te(e.before) }),
                            ],
                          })
                        : null,
                      e.saved > 0
                        ? u.jsxs("p", {
                            children: [
                              u.jsx("span", { children: "خصم العروض" }),
                              u.jsx("b", { children: "− " + Te(e.saved) }),
                            ],
                          })
                        : null,
                      u.jsxs("p", {
                        className: "hv-checkout-total",
                        children: [
                          u.jsx("span", { children: "إجمالي المنتجات" }),
                          u.jsx("b", {
                            children: e.unknownPrice
                              ? "السعر على واتساب"
                              : Te(e.subtotal),
                          }),
                        ],
                      }),
                    ],
                  }),
                  u.jsxs("a", {
                    className: "hv-btn hv-btn-solid hv-checkout-send",
                    href: v ? yp(h) : "#/checkout",
                    target: "_blank",
                    rel: "noreferrer",
                    onClick: (y) => {
                      if ((s(!0), !v)) {
                        y.preventDefault();
                        return;
                      }
                      // the order is going to WhatsApp now: keep a copy for undo, then empty the cart
                      setSentOrder({
                        href: yp(h),
                        lines: e.lines.map((line) => ({ id: line.id, qty: line.qty })),
                      });
                      e.clear();
                    },
                    children: [
                      u.jsx(WhatsAppIcon, {}),
                      u.jsx("span", { children: "أرسل الطلب على واتساب" }),
                    ],
                  }),
                  i && !v
                    ? u.jsx("p", {
                        className: "hv-checkout-hint",
                        children: "لسه فيه بيانات ناقصة فوق.",
                      })
                    : null,
                  u.jsx("p", {
                    className: "hv-checkout-note",
                    children:
                      "التوصيل بيتحدد حسب المحافظة، ونأكده معاكم على واتساب.",
                  }),
                ],
              }),
            ],
          }),
          i && !v
            ? u.jsx("p", {
                className: "hv-checkout-hint",
                children: "لسه فيه بيانات ناقصة فوق.",
              })
            : null,
        ],
      });
}
function Mp() {
  const e = useReveal("all"),
    [s, o] = _.useState("loading"),
    t = useCart(s === "ready"),
    { route: n, go: r, back: l, resync: i } = useRouter();
  _.useEffect(() => {
    let c = !0;
    return (
      loadCatalog(ao)
        .then(() => {
          c && (i(), o("ready"));
        })
        .catch(() => c && o("failed")),
      () => {
        c = !1;
      }
    );
  }, [i]);
  const a = n.name === "product" ? productById(n.id) : void 0;
  _.useEffect(() => {
    applyHead(n, n.name === "product" ? productById(n.id) : void 0);
  }, [n, s]);
  return u.jsx(lp, {
    dir: "rtl",
    lang: "ar",
    children: u.jsxs("div", {
      className: "hv",
      ref: e,
      children: [
        u.jsx("svg", {
          className: "hv-defs",
          "aria-hidden": "true",
          focusable: "false",
          children: u.jsx("defs", {
            children: u.jsxs("linearGradient", {
              id: "hv-gold-line",
              x1: "0",
              y1: "0",
              x2: "1",
              y2: "0",
              children: [
                u.jsx("stop", {
                  offset: "0",
                  stopColor: "#ce9a89",
                  stopOpacity: "0.05",
                }),
                u.jsx("stop", {
                  offset: "0.5",
                  stopColor: "#ce9a89",
                  stopOpacity: "0.55",
                }),
                u.jsx("stop", {
                  offset: "1",
                  stopColor: "#ce9a89",
                  stopOpacity: "0.05",
                }),
              ],
            }),
          }),
        }),
        u.jsxs("header", {
          className: "hv-head",
          children: [
            u.jsx("a", {
              className: "hv-brand",
              href: routeHref({ name: "home" }),
              onClick: (c) => {
                (c.preventDefault(), r({ name: "home" }));
              },
              "aria-label": "HAVIX — الصفحة الرئيسية",
              children: [
                u.jsx("img", {
                className: "hv-brand-img",
                src: hl,
                alt: "HAVIX Cosmetics",
                width: 320,
                height: 320,
                decoding: "async",
              }),
                u.jsx("span", { className: "hv-brand-word", children: "HAVIX" }),
              ],
            }),
            u.jsxs("div", {
              className: "hv-head-actions",
              children: [
                u.jsxs("a", {
                  className: "hv-cart-btn",
                  href: routeHref({ name: "cart" }),
                  onClick: (c) => {
                    (c.preventDefault(), r({ name: "cart" }));
                  },
                  "aria-label":
                    "السلة، " +
                    (t.count === 1
                      ? "قطعة واحدة"
                      : t.count === 2
                        ? "قطعتين"
                        : ce(String(t.count)) +
                          (t.count >= 3 && t.count <= 10 ? " قطع" : " قطعة")),
                  children: [
                    u.jsxs("svg", {
                      viewBox: "0 0 24 24",
                      "aria-hidden": "true",
                      children: [
                        u.jsx("path", {
                          d: "M4 7h16l-1.4 11.2A2 2 0 0 1 16.6 20H7.4a2 2 0 0 1-2-1.8L4 7Z",
                          fill: "none",
                          stroke: "currentColor",
                          strokeWidth: "1.5",
                          strokeLinejoin: "round",
                        }),
                        u.jsx("path", {
                          d: "M9 7a3 3 0 0 1 6 0",
                          fill: "none",
                          stroke: "currentColor",
                          strokeWidth: "1.5",
                          strokeLinecap: "round",
                        }),
                      ],
                    }),
                    u.jsx("span", { children: "السلة" }),
                    t.count > 0
                      ? u.jsx("b", { children: ce(String(t.count)) })
                      : null,
                  ],
                }),
                u.jsxs("a", {
                  className: "hv-head-link",
                  href: cartWaHref(t),
                  target: "_blank",
                  rel: "noreferrer",
                  children: [
                    u.jsx(WhatsAppIcon, {}),
                    u.jsx("span", { children: "اطلب" }),
                  ],
                }),
              ],
            }),
          ],
        }),
        s === "ready" ? u.jsx(CampaignBanner, {}) : null,
        s !== "ready"
          ? u.jsx("section", {
              className: "hv-section hv-route",
              children:
                s === "loading"
                  ? u.jsx("p", {
                      className: "hv-loading",
                      children: "بنجهز المنتجات…",
                    })
                  : u.jsxs("p", {
                      className: "hv-loading",
                      children: [
                        "مش قادرين نحمّل المنتجات دلوقتي. جرّب تحديث الصفحة، أو",
                        " ",
                        u.jsx("a", {
                          className: "hv-phone",
                          href: cartWaHref(t),
                          target: "_blank",
                          rel: "noreferrer",
                          children: "كلمنا على واتساب",
                        }),
                        ".",
                      ],
                    }),
            })
          : n.name === "home"
            ? u.jsxs(u.Fragment, {
                children: [
                  u.jsx(Hero, { waHref: cartWaHref(t), products: getSettings().products, sections: getSettings().categories.length, activity: getSettings().activity }),
                  u.jsx(FeaturedRail, { go: r }),
                  u.jsx(Rule, {}),
                  u.jsxs("section", {
                    className: "hv-section",
                    id: "products",
                    children: [
                      u.jsxs("div", {
                        className: "hv-section-head",
                        "data-reveal": !0,
                        children: [
                          u.jsx("p", {
                            className: "hv-eyebrow",
                            children: "المنتجات",
                          }),
                          u.jsx("h2", {
                            className: "hv-section-title",
                            children: "كتالوج HAVIX كامل",
                          }),
                          u.jsx("p", {
                            className: "hv-section-lede",
                            children:
                              "بروتينات ومجموعات عناية وترميمات وأجهزة ومستلزمات صالونات، في مكان واحد. كل صورة تفتح بالحجم الكامل، والطلب من واتساب.",
                          }),
                        ],
                      }),
                      u.jsx(Sp, { cart: t, go: r }),
                    ],
                  }),
                  u.jsx(Rule, {}),
                  u.jsxs("section", {
                    className: "hv-section hv-why",
                    children: [
                      u.jsxs("div", {
                        className: "hv-section-head",
                        "data-reveal": !0,
                        children: [
                          u.jsx("p", {
                            className: "hv-eyebrow",
                            children: "ليه HAVIX",
                          }),
                          u.jsx("h2", {
                            className: "hv-section-title",
                            children: "حاجات صغيرة بتفرق في النتيجة",
                          }),
                        ],
                      }),
                      u.jsxs("ul", {
                        className: "hv-why-list",
                        children: [
                          u.jsxs("li", {
                            "data-reveal": !0,
                            children: [
                              u.jsx("span", {
                                className: "hv-why-num",
                                children: "1",
                              }),
                              u.jsxs("div", {
                                children: [
                                  u.jsx("h3", { children: "لتر كامل" }),
                                  u.jsx("p", {
                                    children:
                                      "1000 مل في العبوة، تكفي البيت وتكفي الصالون.",
                                  }),
                                ],
                              }),
                            ],
                          }),
                          u.jsxs("li", {
                            "data-reveal": !0,
                            children: [
                              u.jsx("span", {
                                className: "hv-why-num",
                                children: "2",
                              }),
                              u.jsxs("div", {
                                children: [
                                  u.jsx("h3", {
                                    children: "تركيبات بدرجة احترافية",
                                  }),
                                  u.jsx("p", {
                                    children:
                                      "كل تركيبة مكتوب عليها استخدام احترافي، وبعضها بدون فورمالين.",
                                  }),
                                ],
                              }),
                            ],
                          }),
                          u.jsxs("li", {
                            "data-reveal": !0,
                            children: [
                              u.jsx("span", {
                                className: "hv-why-num",
                                children: "3",
                              }),
                              u.jsxs("div", {
                                children: [
                                  u.jsx("h3", {
                                    children: "اختيار على حسب شعرك",
                                  }),
                                  u.jsx("p", {
                                    children:
                                      "من الكولاجين للترميم، للكافيار للتنعيم، لأرجان ضد التساقط.",
                                  }),
                                ],
                              }),
                            ],
                          }),
                          u.jsxs("li", {
                            "data-reveal": !0,
                            children: [
                              u.jsx("span", {
                                className: "hv-why-num",
                                children: "4",
                              }),
                              u.jsxs("div", {
                                children: [
                                  u.jsx("h3", { children: "الطلب في دقيقة" }),
                                  u.jsx("p", {
                                    children:
                                      "تحط المنتجات في السلة، وتبعت الطلب كله على واتساب مرة واحدة.",
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                  u.jsx(Rule, {}),
                  u.jsxs("section", {
                    className: "hv-delivery",
                    "data-reveal": !0,
                    children: [
                      u.jsx(Motes, { count: 5 }),
                      u.jsx("p", {
                        className: "hv-eyebrow",
                        children: "التوصيل",
                      }),
                      u.jsx("h2", {
                        className: "hv-delivery-title",
                        children: "توصيل لكل محافظات مصر",
                      }),
                      u.jsxs("p", {
                        className: "hv-delivery-note",
                        children: [
                          "حط طلبك في السلة وابعته على واتساب على الرقم",
                          " ",
                          u.jsx("a", {
                            className: "hv-phone",
                            href: cartWaHref(t),
                            target: "_blank",
                            rel: "noreferrer",
                            children: u.jsx("bdi", {
                              dir: "ltr",
                              children: displayPhone(),
                            }),
                          }),
                          "، وإحنا نأكد الطلب والتوصيل.",
                        ],
                      }),
                      u.jsxs("a", {
                        className: "hv-btn hv-btn-solid",
                        href: cartWaHref(t),
                        target: "_blank",
                        rel: "noreferrer",
                        children: [
                          u.jsx(WhatsAppIcon, {}),
                          u.jsx("span", { children: "اطلب على واتساب" }),
                        ],
                      }),
                    ],
                  }),
                ],
              })
            : n.name === "product" && a
              ? u.jsx("section", {
                  className: "hv-section hv-route",
                  children: u.jsx(Cp, { product: a, cart: t, go: r, back: l }),
                })
              : n.name === "cart"
                ? u.jsx("section", {
                    className: "hv-section hv-route",
                    children: u.jsx(zp, { cart: t, go: r, back: l }),
                  })
                : u.jsx("section", {
                    className: "hv-section hv-route",
                    children: u.jsx(_p, { cart: t, go: r, back: l }),
                  }),
        u.jsx(Rule, {}),
        u.jsxs("footer", {
          className: "hv-foot",
          children: [
            u.jsxs("div", {
              className: "hv-foot-grid",
              children: [
                u.jsxs("div", {
                  className: "hv-foot-block",
                  children: [
                    u.jsx("p", {
                      className: "hv-foot-title",
                      children: "الطلب والتواصل",
                    }),
                    u.jsxs("a", {
                      className: "hv-foot-wa",
                      href: cartWaHref(t),
                      target: "_blank",
                      rel: "noreferrer",
                      children: [
                        u.jsx(WhatsAppIcon, {}),
                        u.jsx("span", { children: "اطلب على واتساب" }),
                      ],
                    }),
                    u.jsx("a", {
                      className: "hv-foot-phone",
                      href: "tel:+" + String(getSettings().whatsapp || "").replace(/\D/g, ""),
                      children: u.jsx("bdi", { dir: "ltr", children: displayPhone() }),
                    }),
                  ],
                }),
                u.jsxs("div", {
                  className: "hv-foot-block",
                  children: [
                    u.jsx("p", {
                      className: "hv-foot-title",
                      children: "التوصيل",
                    }),
                    u.jsx("p", {
                      className: "hv-foot-note",
                      children:
                        "توصيل لكل محافظات مصر. مصاريف التوصيل بتتحدد حسب المحافظة، ونأكدها معاكم على واتساب قبل الشحن.",
                    }),
                  ],
                }),
                u.jsxs("div", {
                  className: "hv-foot-block",
                  children: [
                    u.jsx("p", {
                      className: "hv-foot-title",
                      children: "تصفح",
                    }),
                    u.jsx("a", {
                      className: "hv-foot-link",
                      href: routeHref({ name: "home" }),
                      onClick: (c) => {
                        (c.preventDefault(), r({ name: "home" }));
                      },
                      children: "كل المنتجات",
                    }),
                    u.jsx("a", {
                      className: "hv-foot-link",
                      href: routeHref({ name: "cart" }),
                      onClick: (c) => {
                        (c.preventDefault(), r({ name: "cart" }));
                      },
                      children: "السلة",
                    }),
                  ],
                }),
              ],
            }),
            u.jsxs("div", {
              className: "hv-foot-base",
              children: [
                u.jsx("img", {
                  className: "hv-brand-img hv-brand-img-foot",
                  src: hl,
                  alt: "HAVIX Cosmetics",
                  width: 320,
                  height: 320,
                  loading: "lazy",
                  decoding: "async",
                }),
                u.jsx("p", {
                  className: "hv-foot-line",
                  children: "عناية احترافية بالشعر. توصيل لكل محافظات مصر.",
                }),
              ],
            }),
          ],
        }),
        n.name === "home"
          ? u.jsx(SiteHeader, { cart: t })
          : null,
        u.jsx(AddedBar, { cart: t, route: n, go: r }),
      ],
    }),
  });
}
document.documentElement.classList.add("hv-motion");
const Ml = document.createElement("link");
Ml.rel = "icon";
Ml.type = "image/png";
Ml.href = hl;
document.head.appendChild(Ml);
const qs = document.createElement("link");
qs.rel = "apple-touch-icon";
qs.href = hl;
document.head.appendChild(qs);
_c(document.getElementById("root")).render(
  u.jsx(ip, { children: u.jsx(Mp, {}) }),
);
