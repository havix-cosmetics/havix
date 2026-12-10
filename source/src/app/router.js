import * as _ from "react";
import { productById } from "../catalog/catalog.js";

// The router: one hash, three routes, and the two things every link needs — the href for a
// route and the route the address bar is on. A shared /p/N.html link opens on its product
// until the visitor navigates, even to "#/".
const landedAt = window.history.length;

export function routeHref(route) {
  return route.name === "product"
    ? "#/p/" + route.id
    : route.name === "cart"
      ? "#/cart"
      : route.name === "checkout"
        ? "#/checkout"
        : "#/";
}

export function readRoute() {
  const e = window.location.hash.replace(/^#\/?/, ""),
    t = Number(window.__HV_PRODUCT__);
  // /p/N.html opens straight on its product, but only until the visitor navigates (any hash, even "#/")
  if (window.location.hash === "" && t && productById(t)) return { name: "product", id: t };
  if (e.startsWith("p/")) {
    const n = Number(e.slice(2));
    return productById(n) ? { name: "product", id: n } : { name: "home" };
  }
  return e === "cart"
    ? { name: "cart" }
    : e === "checkout"
      ? { name: "checkout" }
      : { name: "home" };
}

export function useRouter() {
  const [e, t] = _.useState(readRoute);
  (_.useEffect(() => {
    const i = () => t(readRoute());
    return (
      window.addEventListener("hashchange", i),
      () => window.removeEventListener("hashchange", i)
    );
  }, []),
    _.useEffect(() => {
      window.scrollTo({ top: 0, behavior: "auto" });
    }, [e]));
  const n = _.useCallback((i) => {
      window.location.hash = routeHref(i);
    }, []),
    r = _.useCallback(() => {
      // only step back if this tab really moved inside the site; a shared product link opened
      // from WhatsApp has nowhere of ours to go back to, so it goes to the catalog instead
      window.history.length > landedAt
        ? window.history.back()
        : (window.location.hash = "#/");
    }, []),
    l = _.useCallback(() => t(readRoute()), []);
  return { route: e, go: n, back: r, resync: l };
}
