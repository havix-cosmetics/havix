// The checkout form: the governorates he delivers to, the empty form, and the rules a form
// has to pass before an order can be sent.
import { normalizePhone } from "./phone.js";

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

export function validateCheckout(e) {
  const t = {};
  e.name.trim().length < 3 && (t.name = "اكتب اسمك بالكامل");
  const n = normalizePhone(e.phone);
  return (
    /^01[0125][0-9]{8}$/.test(n) ||
      (t.phone = "رقم موبايل مصري، 11 رقم يبدأ ب 01"),
    e.governorate || (t.governorate = "اختار المحافظة"),
    e.address.trim().length < 10 &&
      (t.address = "اكتب العنوان بالتفصيل: الشارع، رقم العمارة، علامة مميزة"),
    t
  );
}
