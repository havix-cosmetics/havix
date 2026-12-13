import * as _ from "react";
import * as u from "react/jsx-runtime";
import { getSettings } from "../app/settings.js";
import { routeHref } from "../app/router.js";
import { Te } from "../lib/format.js";
import { effectivePrice, hasOffer, offerLabel, stockOf } from "../catalog/price-view.js";
import { shotLoaded } from "../lib/shot-loaded.js";
import { thumbSmall, thumbFallback } from "../lib/thumb.js";
import { WhatsAppIcon } from "../components/WhatsAppIcon.jsx";
import { ProductQty } from "../components/QtyStepper.jsx";
import { CATEGORY_COPY } from "../catalog/category-copy.js";
import { categoryPath } from "../catalog/slug.js";
import { productOrderText } from "../lib/order-message.js";

// One product: the photo, the name, the price, the two ways to order, the details and the
// related row.

export function ProductPage({ product: e, cart: t, go: n, back: r }) {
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
    c = CATEGORY_COPY[e.cat] ?? "من كتالوج HAVIX.";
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
              u.jsxs("nav", {
                className: "hv-eyebrow hv-crumbs",
                "aria-label": "مسار التنقل",
                children: [
                  u.jsx("a", {
                    href: "/",
                    onClick: (h) => {
                      (h.preventDefault(), n({ name: "home" }));
                    },
                    children: "HAVIX",
                  }),
                  u.jsx("span", { "aria-hidden": "true", children: " / " }),
                  u.jsx("a", {
                    href: categoryPath(e.cat),
                    onClick: (h) => {
                      (h.preventDefault(), n({ name: "category", cat: e.cat }));
                    },
                    children: e.cat,
                  }),
                  u.jsx("span", { "aria-hidden": "true", children: " / " }),
                  u.jsx("span", { "aria-current": "page", children: e.name }),
                ],
              }),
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
                  u.jsx(ProductQty, {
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
                      key: h.id,
                      children: u.jsxs("a", {
                        href: routeHref({ name: "product", id: h.id }),
                        onClick: (m) => {
                          (m.preventDefault(),
                            n({ name: "product", id: h.id }));
                        },
                        children: [
                          u.jsx("span", {
                            className: "hv-rel-media",
                            style: { "--shot": `url("${thumbSmall(h.thumb, 256)}")` },
                            children: u.jsx("img", {
                              src: thumbSmall(h.thumb, 256),
                              srcSet: thumbSmall(h.thumb, 96) + " 96w, " + thumbSmall(h.thumb, 256) + " 256w, " + h.thumb + " 360w",
                              sizes: "(max-width: 700px) 40vw, 158px",
                              alt: "عبوة " + h.name,
                              width: 120,
                              height: 160,
                              loading: "lazy",
                              decoding: "async",
                              onLoad: shotLoaded,
                              onError: thumbFallback(h.thumb),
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
