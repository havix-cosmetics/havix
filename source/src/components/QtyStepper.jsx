import * as u from "react/jsx-runtime";
import { ce } from "../lib/format.js";

// The quantity stepper. `floor` is the value the minus button stops at: the product page
// stops at 1, a cart line lets it reach 0 so the line can be dropped.
export function QtyStepper({ value, onChange, floor }) {
  return u.jsxs("div", {
    className: "hv-qty",
    role: "group",
    "aria-label": "الكمية",
    children: [
      u.jsx("button", {
        type: "button",
        onClick: () => onChange(value - 1),
        "aria-label": "قلل الكمية",
        disabled: floor === undefined ? undefined : value <= floor,
        children: "−",
      }),
      u.jsx("span", { "aria-live": "polite", children: ce(String(value)) }),
      u.jsx("button", {
        type: "button",
        onClick: () => onChange(value + 1),
        "aria-label": "زود الكمية",
        children: "+",
      }),
    ],
  });
}

// The two uses on the site: the product page stops the stepper at 1, a cart line may reach 0
// so the line can be dropped.
export const ProductQty = (props) => u.jsx(QtyStepper, { ...props, floor: 1 });
export const CartQty = (props) => u.jsx(QtyStepper, props);
