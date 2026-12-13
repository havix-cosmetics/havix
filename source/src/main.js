import * as _ from "react";
import * as u from "react/jsx-runtime";
import { createRoot as _c, hydrateRoot as _h } from "react-dom/client";
import "./styles/index.css";
import Hero from "./Hero.jsx";
import { initAnalytics } from "./app/analytics.js";
import { getSettings } from "./app/settings.js";
import { ce } from "./lib/format.js";

import { cartWaHref } from "./lib/order-message.js";

import { productById, loadCatalog } from "./catalog/catalog.js";
import { useCart } from "./app/cart.js";
import { applyHead } from "./app/head.js";


import { routeHref, useRouter } from "./app/router.js";

import { WhatsAppIcon } from "./components/WhatsAppIcon.jsx";


import { SiteHeader } from "./components/SiteHeader.jsx";
import { FeaturedRail } from "./components/FeaturedRail.jsx";
import { AddedBar } from "./components/AddedBar.jsx";
import { CampaignBanner } from "./components/CampaignBanner.jsx";
import { Motes, Rule } from "./components/Ornaments.jsx";
import { useReveal } from "./app/useReveal.js";
import { displayPhone } from "./lib/display-phone.js";
import { CatalogPage } from "./pages/Catalog.jsx";
import { CategoryPage, NotFoundPage } from "./pages/Category.jsx";
import { ProductPage } from "./pages/Product.jsx";
import { CartPage } from "./pages/Cart.jsx";
import { CheckoutPage } from "./pages/Checkout.jsx";
import { flushOrderQueue } from "./lib/order-client.js";

initAnalytics();
import hl from "./photos/havix-emblem.webp";
// the emblem is drawn at 64-84px in the header and the footer, so the publish step writes a 128px
// copy beside it; the 320px original stays for the bigger uses and as the fallback
const hlSmall = hl.replace(/havix-emblem[^/]*\.webp$/, "emblem-128.webp");

