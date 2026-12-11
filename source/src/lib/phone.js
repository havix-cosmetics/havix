// A mobile number arrives in whatever shape the customer writes it: Arabic-Indic digits, spaces,
// dashes, brackets, a leading + for the country code. He asked for one rule only: the symbols go
// away as they are typed, the digits stay, and a + in front is kept because it is the country code.
// Nothing here may rewrite the number itself.

export function toLatinDigits(value) {
  return String(value == null ? "" : value)
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

// what the field holds while the customer types: Latin digits and at most one leading +
export function sanitizeTypedPhone(value) {
  const s = toLatinDigits(value);
  const plus = s.trimStart().startsWith("+");
  const digits = s.replace(/\D/g, "").slice(0, 15);
  return (plus ? "+" : "") + digits;
}

export function phoneDigits(value) {
  return toLatinDigits(value).replace(/\D/g, "");
}

// the number as it will be shown and stored: as typed, with its + if it had one
export function normalizePhone(value) {
  const plus = String(value == null ? "" : value).trimStart().startsWith("+");
  return (plus ? "+" : "") + phoneDigits(value);
}
