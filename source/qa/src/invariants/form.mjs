// The checkout rules are the minimum: every order is confirmed on WhatsApp anyway. A name in any
// script passes, an address in any writing passes, and only an empty name or a short phone is refused.
import { validateCheckout } from "../../../src/lib/checkout-form.js";
import { sanitizeTypedPhone, normalizePhone } from "../../../src/lib/phone.js";

const base = { name: "Hussein Mostafa", phone: "01000000000", governorate: "الغربية", address: "شارع الاختبار 12", notes: "" };
const ok = (patch) => Object.keys(validateCheckout({ ...base, ...patch })).length === 0;
const bad = (patch) => Object.keys(validateCheckout({ ...base, ...patch })).length > 0;

export function checkForm() {
  const problems = [];
  let checks = 0;
  const names = ["Hussein Mostafa", "hussein mostafa", "محمد علي", "Mohamed-El Sayed", "O'Brien", "أ. محمد", "Mo", "李雷", "محمد Mostafa"];
  for (const name of names) {
    checks++;
    if (!ok({ name })) problems.push("form: the name " + JSON.stringify(name) + " was refused");
  }
  for (const name of ["M", "", " "]) {
    checks++;
    if (!bad({ name })) problems.push("form: the name " + JSON.stringify(name) + " was accepted");
  }
  // any writing of a number passes as long as 10 to 15 digits survive; a short or non-numeric one does not
  const phones = ["01000000000", "0100 000 0000", "0100-000-0000", "+201000000000", "00201000000000", "٠١٠٠٠٠٠٠٠٠٠", "(010) 0000-0000", "+447700900123", "0044 7700 900123"];
  for (const phone of phones) {
    checks++;
    if (!ok({ phone })) problems.push("form: the phone " + JSON.stringify(phone) + " was refused");
  }
  for (const phone of ["", " ", "0100000", "abc", "010000000", "1234567890123456"]) {
    checks++;
    if (!bad({ phone })) problems.push("form: the empty phone " + JSON.stringify(phone) + " was accepted");
  }
  checks++;
  if (!ok({ address: "12 St, Tanta" })) problems.push("form: an English address was refused");
  checks++;
  if (!ok({ address: "ش 12، طنطا" })) problems.push("form: a short address was refused");
  checks++;
  if (!bad({ address: "" })) problems.push("form: an empty address was accepted");
  checks++;
  if (!ok({ governorate: "" })) problems.push("form: the governorate was made mandatory");
  checks++;
  if (!ok({ notes: "call me at 5pm, flat 3-B" })) problems.push("form: notes were refused");
  // what the field holds while typing: symbols gone, Arabic digits Latin, one leading + kept
  const typed = [
    ["0100 000 0000", "01000000000"],
    ["0100-000-0000", "01000000000"],
    ["(010) 0000-0000", "01000000000"],
    ["+20 (0)100-000-0000", "+2001000000000"],
    ["+447700900123", "+447700900123"],
    ["٠١٠٠٠٠٠٠٠٠٠", "01000000000"],
    ["+٤٤٧٧٠٠٩٠٠١٢٣", "+447700900123"],
    ["++201000000000", "+201000000000"],
    ["+", "+"],
    ["", ""],
    ["abc", ""],
    ["0100000000012345678", "010000000001234"],
  ];
  for (const [input, want] of typed) {
    checks++;
    const got = sanitizeTypedPhone(input);
    if (got !== want) problems.push("form: typing " + JSON.stringify(input) + " gives " + JSON.stringify(got) + ", not " + JSON.stringify(want));
  }
  checks++;
  if (normalizePhone("+20 (0)100-000-0000") !== "+2001000000000")
    problems.push("form: the + the customer typed is not kept as typed");
  checks++;
  if (normalizePhone("0155 503 6015") !== "01555036015") problems.push("form: a plain number was rewritten");
  return { checks, problems };
}
