import * as u from "react/jsx-runtime";
import { ce } from "../lib/format.js";
import { cartWaHref } from "../lib/order-message.js";
import { useHideOnScrollDown } from "../app/useHideOnScrollDown.js";
import { WhatsAppIcon } from "./WhatsAppIcon.jsx";

// The bar at the top: the emblem, the cart with its count, and the order button. It tucks
// away while the visitor scrolls down and comes back on the way up.
export function SiteHeader({ cart: e }) {
  const hidden = useHideOnScrollDown();

  return u.jsxs("a", {
    className: "hv-sticky-wa" + (hidden ? " hv-sticky-hidden" : ""),
    tabIndex: hidden ? -1 : void 0,
    href: cartWaHref(e),
    target: "_blank",
    rel: "noreferrer",
    "aria-label": e.count > 0 ? "اطلب السلة على واتساب" : "اطلب على واتساب",
    children: [
      u.jsx(WhatsAppIcon, {}),
      u.jsx("span", { children: "اطلب" }),
      e.count > 0
        ? u.jsx("i", {
            className: "hv-sticky-count",
            children: ce(String(e.count)),
          })
        : null,
    ],
  });
}
