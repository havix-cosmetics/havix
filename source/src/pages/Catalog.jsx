import * as _ from "react";
import * as u from "react/jsx-runtime";
import { getSettings } from "../app/settings.js";
import { categoryCounts } from "../catalog/catalog.js";
import { matchesQuery, haystackOf } from "../catalog/search.js";
import { PRICE_BUCKETS, PAGE_SIZE } from "../catalog/filters.js";

// first batch per surface: 24 on a phone, 40 once there is room for a wide grid
const pageSize = () => (typeof window !== "undefined" && window.innerWidth >= 720 ? 40 : 24);
import { useStageReveal } from "../app/useReveal.js";
import { ce } from "../lib/format.js";
import { effectivePrice } from "../catalog/price-view.js";
import { ProductCard } from "../components/ProductCard.jsx";
import { Lightbox } from "../components/Lightbox.jsx";
import Rail from "../Rail.jsx";

// The catalogue: search, category chips, price buckets, the grid, and the photo viewer.

export function CatalogPage({ cart: e, go: t }) {
  const { products: n, categories: r } = getSettings(),
    l = _.useMemo(() => categoryCounts(n), [n]),
    [i, s] = _.useState("all"),
    [o, a] = _.useState(""),
    [c, v] = _.useState("all"),
    [h, m] = _.useState("default"),
    // the generated page carries a short first batch; the first client render has to match it
    // exactly, so the list grows to the real batch size right after hydration
    [y, k] = _.useState(pageSize),
    [S, O] = _.useState(null),
    [p, d] = _.useState(null),
    f = _.useMemo(() => {
      const P = o.trim(),
        ze = PRICE_BUCKETS.find((Q) => Q.key === c) ?? PRICE_BUCKETS[0],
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
    k(pageSize());
  }, [n, i, o, c, h]);
  // The button stays for keyboard and no-JS paths; the sentinel only saves the tap. It is
  // driven off the same slice, so it can never append a card twice, and it waits for the
  // frame after a batch so it cannot fire while one is landing.
  const moreRef = _.useRef(null),
    armed = _.useRef(!0);
  _.useEffect(() => {
    const el = moreRef.current;
    if (!el || typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((en) => en.isIntersecting) || !armed.current) return;
        armed.current = !1;
        k((P) => P + pageSize());
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            armed.current = !0;
          });
        });
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [y, f.length]);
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
                // a search box is not a saved address or a card: the browser must not offer to fill it
                autoComplete: "off",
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
                children: PRICE_BUCKETS.map((P) =>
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
                        eager: ze < 2,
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
            children: z.map((P, zi) =>
              // the first screenful is what the customer sees immediately: it loads with the page
              u.jsx(ProductCard, { product: P, onOpen: T, onAdd: g, go: t, eager: zi < 8 }, P.id),
            ),
          }),
      F > 0
        ? u.jsx("div", {
            className: "hv-more",
            ref: moreRef,
            children: u.jsxs("button", {
              type: "button",
              className: "hv-more-btn",
              onClick: () => k((P) => P + pageSize()),
              children: [
                "شوف باقي المنتجات",
                u.jsx("span", { children: ce(String(F)) }),
              ],
            }),
          })
        : null,
      f.length > 0 && F === 0
        ? u.jsx("p", { className: "hv-more-end", children: "دي كل المنتجات في القسم ده." })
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
