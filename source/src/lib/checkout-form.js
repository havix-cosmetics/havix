import { normalizePhone } from "./phone.js";

// The checkout form: the governorates he delivers to, the empty form, and the rules a form
// has to pass before an order can be sent.

export const GOVERNORATES = [
    "القاهرة",
    "الجيزة",
    "الإسكندرية",
    "القليوبية",
    "الدقهلية",
    "الشرقية",
    "الغربية",
    "المنوفية",
    "البحيرة",
    "كفر الشيخ",
    "دمياط",
    "بورسعيد",
    "الإسماعيلية",
    "السويس",
    "شمال سيناء",
    "جنوب سيناء",
    "الفيوم",
    "بني سويف",
    "المنيا",
    "أسيوط",
    "سوهاج",
    "قنا",
    "الأقصر",
    "أسوان",
    "البحر الأحمر",
    "الوادي الجديد",
    "مطروح",
];

export const EMPTY_FORM = { name: "", phone: "", governorate: "", address: "", notes: "" };

// The minimum, and nothing more: every order is confirmed on WhatsApp anyway. A name in any
// script passes, an address in any writing passes, and the governorate and notes are optional.
// No rule here may depend on the language or the shape of what the customer typed.
export function validateCheckout(e) {
  const t = {};
  e.name.trim().length < 2 && (t.name = "اكتب اسمك بالكامل");
  // any shape of writing passes (spaces, dashes, brackets, +, Arabic digits); what is left after
  // removing everything that is not a digit has to be a mobile number
  const phoneDigits = normalizePhone(e.phone).replace(/\D/g, "");
  (phoneDigits.length < 10 || phoneDigits.length > 15) && (t.phone = "رقم موبايل صح، من 10 ل 15 رقم");
  e.address.trim() === "" && (t.address = "اكتب العنوان");
  return t;
}
