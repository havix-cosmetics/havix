import * as u from "react/jsx-runtime";

// Small decorative pieces: the divider rule and the floating motes behind the hero.
export function Rule() {
  return u.jsx("div", {
    className: "hv-rule",
    "data-reveal": !0,
    "aria-hidden": "true",
    children: u.jsx("svg", {
      viewBox: "0 0 1000 2",
      preserveAspectRatio: "none",
      children: u.jsx("path", { d: "M0 1H1000" }),
    }),
  });
}

export function Motes({ count: e }) {
  return u.jsx("div", {
    className: "hv-motes",
    "aria-hidden": "true",
    children: Array.from({ length: e }, (t, n) =>
      u.jsx("i", { className: "hv-mote hv-mote-" + (n + 1) }, n),
    ),
  });
}
