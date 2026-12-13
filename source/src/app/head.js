// The head follows the route: title, description, canonical, the share tags and the
// structured data. The static /p/N.html pages carry their own head; when a visitor moves
// inside the app the hash route changes and none of that used to follow, so every product
// looked like the home page to a tab, a share preview and a crawler.
import { ce, Vn } from "../lib/format.js";
import { getSettings } from "./settings.js";
import { effectivePrice, stockOf } from "../catalog/price-view.js";
import { categoryPath, resolveCategory } from "../catalog/slug.js";
import { categoryDescription, categoryTitle } from "../catalog/category-copy.js";

// ---- head: the title, description and canonical follow the route --------------------
// The static /p/N.html pages carry their own head; when the visitor moves inside the app
// (hash routes) nothing used to change, so every product looked like the home page to a
// browser tab, to a share preview and to a crawler. This keeps them in step.
const HOME_HEAD = {
  title: "HAVIX | بروتينات وأجهزة ومستلزمات الصالونات",
  // the count comes from the catalog, so it cannot go stale when he adds or removes products
  desc: (n) =>
    n > 0
      ? "HAVIX: بروتينات علاجية للشعر، أجهزة، مستلزمات صالونات ومجموعات عناية. " +
        ce(String(n)) +
        " منتج بسعر واضح، وتوصيل لكل محافظات مصر، والطلب على واتساب."
      : "HAVIX: بروتينات علاجية للشعر، أجهزة، مستلزمات صالونات ومجموعات عناية. أسعار واضحة على كل منتج، وتوصيل لكل محافظات مصر، والطلب على واتساب.",
};

function pageOrigin() {
  const link = document.head.querySelector('link[rel="canonical"]');
  try {
    if (link && link.href) return new URL(link.href).origin;
  } catch (e) {}
  return window.location.origin;
}

