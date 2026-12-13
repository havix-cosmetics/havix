import * as _ from "react";
import { productById } from "../catalog/catalog.js";
import { categoryPath } from "../catalog/slug.js";

// The router. The two addresses a crawler or a shared link has to reach are real paths —
// /p/<id> and /c/<category> — because a hash never leaves the browser. The two screens nobody
// links to (the cart, the checkout) stay on the hash: they carry no content a search engine
// should index, and the order flow is not something to move for cosmetics.
//
// Clicking still moves inside the app: a real path is pushed with history.pushState and the
// page re-renders, so a product opens as fast as it did on the hash. A reload, a share or a
// crawler gets the static page at that path instead.
const landedAt = window.history.length;

export function routeHref(route) {
  switch (route && route.name) {
    case "product":
      return "/p/" + route.id;
    case "category":
      return categoryPath(route.cat);
    case "cart":
      return "#/cart";
    case "checkout":
      return "#/checkout";
    default:
      return "/";
  }
}

// The address bar's path, decoded, without a trailing slash. "/" for anything that is not one
// of the routes below, so an unknown address renders the app's own not-found view.
function currentPath() {
  const raw = (typeof window !== "undefined" && window.location.pathname) || "/";
  let p = raw;
  try {
    p = decodeURIComponent(raw);
  } catch (e) {
    p = raw;
  }
  return p.replace(/\/+$/, "") || "/";
}

export function readRoute() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  if (hash === "cart") return { name: "cart" };
  if (hash === "checkout") return { name: "checkout" };
  const path = currentPath();
  if (path === "/") {
    // the generated /p/<id> page carries its id for the first paint; the path is the real
    // address now, but a page opened from a cache or an old copy still renders its product
    const t = Number(window.__HV_PRODUCT__);
    return t && productById(t) ? { name: "product", id: t } : { name: "home" };
  }
  let m = path.match(/^\/p\/(\d+)(?:\.html)?$/);
  if (m) return { name: "product", id: Number(m[1]) };
  m = path.match(/^\/c\/([^/]+?)(?:\.html)?$/);
  if (m) return { name: "category", cat: m[1] };
  return { name: "missing" };
}

// A link shared while the site was hash-only ("#/p/55") still lands on the product: rewrite the
// address before the first render, so the visitor gets the real page and the real title.
if (typeof window !== "undefined" && window.location && window.location.hash) {
  const legacy = /^#\/p\/(\d+)/.exec(window.location.hash);
  if (legacy) {
    const target = "/p/" + legacy[1];
    if (currentPath() !== target) window.location.replace(target);
  }
}

export function useRouter() {
  const [route, setRoute] = _.useState(readRoute);
  _.useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  _.useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [route]);
  const go = _.useCallback((next) => {
    const href = routeHref(next);
    if (href.charAt(0) === "#") {
      window.location.hash = href;
      return;
    }
    if (href !== window.location.pathname) window.history.pushState({ hv: 1 }, "", href);
    setRoute(readRoute());
  }, []);
  const back = _.useCallback(() => {
    // only step back if this tab really moved inside the site; a product link opened from
    // WhatsApp has nowhere of ours to go back to, so it goes to the catalogue instead
    if (window.history.length > landedAt) window.history.back();
    else go({ name: "home" });
  }, [go]);
  const resync = _.useCallback(() => setRoute(readRoute()), []);
  return { route, go, back, resync };
}
