import * as u from "react/jsx-runtime";
import { routeHref } from "../app/router.js";
import { shotLoaded } from "../lib/shot-loaded.js";
import { Vn } from "../lib/format.js";
import { hasOffer, offerLabel, stockOf } from "../catalog/price-view.js";
import { productOrderText } from "../lib/order-message.js";
import { thumbSmall, thumbFallback } from "../lib/thumb.js";
import { WhatsAppIcon } from "./WhatsAppIcon.jsx";

// One product in the catalogue grid: the photo, the name, the price, and the two ways to
// act on it (open the photo, or order this product on WhatsApp).
export function ProductCard({ product, onOpen, onAdd, go, eager }) {
  const e = product, t = onOpen, n = onAdd, r = go;
  return u.jsxs("article", {
    className: "hv-card",
    children: [
      u.jsxs("button", {
        type: "button",
        className: "hv-card-media",
        style: { "--shot": `url("${thumbSmall(e.thumb, 256)}")` },
        onClick: (l) => t(e, l.currentTarget),
        "aria-label": "اعرض صورة " + e.name + " بالحجم الكامل",
        children: [
          u.jsx("img", {
            // the browser picks the copy its box needs instead of always taking the 360px one
            src: thumbSmall(e.thumb, 256),
            srcSet: thumbSmall(e.thumb, 96) + " 96w, " + thumbSmall(e.thumb, 256) + " 256w, " + e.thumb + " 360w",
            sizes: "(max-width: 700px) 24vw, 160px",
            alt: "عبوة " + e.name + (e.size ? "، " + e.size : ""),
            // the first row is on screen at once, so it loads with the page; the rest wait
            loading: eager ? "eager" : "lazy",
            onLoad: shotLoaded,
            onError: thumbFallback(e.thumb),
            decoding: "async",
            width: 360,
            height: 480,
          }),
          u.jsx("span", { className: "hv-card-fade", "aria-hidden": "true" }),
          hasOffer(e)
            ? u.jsx("span", {
                className: "hv-off-badge",
                children: offerLabel(e),
              })
            : null,
          stockOf(e) !== "in"
            ? u.jsx("span", {
                className: "hv-stock-badge hv-stock-" + stockOf(e),
                children: stockOf(e) === "out" ? "خلص" : "آخر قطعة",
              })
            : null,
        ],
      }),
      u.jsxs("div", {
        className: "hv-card-body",
        children: [
          u.jsx("h3", {
            className: "hv-card-name",
            children: u.jsx("a", {
              href: routeHref({ name: "product", id: e.id }),
              onClick: (l) => {
                (l.preventDefault(), r({ name: "product", id: e.id }));
              },
              children: e.name,
            }),
          }),
          u.jsxs("p", {
            className: "hv-card-cat",
            children: [e.cat, e.size ? " · " + e.size : ""],
          }),
          u.jsxs("div", {
            className: "hv-card-foot",
            children: [
              e.price !== null
                ? hasOffer(e)
                  ? u.jsxs("span", {
                      className: "hv-price hv-price-off",
                      children: [
                        u.jsxs("b", {
                          className: "hv-price-now",
                          children: [Vn(e.offer), u.jsx("i", { children: "ج.م" })],
                        }),
                        u.jsxs("s", {
                          className: "hv-price-old",
                          children: [Vn(e.price), u.jsx("i", { children: "ج.م" })],
                        }),
                      ],
                    })
                  : u.jsxs("span", {
                      className: "hv-price",
                      children: [Vn(e.price), u.jsx("i", { children: "ج.م" })],
                    })
                : u.jsx("span", {
                    className: "hv-price hv-price-na",
                    children: "اسأل على السعر",
                  }),
              u.jsxs("a", {
                className: "hv-order hv-order-sm",
                href: productOrderText(e),
                target: "_blank",
                rel: "noreferrer",
                "aria-label": "اطلب " + e.name + " على واتساب",
                children: [u.jsx(WhatsAppIcon, {}), u.jsx("span", { children: "اطلب" })],
              }),
            ],
          }),
          u.jsxs("button", {
            type: "button",
            className: "hv-add",
            disabled: stockOf(e) === "out",
            onClick: () => n(e),
            "aria-label":
              stockOf(e) === "out"
                ? e.name + " خلص من المخزن"
                : "ضيف " + e.name + " للسلة",
            children:
              stockOf(e) === "out"
                ? "خلص من المخزن"
                : [
                    u.jsx("span", { "aria-hidden": "true", children: "+" }),
                    " ضيف للسلة",
                  ],
          }),
        ],
      }),
    ],
  });
}
