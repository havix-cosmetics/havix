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
  "sheet: the same reference twice writes one row and answers the same number",
  "sheet: a new reference gets the next number",
  "sheet: the row carries the short code in its own column, under a header",
  "sheet: a sheet that already had ten columns gets the code column added once",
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
      copyTo: (target) => {
        if (typeof r === "string" && rows[0]) target.setValue(rows[0][9]);
        return self;
      },
    };
    return self;
  };
  const sheet = {
    getLastRow: () => rows.length,
    appendRow: (r) => rows.push(r),
    getRange: range,
    setFrozenRows: () => {},
  };
  // the reference map the script keeps for retries lives in its properties
  const props = new Map();
  const g = globalThis;
  const saved = {
    SpreadsheetApp: g.SpreadsheetApp,
    LockService: g.LockService,
    ContentService: g.ContentService,
    PropertiesService: g.PropertiesService,
  };
  g.PropertiesService = {
    getScriptProperties: () => ({
      getProperty: (k) => (props.has(k) ? props.get(k) : null),
      setProperty: (k, v) => props.set(k, v),
    }),
  };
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
    // the same order sent twice, as a retry or a double tap would: one row, one number
    const ref = "hx-test-" + Date.now().toString(36);
    const at = rows.length;
    const first = post({ ...order(30), ref });
    const again = post({ ...order(30), ref });
    const after = rows.length;
    if (after !== at + 1) problems.push(ids[6] + " — " + (after - at) + " rows were written for one reference");
    if (first.orderNo !== again.orderNo)
      problems.push(ids[6] + " — the retry answered " + JSON.stringify(again.orderNo) + " instead of " + JSON.stringify(first.orderNo));
    if (again.duplicate !== true) problems.push(ids[6] + " — the retry was not recognised as the same order");
    const fresh = post({ ...order(31), ref: ref + "-b" });
    if (fresh.orderNo !== first.orderNo + 1)
      problems.push(ids[7] + " — a new reference got " + JSON.stringify(fresh.orderNo) + " after " + JSON.stringify(first.orderNo));

    // the short code has a column of its own, at the end, with its header
    const codeAt = rows.length;
    const code = "K7QM";
    post({ ...order(40), ref: "hx-code-" + Date.now().toString(36), code });
    if (!rows[0] || rows[0][10] !== "الكود") problems.push(ids[8] + " — the header of the code column is " + JSON.stringify(rows[0] && rows[0][10]));
    if (!rows[codeAt] || rows[codeAt][10] !== code)
      problems.push(ids[8] + " — the row holds " + JSON.stringify(rows[codeAt] && rows[codeAt][10]) + " instead of " + JSON.stringify(code));

    // the real sheet already had its ten columns when the code arrived: the header is added to it
    // once, and the next order still lands in the right place
    rows[0] = rows[0].slice(0, 10);
    const afterOldSheet = rows.length;
    post({ ...order(41), ref: "hx-code2-" + Date.now().toString(36), code: "M4XP" });
    if (rows[0][10] !== "الكود") problems.push(ids[9] + " — the header was not added to the existing sheet (" + JSON.stringify(rows[0][10]) + ")");
    if (!rows[afterOldSheet] || rows[afterOldSheet][10] !== "M4XP")
      problems.push(ids[9] + " — the row after the repair does not carry its code");
    if (rows[0].length !== 11) problems.push(ids[9] + " — the header row is " + rows[0].length + " columns, not 11");
  } catch (e) {
    problems.push("sheet: script could not run — " + String(e).slice(0, 80));
  } finally {
    g.SpreadsheetApp = saved.SpreadsheetApp;
    g.LockService = saved.LockService;
    g.ContentService = saved.ContentService;
    g.PropertiesService = saved.PropertiesService;
  }
  return { problems, checks: ids.length };
}
