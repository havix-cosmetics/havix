// One plain sentence when a discount cannot be applied, and silence when it can. Every case
// the admin can reach is checked here, without a browser.
import test from "node:test";
import assert from "node:assert/strict";
import { campaignProblem } from "../public/pricing.js";

const NOW = Date.parse("2026-12-11T12:00");
const at = (extra) => ({ type: "percent", value: "10", scope: "all", ...extra });

test("problem: an empty value asks for one", () => {
  assert.equal(campaignProblem(at({ value: "" }), NOW), "اكتب قيمة الخصم الأول.");
  assert.equal(campaignProblem(at({ value: "   " }), NOW), "اكتب قيمة الخصم الأول.");
});

test("problem: letters instead of a number say so", () => {
  assert.equal(campaignProblem(at({ value: "خمسة" }), NOW), "قيمة الخصم لازم تكون رقم من غير حروف.");
});

test("problem: zero and negative are refused", () => {
  assert.equal(campaignProblem(at({ value: "0" }), NOW), "قيمة الخصم لازم تكون أكبر من صفر.");
  assert.equal(campaignProblem(at({ value: "-5" }), NOW), "قيمة الخصم لازم تكون أكبر من صفر.");
});

test("problem: a percentage above the cap names the cap", () => {
  assert.equal(campaignProblem(at({ value: "95" }), NOW), "النسبة لازم تكون من 1 لـ 90٪.");
  assert.equal(campaignProblem(at({ value: "100" }), NOW), "النسبة لازم تكون من 1 لـ 90٪.");
  assert.equal(campaignProblem(at({ value: "90" }), NOW), "");
});

test("problem: a fixed amount has no percentage cap", () => {
  assert.equal(campaignProblem(at({ type: "fixed", value: "200" }), NOW), "");
});

test("problem: an end date before the start is refused", () => {
  const f = at({ schedule: { on: true, from: "2027-02-01T00:00", to: "2027-01-01T00:00" } });
  assert.equal(campaignProblem(f, NOW), "تاريخ النهاية لازم يكون بعد تاريخ البداية.");
});

test("problem: an end date that already passed says so", () => {
  const f = at({ schedule: { on: true, to: "2026-12-01T00:00" } });
  assert.equal(campaignProblem(f, NOW), "تاريخ النهاية عدا خلاص. اختار تاريخ بعده.");
});

test("problem: the end date switch on with no date asks for one", () => {
  assert.equal(campaignProblem(at({ schedule: { on: true, to: "" } }), NOW), "اختار تاريخ النهاية.");
});

test("problem: a good discount with a future end date says nothing", () => {
  assert.equal(campaignProblem(at({ schedule: { on: true, to: "2027-01-01T00:00" } }), NOW), "");
  assert.equal(campaignProblem(at({ schedule: { on: false } }), NOW), "");
  assert.equal(campaignProblem(at({}), NOW), "");
});

test("problem: every message is Latin digits only", () => {
  const cases = [
    at({ value: "" }), at({ value: "خمسة" }), at({ value: "0" }), at({ value: "95" }),
    at({ schedule: { on: true, to: "" } }), at({ schedule: { on: true, to: "2026-12-01T00:00" } }),
    at({ schedule: { on: true, from: "2027-02-01T00:00", to: "2027-01-01T00:00" } }),
  ];
  for (const c of cases) {
    const m = campaignProblem(c, NOW);
    assert.ok(m.length > 0);
    assert.ok(!/[٠-٩۰-۹]/.test(m), "Arabic-Indic digits in: " + m);
  }
});
