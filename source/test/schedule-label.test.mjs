// The date he sets on a discount has to be visible in the admin, honest about what it means,
// and written with Latin digits like every other number there. These checks fail if the label
// stops saying the truth, or if an ended discount starts counting as a running one again.
import test from "node:test";
import assert from "node:assert/strict";
import { campaignLive, linesOf, scheduleLabel, scheduleStamp } from "../public/pricing.js";

const line = (schedule) => ({ id: "c1", active: true, title: "عرض", scope: "all", type: "percent", value: 10, schedule });
const at = (iso) => Date.parse(iso);
const NOW = at("2026-12-11T12:00");

test("schedule label: running, scheduled and finished each say their own thing", () => {
  assert.match(scheduleLabel(line({ on: true, to: "2027-01-01T00:00" }), NOW), /^شغال لحد /);
  assert.match(scheduleLabel(line({ on: true, from: "2027-06-01T00:00", to: "2027-07-01T00:00" }), NOW), /^مجدول من /);
  assert.match(scheduleLabel(line({ on: true, to: "2020-01-01T00:00" }), NOW), /^خلص في /);
});

test("schedule label: no date means no label at all", () => {
  assert.equal(scheduleLabel(line(undefined), NOW), "");
  assert.equal(scheduleLabel(line({ on: false }), NOW), "");
  assert.equal(scheduleLabel(line({ on: true }), NOW), "");
});

test("schedule label: the date it prints is the date he picked", () => {
  const label = scheduleLabel(line({ on: true, to: "2027-01-01T09:30" }), NOW);
  assert.match(label, /1 يناير 2027/);
  assert.match(label, /9:30 ص/);
});

test("schedule stamp: every digit is Latin", () => {
  const stamps = [
    scheduleStamp("2027-01-01T09:30"),
    scheduleStamp("2026-12-11T00:05"),
    scheduleStamp("2027-07-31T23:59"),
  ];
  for (const s of stamps) {
    assert.ok(s.length > 0);
    assert.ok(!/[٠-٩۰-۹]/.test(s), "Arabic-Indic digits in " + s);
  }
});

test("schedule stamp: nonsense in, nothing out", () => {
  assert.equal(scheduleStamp(""), "");
  assert.equal(scheduleStamp("not a date"), "");
});

test("an ended discount is not counted as running, and a live one is", () => {
  const data = {
    products: [{ id: 1, name: "x", price: 1000 }],
    campaigns: [
      { id: "old", active: true, title: "قديم", scope: "all", type: "percent", value: 50, schedule: { on: true, to: "2020-01-01T00:00" } },
      { id: "new", active: true, title: "جديد", scope: "all", type: "percent", value: 10, schedule: { on: true, to: "2027-01-01T00:00" } },
    ],
  };
  const live = linesOf(data).filter((c) => campaignLive(c, NOW));
  assert.equal(live.length, 1);
  assert.equal(live[0].id, "new");
  // and with only the ended one left, nothing is running
  assert.equal(linesOf({ ...data, campaigns: [data.campaigns[0]] }).filter((c) => campaignLive(c, NOW)).length, 0);
});
