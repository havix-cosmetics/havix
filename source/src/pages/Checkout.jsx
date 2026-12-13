import * as _ from "react";
import * as u from "react/jsx-runtime";
import { ce, Te } from "../lib/format.js";
import { effectivePrice } from "../catalog/price-view.js";
import { shotLoaded } from "../lib/shot-loaded.js";
import { waText } from "../lib/order-message.js";
import { WhatsAppIcon } from "../components/WhatsAppIcon.jsx";
import { checkoutMessage, summaryMessage, isBigCart, withCode } from "../lib/order-message.js";
import { GOVERNORATES, EMPTY_FORM, validateCheckout } from "../lib/checkout-form.js";
import {
  postOrder,
  orderPayload,
  newOrderRef,
  orderCode,
  queueOrder,
  shouldQueue,
  warmOrderEndpoint,
} from "../lib/order-client.js";
import { sanitizeTypedPhone } from "../lib/phone.js";

// The checkout: the customer's own details, the review of the lines, and the one place a
// WhatsApp message carries a name, a phone and an address, because he typed them here.

export function CheckoutPage({ cart: e, go: t, back: n }) {
  const [r, l] = _.useState(EMPTY_FORM),
    [i, s] = _.useState(!1),
    [sentOrder, setSentOrder] = _.useState(null),
    [sending, setSending] = _.useState(!1),
    [sendFailed, setSendFailed] = _.useState(!1),
    // the reference of the order being sent, kept so a second tap on the same order cannot
    // become a second row in the sheet
    lastAttempt = _.useRef(null),
    c = _.useMemo(() => validateCheckout(r), [r]),
    v = Object.keys(c).length === 0,
    h = _.useMemo(
      () => (isBigCart(e.lines) ? summaryMessage(e.lines, r, e.subtotal) : checkoutMessage(e.lines, r, e.subtotal)),
      [e.lines, e.subtotal, r],
    );
  // the cold start and the Apps Script connection are paid for while the customer is still
  // typing, so the tap itself does not pay for them
  _.useEffect(() => {
    warmOrderEndpoint();
  }, []);
  function m(y) {
    return {
      value: r[y],
      onChange: (k) => l((S) => ({ ...S, [y]: k.target.value })),
    };
  }
  if (sentOrder)
    return u.jsxs("div", {
      className: "hv-cart hv-checkout hv-confirm",
      children: [
        u.jsx("h1", { className: "hv-cart-title", children: "طلبك اتسجل" }),
        u.jsxs("div", {
          className: "hv-cart-empty",
          children: [
            u.jsx("p", {
              children:
                "اتسجل عندنا برقم " + sentOrder.orderNo + ". فتحنا واتساب برسالة الطلب، ولو مفتحش لوحده اضغط الزرار ده:",
            }),
            u.jsxs("div", {
              className: "hv-confirm-actions",
              children: [
                u.jsx("a", {
                  className: "hv-btn hv-btn-solid hv-confirm-primary",
                  href: sentOrder.href,
                  target: "_blank",
                  rel: "noreferrer",
                  children: "افتح واتساب تاني",
                }),
                u.jsx("button", {
                  type: "button",
                  className: "hv-btn hv-btn-ghost hv-confirm-secondary",
                  onClick: () => t({ name: "home" }),
                  children: "شوف منتجات تانية",
                }),
                u.jsx("button", {
                  type: "button",
                  className: "hv-confirm-quiet",
                  onClick: () => {
                    (e.restore(sentOrder.lines), setSentOrder(null));
                  },
                  children: "رجّع السلة",
                }),
              ],
            }),
            u.jsx("p", {
              className: "hv-cart-sum-note hv-confirm-note",
              children: "السلة اتفضت. لو الطلب مابعتهوش، رجّعه من هنا.",
            }),
          ],
        }),
      ],
    });
  return e.lines.length === 0
    ? u.jsxs("div", {
        className: "hv-cart",
        children: [
          u.jsx("button", {
            type: "button",
            className: "hv-back",
            onClick: n,
            children: u.jsx("span", { children: "رجوع" }),
          }),
          u.jsx("h1", { className: "hv-cart-title", children: "السلة فاضية" }),
          u.jsxs("div", {
            className: "hv-cart-empty",
            children: [
              u.jsx("p", { children: "ضيف منتجات الأول وبعدين كمّل الطلب." }),
              u.jsx("button", {
                type: "button",
                className: "hv-btn hv-btn-solid",
                onClick: () => t({ name: "home" }),
                children: "شوف المنتجات",
              }),
            ],
          }),
        ],
      })
    : u.jsxs("div", {
        className: "hv-cart hv-checkout",
        children: [
          u.jsxs("button", {
            type: "button",
            className: "hv-back",
            onClick: n,
            children: [
              u.jsx("svg", {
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
              u.jsx("span", { children: "رجوع للسلة" }),
            ],
          }),
          u.jsxs("header", {
            className: "hv-checkout-head",
            children: [
              u.jsx("h1", {
                className: "hv-cart-title",
                children: "بيانات التوصيل",
              }),
              u.jsx("p", {
                className: "hv-checkout-lede",
                children:
                  "اكتب بياناتك، ونبعت الطلب على واتساب برسالة فيها المنتجات والكميات والإجمالي. مفيش دفع أونلاين.",
              }),
            ],
          }),
          u.jsxs("div", {
            className: "hv-checkout-grid",
            children: [
              u.jsxs("div", {
                className: "hv-checkout-form",
                children: [
                  u.jsx("h2", {
                    className: "hv-checkout-card-title",
                    children: "بياناتك",
                  }),
                  u.jsxs("form", {
                    className: "hv-form",
                    onSubmit: (y) => y.preventDefault(),
                    noValidate: !0,
                    children: [
                      u.jsxs("label", {
                        className: "hv-field",
                        children: [
                          u.jsx("span", { children: "الاسم" }),
                          u.jsx("input", {
                            type: "text",
                            name: "name",
                            autoComplete: "name",
                            ...m("name"),
                            "aria-invalid": i && !!c.name,
                          }),
                          i && c.name ? u.jsx("i", { children: c.name }) : null,
                        ],
                      }),
                      u.jsxs("label", {
                        className: "hv-field",
                        children: [
                          u.jsx("span", { children: "الموبايل" }),
                          u.jsx("input", {
                            type: "tel",
                            name: "phone",
                            inputMode: "numeric",
                            autoComplete: "tel",
                            dir: "ltr",
                            placeholder: "01xxxxxxxxx",
                            // the symbols leave as they are typed; the digits and a leading + stay
                            value: r.phone,
                            onChange: (k) => l((S) => ({ ...S, phone: sanitizeTypedPhone(k.target.value) })),
                            "aria-invalid": i && !!c.phone,
                          }),
                          i && c.phone ? u.jsx("i", { children: c.phone }) : null,
                        ],
                      }),
                      u.jsxs("label", {
                        className: "hv-field",
                        children: [
                          u.jsx("span", { children: "المحافظة" }),
                          u.jsxs("select", {
                            name: "governorate",
                            ...m("governorate"),
                            "aria-invalid": i && !!c.governorate,
                            children: [
                              u.jsx("option", {
                                value: "",
                                children: "اختار المحافظة",
                              }),
                              GOVERNORATES.map((y) =>
                                u.jsx("option", { value: y, children: y }, y),
                              ),
                            ],
                          }),
                          i && c.governorate
                            ? u.jsx("i", { children: c.governorate })
                            : null,
                        ],
                      }),
                      u.jsxs("label", {
                        className: "hv-field hv-field-wide",
                        children: [
                          u.jsx("span", { children: "العنوان" }),
                          u.jsx("textarea", {
                            name: "address",
                            rows: 3,
                            autoComplete: "street-address",
                            placeholder: "الشارع، رقم العمارة، الدور، علامة مميزة",
                            ...m("address"),
                            "aria-invalid": i && !!c.address,
                          }),
                          i && c.address ? u.jsx("i", { children: c.address }) : null,
                        ],
                      }),
                      u.jsxs("label", {
                        className: "hv-field hv-field-wide",
                        children: [
                          u.jsx("span", { children: "ملاحظات (اختياري)" }),
                          u.jsx("textarea", {
                            name: "notes",
                            rows: 2,
                            placeholder: "أي حاجة تحب تقولها عن الطلب",
                            ...m("notes"),
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              u.jsxs("aside", {
                className: "hv-checkout-sum",
                children: [
                  u.jsx("h2", {
                    className: "hv-checkout-card-title",
                    children: "طلبك",
                  }),
                  u.jsx("ul", {
                    className: "hv-checkout-lines",
                    children: e.lines.map((y) =>
                      u.jsxs(
                        "li",
                        {
                          className: "hv-checkout-line",
                          children: [
                            u.jsx("span", {
                              className: "hv-thumb hv-thumb-sm",
                              style: { "--shot": `url("${y.product.thumb}")` },
                              children: u.jsx("img", {
                                src: y.product.thumb,
                                alt: "عبوة " + y.product.name,
                                width: 46,
                                height: 46,
                                loading: "lazy",
                                decoding: "async",
                                onLoad: shotLoaded,
                              }),
                            }),
                            u.jsxs("div", {
                              className: "hv-checkout-line-main",
                              children: [
                                u.jsx("b", { children: y.product.name }),
                                u.jsxs("span", {
                                  children: [
                                    y.product.size ? y.product.size + " · " : "",
                                    ce(String(y.qty)) + " × ",
                                    effectivePrice(y.product) != null
                                      ? Te(effectivePrice(y.product))
                                      : "السعر على واتساب",
                                  ],
                                }),
                              ],
                            }),
                            u.jsx("em", {
                              children:
                                effectivePrice(y.product) === null
                                  ? "—"
                                  : Te(y.total),
                            }),
                          ],
                        },
                        y.id,
                      ),
                    ),
                  }),
                  u.jsxs("div", {
                    className: "hv-checkout-totals",
                    children: [
                      e.saved > 0
                        ? u.jsxs("p", {
                            children: [
                              u.jsx("span", { children: "الإجمالي قبل الخصم" }),
                              u.jsx("b", { children: Te(e.before) }),
                            ],
                          })
                        : null,
                      e.saved > 0
                        ? u.jsxs("p", {
                            children: [
                              u.jsx("span", { children: "خصم العروض" }),
                              u.jsx("b", { children: "− " + Te(e.saved) }),
                            ],
                          })
                        : null,
                      u.jsxs("p", {
                        className: "hv-checkout-total",
                        children: [
                          u.jsx("span", { children: "إجمالي المنتجات" }),
                          u.jsx("b", {
                            children: e.unknownPrice
                              ? "السعر على واتساب"
                              : Te(e.subtotal),
                          }),
                        ],
                      }),
                    ],
                  }),
                  u.jsxs("button", {
                    type: "button",
                    className: "hv-btn hv-btn-solid hv-checkout-send",
                    disabled: sending,
                    onClick: async (y) => {
                      if ((s(!0), !v)) {
                        // take the customer to the first thing that is wrong instead of leaving
                        // focus where it was: the order they read the fields is the order we check
                        const order = ["name", "phone", "governorate", "address"];
                        const first = order.find((k) => c[k]);
                        if (first) {
                          const el = document.querySelector('[name="' + first + '"]');
                          if (el) {
                            el.focus({ preventScroll: !0 });
                            el.scrollIntoView({ block: "center", behavior: "smooth" });
                          }
                        }
                        return;
                      }
                      setSendFailed(!1);
                      setSending(!0);
                      // WhatsApp opens on the click itself with the whole order in the message, so
                      // the customer waits for nothing; the sheet is written beside it. The
                      // reference below is what keeps a retry, a double tap or a second visit from
                      // writing the same order twice.
                      const base = orderPayload(e.lines, r, e.subtotal, h);
                      const key = JSON.stringify(base);
                      const ref =
                        lastAttempt.current && lastAttempt.current.key === key
                          ? lastAttempt.current.ref
                          : newOrderRef();
                      lastAttempt.current = { key, ref };
                      const payload = { ...base, ref };
                      // the code is in the message the customer sends and on the row the owner
                      // reads; both are computed from the same reference
                      const href = waText(withCode(h, orderCode(ref)));
                      window.open(href, "_blank");
                      const res = await postOrder(payload);
                      setSending(!1);
                      if (!res.ok) {
                        // the message in WhatsApp is a whole order on its own; what failed is our
                        // copy of it, so it is kept and sent again rather than dropped
                        if (shouldQueue(res)) queueOrder(payload);
                        setSendFailed(!0);
                        return;
                      }
                      lastAttempt.current = null;
                      setSentOrder({
                        href,
                        orderNo: res.orderNo,
                        lines: e.lines.map((line) => ({ id: line.id, qty: line.qty })),
                      });
                      e.clear();
                      setTimeout(() => {
                        const head = document.querySelector(".hv-checkout h1");
                        if (head) {
                          head.setAttribute("tabindex", "-1");
                          head.focus({ preventScroll: !0 });
                        }
                      }, 0);
                    },
                    children: [
                      u.jsx(WhatsAppIcon, {}),
                      u.jsx("span", { children: sending ? "بنسجل الطلب..." : "أرسل الطلب على واتساب" }),
                    ],
                  }),
                  i && !v
                    ? u.jsx("p", {
                        className: "hv-checkout-hint",
                        children: "لسه فيه بيانات ناقصة فوق.",
                      })
                    : null,
                  sendFailed
                    ? u.jsx("p", {
                        className: "hv-checkout-hint",
                        children:
                          "حصلت مشكلة في تسجيل الطلب عندنا، وبنحاول تاني لوحدنا. رسالة الواتساب اللي فتحناها فيها الطلب كله، ابعتّها وخلاص، ولو واتساب مفتحش اضغط الزرار ده.",
                      })
                    : null,
                  sendFailed
                    ? u.jsx("a", {
                        className: "hv-btn hv-btn-ghost",
                        href: waText(h),
                        target: "_blank",
                        rel: "noreferrer",
                        children: "ابعت على واتساب",
                      })
                    : null,
                  u.jsx("p", {
                    className: "hv-checkout-note",
                    children:
                      "التوصيل بيتحدد حسب المحافظة، ونأكده معاكم على واتساب.",
                  }),
                ],
              }),
            ],
          }),
          i && !v
            ? u.jsx("p", {
                className: "hv-checkout-hint",
                children: "لسه فيه بيانات ناقصة فوق.",
              })
            : null,
        ],
      });
}
