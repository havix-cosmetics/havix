import * as _ from "react";
import * as u from "react/jsx-runtime";
import { ce } from "../lib/format.js";
import { productById } from "../catalog/catalog.js";

// The bar that confirms what was just added to the cart, with a way straight to it.
// Shown after every add-to-cart: what was added, how many pieces are in the cart now,
// and a direct button to the cart (the header pill was the only way in).
export function AddedBar({ cart: e, route: n, go: t }) {
  const a = e.added,
    dismiss = e.dismissAdded;
  _.useEffect(() => {
    if (!a) return;
    const id = window.setTimeout(dismiss, 8000);
    return () => window.clearTimeout(id);
  }, [a && a.nonce]);
  const hidden = !a || n.name === "cart" || n.name === "checkout";
  _.useEffect(() => {
    document.documentElement.classList.toggle("hv-added-open", !hidden);
    return () => document.documentElement.classList.remove("hv-added-open");
  }, [hidden]);
  if (hidden) return null;
  const p = productById(a.id);
  return u.jsxs("div", {
    className: "hv-added",
    role: "status",
    "aria-live": "polite",
    children: [
      u.jsxs("div", {
        className: "hv-added-text",
        children: [
          u.jsx("strong", { children: "اتضاف للسلة ✓" }),
          u.jsx("span", {
            children: (p ? p.name + " · " : "") + "في السلة " + ce(String(e.count)) + " قطعة",
          }),
        ],
      }),
      u.jsx("button", {
        type: "button",
        className: "hv-added-go",
        onClick: () => {
          dismiss();
          t({ name: "cart" });
        },
        children: "روح للسلة",
      }),
      u.jsx("button", {
        type: "button",
        className: "hv-added-x",
        "aria-label": "إغلاق",
        onClick: dismiss,
        children: "×",
      }),
    ],
  });
}
