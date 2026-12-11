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
import { haystack, matchesQuery, haystackOf } from "./catalog/search.js";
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
import { CatalogPage } from "./pages/Catalog.jsx";
import { ProductPage } from "./pages/Product.jsx";
import { CartPage } from "./pages/Cart.jsx";
import { CheckoutPage } from "./pages/Checkout.jsx";
import { QtyStepper } from "./components/QtyStepper.jsx";
import { useHideOnScrollDown } from "./app/useHideOnScrollDown.js";
// the product page stops the stepper at 1; a cart line may reach 0 to drop the line
const Np = (props) => u.jsx(QtyStepper, { ...props, floor: 1 });
const Ep = (props) => u.jsx(QtyStepper, props);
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
function yp(e) {
  return "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(e);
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
                      u.jsx(CatalogPage, { cart: t, go: r }),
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
                  children: u.jsx(ProductPage, { product: a, cart: t, go: r, back: l }),
                })
              : n.name === "cart"
                ? u.jsx("section", {
                    className: "hv-section hv-route",
                    children: u.jsx(CartPage, { cart: t, go: r, back: l }),
                  })
                : u.jsx("section", {
                    className: "hv-section hv-route",
                    children: u.jsx(CheckoutPage, { cart: t, go: r, back: l }),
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
