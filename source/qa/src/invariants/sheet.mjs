// The order sheet script, tested without Google: a fake SpreadsheetApp runs the same code, so
// the header row, the sequential numbers and the rejection of an incomplete order are checked
// on every run instead of being trusted.
import fs from "node:fs";

export const ids = [
  "sheet: the header row is the ten columns we promised",
  "sheet: every accepted order gets the next number",
  "sheet: two orders never share a number",
  "sheet: an order with no name, phone or lines is refused",
  "sheet: a request without the shared secret never touches the sheet",
  "sheet: the phone reaches the sheet as typed, with no quote mark in front",
];

export function checkSheet(scriptPath = "../scripts/sheet-appsscript.gs") {
  const problems = [];
  const src = fs.readFileSync(scriptPath, "utf8");
  const rows = [];
  let locked = false;
  // getRange answers both shapes the script uses: a column ('D:D') and one cell (row, column),
  // and every setter returns the range so calls can chain the way the real API does.
  const range = (r, c) => {
    const self = {
      getValue: () => (typeof r === "number" && rows[r - 1] ? rows[r - 1][c - 1] : null),
      setNumberFormat: () => self,
      setValue: (v) => {
        if (typeof r === "number" && rows[r - 1]) rows[r - 1][c - 1] = v;
        return self;
      },
      setFontWeight: () => self,
    };
    return self;
  };
  const sheet = {
    getLastRow: () => rows.length,
    appendRow: (r) => rows.push(r),
    getRange: range,
    setFrozenRows: () => {},
  };
  const g = globalThis;
  const saved = { SpreadsheetApp: g.SpreadsheetApp, LockService: g.LockService, ContentService: g.ContentService };
  const book = () => ({ getSheetByName: () => sheet, insertSheet: () => sheet });
  g.SpreadsheetApp = { getActiveSpreadsheet: book, openById: book };
  g.LockService = { getScriptLock: () => ({ waitLock: () => { if (locked) throw new Error("locked"); locked = true; }, releaseLock: () => { locked = false; } }) };
  g.ContentService = { createTextOutput: (t) => ({ setMimeType: () => t }), MimeType: { JSON: "json" } };
  let api;
  try {
    api = new Function(src + "; return { doPost: doPost, HEAD: HEAD };")();
    const post = (body) => JSON.parse(api.doPost({ postData: { contents: JSON.stringify(body) } }));
    const SECRET = (src.match(/const SECRET = '([^']*)'/) || [])[1] || "";
    const order = (n) => ({ secret: SECRET, name: "تجربة " + n, phone: "01555036015", governorate: "القاهرة", address: "شارع الاختبار 12", notes: "", total: 2700, lines: [{ name: "ميكس كوفي", size: "1 لتر", qty: 1, total: 1100 }] });
    post(order(0));
    if (JSON.stringify(rows[0]) !== JSON.stringify(api.HEAD)) problems.push(ids[0] + " — header is " + JSON.stringify(rows[0]));
    const nums = [1, 2, 3, 4, 5].map((i) => post(order(i)).orderNo);
    if (nums.some((n) => typeof n !== "number")) problems.push(ids[1] + " — a post returned no number: " + JSON.stringify(nums));
    if (new Set(nums).size !== nums.length) problems.push(ids[2] + " — duplicate numbers " + nums.join(","));
    if (nums.some((n, i) => i > 0 && n !== nums[i - 1] + 1)) problems.push(ids[1] + " — numbers are not consecutive: " + nums.join(","));
    const bad = post({ secret: SECRET, name: "", phone: "", lines: [] });
    if (bad.ok !== false) problems.push(ids[3] + " — an empty order was accepted");
    const before = rows.length;
    const noSecret = post({ ...order(9), secret: "" });
    const wrongSecret = post({ ...order(10), secret: "nope" });
    const noField = post({ name: "x", phone: "1", lines: [{ name: "a", qty: 1 }] });
    if (noSecret.ok !== false || wrongSecret.ok !== false || noField.ok !== false)
      problems.push(ids[4] + " — a request without the right secret was accepted");
    if (rows.length !== before) problems.push(ids[4] + " — a request without the right secret wrote a row");
    // the number as the customer typed it reaches the sheet as text: no quote mark in front of it,
    // and a leading + or 0 survives
    for (const phone of ["+201000000000", "01000000000"]) {
      const at = rows.length;
      post({ ...order(20), phone });
      const cell = rows[at] && rows[at][3];
      if (cell !== phone)
        problems.push("sheet: the phone cell holds " + JSON.stringify(cell) + ", not " + JSON.stringify(phone));
    }
  } catch (e) {
    problems.push("sheet: script could not run — " + String(e).slice(0, 80));
  } finally {
    g.SpreadsheetApp = saved.SpreadsheetApp; g.LockService = saved.LockService; g.ContentService = saved.ContentService;
  }
  return { problems, checks: ids.length };
}
