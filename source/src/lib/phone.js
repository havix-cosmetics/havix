// Egyptian mobile numbers arrive in many shapes: Arabic digits, spaces, dashes, +20 / 0020 prefix.
// Egyptian mobile numbers arrive in many shapes: Arabic digits, spaces, dashes, +20 / 0020 prefix.
export function normalizePhone(value) {
  let digits = String(value)
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[\s\-().]/g, "");
  if (digits.startsWith("+20")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("0020")) digits = "0" + digits.slice(4);
  else if (/^20 ?1\d{9}$/.test(digits)) digits = "0" + digits.slice(2);
  return digits;
}
