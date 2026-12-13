import { productPrices, lineTotal } from "../../public/pricing.js";
import { getSettings } from "../app/settings.js";
import { ce, Te } from "./format.js";
import { normalizePhone } from "./phone.js";

const priceOf = (p) => productPrices(p, getSettings().campaigns);
const effectivePrice = (p) => priceOf(p).final;
const hasOffer = (p) => priceOf(p).hasOffer;

export function waNumber() {
  return getSettings().whatsapp;
}
// ---- WhatsApp order messages -------------------------------------------------
// Every WhatsApp link on the site is built here. None of them ever carry a name, phone or
// address: those travel only from the checkout send, where the customer typed them.
// One line: name (size) — qty × price (بدل old) = total
export function orderRow(p, qty) {
  const size = p.size ? " (" + p.size + ")" : "",
    price = effectivePrice(p);
  if (typeof price !== "number")
    return "• " + p.name + size + " — السعر بالاستفسار";
  const note = hasOffer(p) ? " (بدل " + Te(p.price) + ")" : "";
  return (
    "• " +
    p.name +
    size +
    " — " +
    ce(String(qty)) +
    " × " +
    Te(price) +
    note +
    " = " +
    Te(lineTotal(p, qty, getSettings().campaigns))
  );
}
// A line with no price cannot be summed. Saying "0 ج.م" there would be a wrong number in a
// real order, so the total says the price is on WhatsApp instead.
export const GREETING_TEXT = "أهلاً HAVIX، عايز أعرف تفاصيل المنتجات والتوصيل";
// A line with no price cannot be summed. Saying "0 ج.م" there would be a wrong number in a
// real order, so the total says the price is on WhatsApp instead.
export function priceUnknown(lines) {
  return (lines || []).some((l) => l && l.product && effectivePrice(l.product) === null);
}
export function orderText(rows, subtotal, unknown) {
  if (!rows || rows.length === 0) return GREETING_TEXT;
  return (
    "أهلاً HAVIX، عايز أطلب:\n" +
    rows.join("\n") +
    "\n\nإجمالي المنتجات: " +
    (unknown ? "السعر على واتساب" : Te(subtotal))
  );
}
// The order number is only known once the sheet has taken the order, and the message leaves before
// that. The short code is known before the message is built, so it is in the text the customer
// sends and in the row the owner reads: the same four characters on both sides.
export function withCode(text, code) {
  if (!code) return text;
  const lines = String(text).split("\n");
  const at = lines[0] && /طلب جديد/.test(lines[0]) ? 1 : 0;
  lines.splice(at, 0, "كود الطلب: " + code);
  return lines.join("\n");
}

export function waText(text) {
  return "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(text);
}
// A product button orders that one product, in the same shape.
export function productOrderText(p) {
  const price = effectivePrice(p),
    size = p.size ? " (" + p.size + ")" : "";
  return waText(
    typeof price === "number"
      ? orderText([orderRow(p, 1)], price)
      : "أهلاً HAVIX، عايز أستفسر عن سعر " + p.name + size
  );
}
export function checkoutMessage(e, t, n) {
  const r = ["طلب جديد من HAVIX", ""];
  return (
    e.forEach((l, i) => {
      const s = l.product.size ? " (" + l.product.size + ")" : "",
        price = effectivePrice(l.product);
      // same order as orderRow: a line with no price never prints a total, because that total
      // would be a made-up zero in a message he reads as the order
      r.push(
        ce(String(i + 1)) +
          ". " +
          l.product.name +
          s +
          " — " +
          ce(String(l.qty)) +
          " × " +
          (typeof price === "number"
            ? Te(price) +
              (hasOffer(l.product) ? " (بدل " + Te(l.product.price) + ")" : "") +
              " = " +
              Te(l.total)
            : "السعر على واتساب"),
      );
    }),
    r.push("", "إجمالي المنتجات: " + (e.some((l) => effectivePrice(l.product) === null) ? "السعر على واتساب" : Te(n))),
    r.push("التوصيل: يتأكد معاكم حسب المحافظة"),
    r.push("", "الاسم: " + t.name.trim()),
    r.push("الموبايل: " + normalizePhone(t.phone)),
    r.push("المحافظة: " + t.governorate),
    r.push("العنوان: " + t.address.trim()),
    t.notes.trim() && r.push("ملاحظات: " + t.notes.trim()),
    r.join(`
`)
  );
}
// Every WhatsApp button outside the checkout sends the cart and nothing else: no name, no
// phone, no address, nothing typed in the checkout form. The checkout send is the one place
// the customer's own details travel, because there they typed them on purpose.
export function cartOrderText(lines, subtotal) {
  return orderText(
    (lines || []).map((line) => orderRow(line.product, line.qty)),
    subtotal,
    priceUnknown(lines)
  );
}
export function cartWaHref(cart) {
  return waText(cartOrderText(cart.lines, cart.subtotal));
}

// A cart too big for a link: WhatsApp carries the count and the total, the sheet carries every
// line. A 20,000-character wa.me URL gets truncated by in-app browsers and arrives empty.
export const SUMMARY_LINE_LIMIT = 15;
export function isBigCart(lines) {
  return Array.isArray(lines) && lines.length > SUMMARY_LINE_LIMIT;
}
export function summaryMessage(lines, form, subtotal) {
  const count = lines.reduce((n, l) => n + l.qty, 0);
  return [
    "طلب جديد من HAVIX",
    "",
    "الطلب فيه " + ce(String(lines.length)) + " منتج و" + ce(String(count)) + " قطعة.",
    "إجمالي المنتجات: " + Te(subtotal),
    "التفاصيل كاملة عندنا في السجل.",
    "",
    "الاسم: " + form.name.trim(),
    "الموبايل: " + normalizePhone(form.phone),
    "المحافظة: " + form.governorate,
    "العنوان: " + form.address.trim(),
    form.notes.trim() ? "ملاحظات: " + form.notes.trim() : "",
  ].filter(Boolean).join("\n");
}
