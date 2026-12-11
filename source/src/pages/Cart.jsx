import * as _ from "react";
import * as u from "react/jsx-runtime";
import { routeHref } from "../app/router.js";
import { ce, Te } from "../lib/format.js";
import { shotLoaded } from "../lib/shot-loaded.js";
import { thumbSmall, thumbFallback } from "../lib/thumb.js";
import { CartQty } from "../components/QtyStepper.jsx";
import { effectivePrice, hasOffer, offerLabel } from "../catalog/price-view.js";

// The cart: the lines, the quantity steppers, the totals and the way to the order.

export function CartPage({ cart: e, go: t, back: n }) {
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
                          style: { "--shot": `url("${thumbSmall(r.product.thumb, 96)}")` },
                          children: u.jsx("img", {
                            src: thumbSmall(r.product.thumb, 96),
                            alt: "عبوة " + r.product.name,
                            width: 90,
                            height: 120,
                            loading: "lazy",
                            decoding: "async",
                            onLoad: shotLoaded,
                            onError: thumbFallback(r.product.thumb),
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
                                u.jsx(CartQty, {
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
