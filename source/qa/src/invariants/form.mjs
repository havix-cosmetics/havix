// The checkout form's rules, checked on their own: a customer writing their name in Latin must
// get through exactly like one writing in Arabic, and the address must not need a long sentence.
import { validateCheckout } from "../../../src/lib/checkout-form.js";

const base = { name: "", phone: "01000000000", governorate: "الغربية", address: "شارع الاختبار 12", notes: "" };
const ok = (patch) => Object.keys(validateCheckout({ ...base, ...patch })).length === 0;
const bad = (patch) => Object.keys(validateCheckout({ ...base, ...patch })).length > 0;

export function checkForm() {
  const problems = [];
  let checks = 0;
  const cases = [
    ["Hussein Mostafa", true],
    ["hussein mostafa", true],
    ["محمد علي", true],
    ["Mohamed-El Sayed", true],
    ["O'Brien", true],
    ["أ. محمد", true],
    ["Mo", true],
    ["M", false],
    ["", false],
    ["123", false],
    ["محمد 2", false],
  ];
  for (const [name, want] of cases) {
    checks++;
    const got = ok({ name });
    if (got !== want) problems.push("form: name " + JSON.stringify(name) + " was " + (got ? "accepted" : "refused"));
  }
  checks++;
  if (!ok({ name: "Hussein Mostafa", address: "12 St, Tanta" })) problems.push("form: an English address was refused");
  checks++;
  if (!ok({ name: "Hussein Mostafa", address: "ش 12، طنطا" })) problems.push("form: a short address with punctuation was refused");
  checks++;
  if (!bad({ name: "Hussein Mostafa", address: "abc" })) problems.push("form: a three-letter address was accepted");
  checks++;
  if (!ok({ name: "Hussein Mostafa", notes: "بابا ورا العمارة، كلمني قبل ما تجي" })) problems.push("form: notes were refused");
  checks++;
  if (!ok({ name: "Hussein Mostafa", notes: "call me at 5pm, flat 3-B" })) problems.push("form: English notes were refused");
  return { checks, problems };
}
