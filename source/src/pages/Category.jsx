import * as _ from "react";
import * as u from "react/jsx-runtime";
import { getSettings } from "../app/settings.js";
import { categoryCopy, productCountLabel } from "../catalog/category-copy.js";
import { resolveCategory } from "../catalog/slug.js";
import { ProductCard } from "../components/ProductCard.jsx";
import { Lightbox } from "../components/Lightbox.jsx";
import { ce } from "../lib/format.js";

// One category on its own address (/c/<slug>): the same grid as the catalogue, limited to that
// category, with the breadcrumb back to the shop. The page is generated from products.json at
// build time, so a category added in admin gets this page and its sitemap entry with no code.
export function CategoryPage({ cat: address, cart, go }) {
  // the address is the slug; the catalogue holds the name. A name with a space in it never
  // equals its own slug, so it is resolved against the catalogue before anything is filtered.
  const cat = resolveCategory(address, getSettings().categories);
  const products = getSettings().products.filter((p) => p.cat === cat);
  const [shot, setShot] = _.useState(null);
  const add = _.useCallback((p) => cart.add(p.id, 1), [cart]);
  const open = _.useCallback(
    (p, el) => {
      const index = products.findIndex((x) => x.id === p.id);
      if (index < 0) return;
      const box = el.getBoundingClientRect();
      setShot({ index, anchorTop: box.top + window.scrollY + box.height / 2 });
    },
    [products],
  );
  const move = _.useCallback(
    (i) => {
      if (products.length === 0) return;
      setShot((s) => s && { ...s, index: (i + products.length) % products.length });
    },
    [products.length],
  );
  return u.jsxs(u.Fragment, {
    children: [
      u.jsxs("nav", {
        className: "hv-eyebrow hv-crumbs",
        "aria-label": "مسار التنقل",
        children: [
          u.jsx("a", {
            href: "/",
            onClick: (e) => {
              (e.preventDefault(), go({ name: "home" }));
            },
            children: "HAVIX",
          }),
          u.jsx("span", { "aria-hidden": "true", children: " / " }),
          u.jsx("span", { "aria-current": "page", children: cat }),
        ],
      }),
      u.jsxs("div", {
        className: "hv-section-head hv-cat-head",
        children: [
          u.jsx("h1", { className: "hv-section-title", children: cat }),
          u.jsx("p", { className: "hv-section-lede", children: categoryCopy(cat) }),
          u.jsx("p", {
            className: "hv-cat-count",
            children: [productCountLabel(products.length), " في القسم"],
          }),
        ],
      }),
      products.length === 0
        ? u.jsx("p", {
            className: "hv-empty",
            children: "مفيش منتجات في القسم دا دلوقتي.",
          })
        : u.jsx("div", {
            className: "hv-grid",
            children: products.map((p, i) =>
              u.jsx(
                ProductCard,
                { product: p, onOpen: open, onAdd: add, go, eager: i < 8 },
                p.id,
              ),
            ),
          }),
      u.jsx("p", {
        className: "hv-cat-more",
        children: u.jsx("a", {
          href: "/",
          onClick: (e) => {
            (e.preventDefault(), go({ name: "home" }));
          },
          children: "شوف كل منتجات HAVIX",
        }),
      }),
      shot
        ? u.jsx(Lightbox, {
            items: products,
            index: shot.index,
            anchorTop: shot.anchorTop,
            onClose: () => setShot(null),
            onMove: move,
          })
        : null,
    ],
  });
}

// What an address that is not a product, a category or the shop shows. The host answers a path
// with no file with the real 404 page; this is the same message when the app is the one that
// decides, so a deleted product never falls through to another screen.
export function NotFoundPage({ go }) {
  return u.jsxs("div", {
    className: "hv-notfound",
    children: [
      u.jsx("p", { className: "hv-eyebrow", children: "404" }),
      u.jsx("h1", { className: "hv-section-title", children: "الصفحة مش موجودة" }),
      u.jsx("p", {
        className: "hv-section-lede",
        children: "يمكن اللينك قديم، أو المنتج اتشال من الكتالوج.",
      }),
      u.jsx("p", {
        className: "hv-cat-more",
        children: u.jsx("a", {
          href: "/",
          onClick: (e) => {
            (e.preventDefault(), go({ name: "home" }));
          },
          children: "كل منتجات HAVIX",
        }),
      }),
    ],
  });
}