// The site root, used to turn the relative paths in products.json into absolute URLs.
function siteRoot() {
  const e = import.meta;
  return e.url ? new URL("../", e.url) : new URL(".", document.baseURI);
}
const BASE_URL = siteRoot();
// Root-relative, not absolute: the same string on the server and in the browser, so React can
// hydrate the generated page instead of throwing it away over a host name. Canonical and og
// tags get their absolute form from site.json in head.js.
function absoluteUrl(path) {
  const p = String(path || "");
  // already absolute (http:, //host) or a hash/route: leave it alone
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(p)) return p;
  // Everything resolves against the site root, never against the page's own folder: on /p/109 a
  // page-relative base turns products.json into /p/products.json, which the host answers with HTML.
  // BASE_URL comes from the bundle's own URL, so it is the site root wherever the site is mounted.
  // The prerender runs from a folder on disk, so a file: root would hand back that folder's path
  // (/opt/buildhome/repo/source/products/...) and bake it into the page. With no origin there is no
  // site root but "/", and that is the same string the browser produces below, so the page hydrates
  // instead of being thrown away.
  if (!BASE_URL || BASE_URL.protocol === "file:") return "/" + p.replace(/^\.?\//, "");
  const u = new URL(p, BASE_URL);
  return u.pathname + u.search;
}
export function App() {
  const e = useReveal("all"),
    // the generated page carries the catalogue, so the first render already has products:
    // starting in "loading" and flipping a tick later is what moved the page under the reader
    [s, o] = _.useState(() => (typeof window !== "undefined" && window.__HV_CATALOG__ ? "ready" : "loading")),
    t = useCart(s === "ready"),
    { route: n, go: r, back: l, resync: i } = useRouter();
  _.useEffect(() => {
    // with the catalogue already in the page there is nothing to fetch and nothing to flip:
    // an update landing while React is still hydrating is exactly what it refuses
    if (typeof window !== "undefined" && window.__HV_CATALOG__) return;
    let c = !0;
    return (
      loadCatalog(absoluteUrl)
        .then(() => {
          c && (i(), o("ready"));
        })
        .catch(() => c && o("failed")),
      () => {
        c = !1;
      }
    );
  }, [i]);
  // an order whose sheet write failed on an earlier visit is sent once more when the site is
  // opened again; its reference makes a second row impossible
  _.useEffect(() => {
    flushOrderQueue();
  }, []);
  const a = n.name === "product" ? productById(n.id) : void 0;
  _.useEffect(() => {
    // the generated page already carries the right head; rewriting it from a catalogue that is
    // still loading would label a product page as the home page for a moment
    if (s !== "ready") return;
    applyHead(n, n.name === "product" ? productById(n.id) : void 0);
  }, [n, s]);
  return u.jsx("div", {
    dir: "rtl",
    lang: "ar",
    children: u.jsxs("div", {
      className: "hv",
      ref: e,
      children: [
        u.jsx("a", {
          className: "hv-skip",
          href: "#hv-main",
          children: "تخطي إلى المحتوى",
        }),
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
                u.jsx(
                  "img",
                  {
                    className: "hv-brand-img",
                    src: hlSmall,
                    alt: "HAVIX Cosmetics",
                    width: 320,
                    height: 320,
                    decoding: "async",
                    onError: (c) => {
                      const el = c.currentTarget;
                      if (!el.dataset.emblemFallback) {
                        el.dataset.emblemFallback = "1";
                        el.src = hl;
                      }
                    },
                  },
                  "brand-mark",
                ),
                u.jsx("span", { className: "hv-brand-word", children: "HAVIX" }, "brand-word"),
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
        u.jsx("main", {
          id: "hv-main",
          className: "hv-main",
          children:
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
            : n.name === "product"
              ? u.jsx("section", {
                  className: "hv-section hv-route",
                  children: a
                    ? u.jsx(ProductPage, { product: a, cart: t, go: r, back: l })
                    : u.jsx(NotFoundPage, { go: r }),
                })
              : n.name === "category"
                ? u.jsx("section", {
                    className: "hv-section hv-route",
                    children: u.jsx(CategoryPage, { cat: n.cat, cart: t, go: r }),
                  })
                : n.name === "cart"
                  ? u.jsx("section", {
                      className: "hv-section hv-route",
                      children: u.jsx(CartPage, { cart: t, go: r, back: l }),
                    })
                  : n.name === "checkout"
                    ? u.jsx("section", {
                        className: "hv-section hv-route",
                        children: u.jsx(CheckoutPage, { cart: t, go: r, back: l }),
                      })
                    : u.jsx("section", {
                        className: "hv-section hv-route",
                        children: u.jsx(NotFoundPage, { go: r }),
                      }),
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
                  src: hlSmall,
                  onError: (c) => {
                    const el = c.currentTarget;
                    if (!el.dataset.emblemFallback) {
                      el.dataset.emblemFallback = "1";
                      el.src = hl;
                    }
                  },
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
// The tab icon and the phone home-screen icon, both the emblem.
for (const [rel, type] of [["icon", "image/png"], ["apple-touch-icon", null]]) {
  const link = document.createElement("link");
  link.rel = rel;
  if (type) link.type = type;
  link.href = hl;
  document.head.appendChild(link);
}
// The generated index.html already carries the real home markup, so the first paint is the
// shop itself. Hydrate it instead of replacing it: replacing the nodes is what the browser
// scores as layout shift, even when the pixels land in the same place.
// The generated page carries the catalogue, so the settings are set before React renders and the
// first render already has products. Doing it inside the component would update state during
// hydration, which React refuses.
if (typeof window !== "undefined" && window.__HV_CATALOG__) loadCatalog(absoluteUrl);
const _el = typeof document !== "undefined" && document.getElementById ? document.getElementById("root") : null;
if (_el) {
  const tree = u.jsx(u.Fragment, { children: u.jsx(App, {}) });
  // hydrateRoot takes the tree as its second argument: calling .render() on the returned root
  // is an update before hydration and React drops the whole server-rendered page for it
  _c(_el).render(tree);
}