function putMeta(selector, create, attr, value) {
  let el = document.head.querySelector(selector);
  if (!value) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

function setLd(type, obj) {
  const scripts = [...document.head.querySelectorAll('script[type="application/ld+json"]')];
  let found = null;
  for (const s of scripts) {
    let j = null;
    try {
      j = JSON.parse(s.textContent);
    } catch (e) {
      continue;
    }
    if (j && j["@type"] === type) {
      found = s;
      break;
    }
  }
  if (!obj) {
    if (found) found.remove();
    return;
  }
  if (!found) {
    found = document.createElement("script");
    found.type = "application/ld+json";
    document.head.appendChild(found);
  }
  found.textContent = JSON.stringify(obj);
}

export function applyHead(route, product) {
  const origin = pageOrigin();
  const meta = () =>
    document.createElement("meta");
  const isProduct = route.name === "product" && product;
  let title = HOME_HEAD.title,
    desc = HOME_HEAD.desc((getSettings().products || []).length),
    url = origin + "/",
    img = origin + "/og/havix-2026.jpg",
    robots = "index,follow";
  if (isProduct) {
    const size = product.size ? " " + product.size : "";
    const price = effectivePrice(product);
    title = product.name + size + " | HAVIX";
    desc =
      "HAVIX — " +
      product.name +
      (product.size ? "، " + product.size : "") +
      ". " +
      product.cat +
      "." +
      (price != null ? " السعر " + Vn(price) + " جنيه." : "") +
      " توصيل لكل محافظات مصر والطلب على واتساب.";
    url = origin + "/p/" + product.id;
    img =
      origin +
      "/" +
      String(product.img || "").replace(/^https?:\/\/[^/]+/, "").replace(/^\/+/, "");
  } else if (route.name === "category") {
    // the same title and description the generated page carries, so a click and a reload agree
    const cat = resolveCategory(route.cat, getSettings().categories);
    const count = (getSettings().products || []).filter((x) => x.cat === cat).length;
    title = categoryTitle(cat);
    desc = categoryDescription(cat, count);
    url = origin + categoryPath(cat);
  } else if (route.name === "missing" || route.name === "product") {
    // a product address with no product behind it: deleted, or never existed. Same answer as a
    // path that is not a route at all — and noindex, so it never enters a search result.
    title = "الصفحة مش موجودة | HAVIX";
    desc = "الصفحة اللي بتدور عليها مش موجودة في HAVIX. كل المنتجات على الصفحة الرئيسية.";
    robots = "noindex,follow";
  } else if (route.name === "cart") {
    title = "السلة | HAVIX";
    desc = "سلة الطلب في HAVIX: راجع القطع، وكمّل الطلب على واتساب.";
    robots = "noindex,follow";
  } else if (route.name === "checkout") {
    title = "إتمام الطلب | HAVIX";
    desc = "إتمام الطلب في HAVIX على واتساب: اكتب اسمك ورقم موبايلك وعنوانك، ونتأكد معاك من الطلب والتوصيل.";
    robots = "noindex,follow";
  }
  document.title = title;
  putMeta('meta[name="description"]', meta, "content", desc);
  putMeta('meta[name="robots"]', meta, "content", robots);
  putMeta('link[rel="canonical"]', () => document.createElement("link"), "href", url);
  putMeta('meta[property="og:title"]', meta, "content", title);
  putMeta('meta[property="og:description"]', meta, "content", desc);
  putMeta('meta[property="og:url"]', meta, "content", url);
  putMeta('meta[property="og:image"]', meta, "content", img);
  // the size and the description of the picture itself; a product page swaps in its own photo
  putMeta('meta[property="og:image:width"]', meta, "content", isProduct ? "" : "1200");
  putMeta('meta[property="og:image:height"]', meta, "content", isProduct ? "" : "630");
  putMeta(
    'meta[property="og:image:alt"]',
    meta,
    "content",
    isProduct ? product.name + " | HAVIX" : "HAVIX — كتالوج بروتينات وأجهزة ومستلزمات صالونات",
  );
  putMeta('meta[name="twitter:image"]', meta, "content", img);
  putMeta(
    'meta[name="twitter:image:alt"]',
    meta,
    "content",
    isProduct ? product.name + " | HAVIX" : "HAVIX — كتالوج بروتينات وأجهزة ومستلزمات صالونات",
  );
  setLd("WebSite", {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "HAVIX",
    url: origin + "/",
    inLanguage: "ar",
    publisher: { "@type": "Organization", name: "HAVIX", url: origin + "/" },
  });
  // the trail a search result shows instead of a bare URL: shop > category > product
  setLd(
    "BreadcrumbList",
    isProduct
      ? {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "HAVIX", item: origin + "/" },
            {
              "@type": "ListItem",
              position: 2,
              name: product.cat,
              item: origin + categoryPath(product.cat),
            },
            { "@type": "ListItem", position: 3, name: product.name, item: url },
          ],
        }
      : route.name === "category"
        ? {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "HAVIX", item: origin + "/" },
              { "@type": "ListItem", position: 2, name: resolveCategory(route.cat, getSettings().categories), item: url },
            ],
          }
        : null,
  );
  setLd("Organization", {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "HAVIX",
    url: origin + "/",
    logo: origin + "/og/havix-2026.jpg",
    areaServed: "EG",
  });
  setLd(
    "Product",
    isProduct
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name + (product.size ? " " + product.size : ""),
          image: [img],
          description: desc,
          category: product.cat,
          sku: String(product.id),
          brand: { "@type": "Brand", name: "HAVIX" },
          ...(effectivePrice(product) != null
            ? {
                offers: {
                  "@type": "Offer",
                  price: effectivePrice(product),
                  priceCurrency: "EGP",
                  availability:
                    stockOf(product) === "out"
                      ? "https://schema.org/OutOfStock"
                      : stockOf(product) === "last"
                        ? "https://schema.org/LimitedAvailability"
                        : "https://schema.org/InStock",
                  itemCondition: "https://schema.org/NewCondition",
                  url: url,
                },
              }
            : {}),
        }
      : null,
  );
}
