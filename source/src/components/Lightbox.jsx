import * as _ from "react";
import * as u from "react/jsx-runtime";
import { Vn } from "../lib/format.js";
import { effectivePrice } from "../catalog/price-view.js";
import { productOrderText } from "../lib/order-message.js";
import { shotLoaded } from "../lib/shot-loaded.js";
import { WhatsAppIcon } from "./WhatsAppIcon.jsx";

// The full-size photo viewer: one product picture at a time, arrows, and the order button.
export function Lightbox({ items: e, index: t, anchorTop: n, onClose: r, onMove: l }) {
  const i = e[t],
    s = _.useRef(null),
    o = _.useRef(null),
    [a, c] = _.useState(1),
    [v, h] = _.useState({ x: 0, y: 0 }),
    m = _.useRef({
      pointers: new Map(),
      startX: 0,
      startY: 0,
      startDist: 0,
      startZoom: 1,
      startPan: { x: 0, y: 0 },
      swiped: !1,
      lastTap: 0,
    });
  (_.useEffect(() => {
    (c(1), h({ x: 0, y: 0 }));
  }, [t]),
    _.useEffect(() => {
      var d, f;
      ((d = s.current) == null ||
        d.scrollIntoView({ block: "center", inline: "nearest" }),
        (f = o.current) == null || f.focus({ preventScroll: !0 }));
    }, []),
    _.useEffect(() => {
      const d = { hvLightbox: !0 };
      try {
        history.pushState(d, "");
      } catch {
        return;
      }
      const f = () => r();
      return (
        window.addEventListener("popstate", f),
        () => {
          (window.removeEventListener("popstate", f),
            history.state && history.state.hvLightbox && history.back());
        }
      );
    }, [r]),
    _.useEffect(() => {
      const d = (f) => {
        f.key === "Escape"
          ? (f.preventDefault(), r())
          : (f.key === "ArrowRight" || f.key === "ArrowLeft") &&
            (f.preventDefault(), l(f.key === "ArrowRight" ? t - 1 : t + 1));
      };
      return (
        window.addEventListener("keydown", d),
        () => window.removeEventListener("keydown", d)
      );
    }, [t, r, l]));
  const y = _.useCallback((d, f) => {
      var C;
      const g = (C = s.current) == null ? void 0 : C.getBoundingClientRect();
      if (!g) return d;
      const x = (g.width * (f - 1)) / 2,
        N = (g.height * (f - 1)) / 2;
      return {
        x: Math.max(-x, Math.min(x, d.x)),
        y: Math.max(-N, Math.min(N, d.y)),
      };
    }, []),
    k = (d) => {
      const f = m.current;
      if (
        (f.pointers.set(d.pointerId, { x: d.clientX, y: d.clientY }),
        f.pointers.size === 1)
      )
        ((f.startX = d.clientX),
          (f.startY = d.clientY),
          (f.startPan = v),
          (f.swiped = !1));
      else if (f.pointers.size === 2) {
        const [g, x] = Array.from(f.pointers.values());
        ((f.startDist = Math.hypot(g.x - x.x, g.y - x.y)), (f.startZoom = a));
      }
    },
    S = (d) => {
      const f = m.current;
      if (!f.pointers.has(d.pointerId)) return;
      if (
        (f.pointers.set(d.pointerId, { x: d.clientX, y: d.clientY }),
        f.pointers.size === 2)
      ) {
        const [N, C] = Array.from(f.pointers.values()),
          z = Math.hypot(N.x - C.x, N.y - C.y);
        if (f.startDist > 0) {
          const F = Math.max(1, Math.min(4, (z / f.startDist) * f.startZoom));
          (c(F), h((T) => y(T, F)));
        }
        return;
      }
      const g = d.clientX - f.startX,
        x = d.clientY - f.startY;
      a > 1
        ? h(y({ x: f.startPan.x + g, y: f.startPan.y + x }, a))
        : Math.abs(g) > 12 && Math.abs(g) > Math.abs(x) && (f.swiped = !0);
    },
    O = (d) => {
      const f = m.current,
        g = f.pointers.get(d.pointerId);
      if ((f.pointers.delete(d.pointerId), !g)) return;
      const x = d.clientX - f.startX;
      if (
        (f.pointers.size === 0 &&
          (a > 1
            ? a < 1.15 && (c(1), h({ x: 0, y: 0 }))
            : f.swiped && Math.abs(x) > 48 && l(x > 0 ? t + 1 : t - 1),
          (f.swiped = !1)),
        d.pointerType === "touch" && f.pointers.size === 0)
      ) {
        const N = Date.now();
        N - f.lastTap < 320 && Math.abs(x) < 12
          ? (c((C) => (C > 1 ? 1 : 2.4)), h({ x: 0, y: 0 }), (f.lastTap = 0))
          : (f.lastTap = N);
      }
    },
    p = e.length;
  return u.jsxs("div", {
    className: "hv-lb",
    role: "presentation",
    children: [
      u.jsx("div", {
        className: "hv-lb-backdrop",
        onClick: r,
        "aria-hidden": "true",
      }),
      u.jsxs("div", {
        className: "hv-lb-panel",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "صورة " + i.name,
        ref: s,
        style: { top: n },
        onPointerDown: k,
        onPointerMove: S,
        onPointerUp: O,
        onPointerCancel: O,
        children: [
          u.jsxs("div", {
            className: "hv-lb-bar",
            children: [
              u.jsx("button", {
                type: "button",
                className: "hv-lb-btn",
                onClick: r,
                ref: o,
                "aria-label": "اقفل الصورة",
                children: u.jsx("svg", {
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true",
                  children: u.jsx("path", {
                    d: "M6 6l12 12M18 6L6 18",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round",
                  }),
                }),
              }),
              u.jsxs("span", {
                className: "hv-lb-count",
                "aria-live": "polite",
                dir: "ltr",
                children: [t + 1, " / ", p],
              }),
            ],
          }),
          u.jsxs("div", {
            className: "hv-lb-stage" + (a > 1 ? " hv-lb-zoomed" : ""),
            children: [
              u.jsx("img", {
                src: i.img,
                alt: "عبوة " + i.name + (i.size ? "، " + i.size : ""),
                loading: "lazy",
                onLoad: shotLoaded,
                width: 680,
                height: 900,
                decoding: "async",
                draggable: !1,
                style: {
                  transform:
                    "translate3d(" +
                    v.x +
                    "px," +
                    v.y +
                    "px,0) scale(" +
                    a +
                    ")",
                },
              }),
              u.jsx("button", {
                type: "button",
                className: "hv-lb-nav hv-lb-prev",
                onClick: () => l(t - 1),
                "aria-label": "المنتج السابق",
                children: u.jsx("svg", {
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true",
                  children: u.jsx("path", {
                    d: "M15 5l-7 7 7 7",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                  }),
                }),
              }),
              u.jsx("button", {
                type: "button",
                className: "hv-lb-nav hv-lb-next",
                onClick: () => l(t + 1),
                "aria-label": "المنتج التالي",
                children: u.jsx("svg", {
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true",
                  children: u.jsx("path", {
                    d: "M9 5l7 7-7 7",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                  }),
                }),
              }),
            ],
          }),
          u.jsxs("div", {
            className: "hv-lb-foot",
            children: [
              u.jsxs("div", {
                className: "hv-lb-meta",
                children: [
                  u.jsx("h3", { className: "hv-lb-name", children: i.name }),
                  u.jsxs("p", {
                    className: "hv-lb-sub",
                    children: [
                      i.cat,
                      i.size ? " · " + i.size : "",
                      effectivePrice(i) !== null ? " · " + Vn(effectivePrice(i)) + " ج.م" : "",
                    ],
                  }),
                ],
              }),
              u.jsxs("a", {
                className: "hv-btn hv-btn-solid hv-lb-order",
                href: productOrderText(i),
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
      }),
    ],
  });
}
