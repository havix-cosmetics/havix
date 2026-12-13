// The order function is the only thing standing between the shop and a bad row in the sheet.
// Every case here is a request a stranger could send, not a unit test of a helper.
import fs from "node:fs";
import path from "node:path";
import handler, { cleanText, priceOrder, orderCode } from "../../../api/order.js";
import { orderCode as pageOrderCode } from "../../../src/lib/order-client.js";

const catalogue = JSON.parse(fs.readFileSync(path.resolve("../api/catalogue.json"), "utf8"));
const good = catalogue.products.find((p) => p.price > 0 && String(p.stock || "").trim() !== "خلص");

function call(body, ip = "1.1.1.1", headers = {}) {
  return new Promise((resolve) => {
    const out = { status: 0, body: null };
    const res = {
      status: (c) => { out.status = c; return res; },
      setHeader: () => res,
      json: (o) => { out.body = o; resolve(out); return res; },
    };
    handler({ method: "POST", body, headers: { "x-forwarded-for": ip, ...headers } }, res);
  });
}

// the warm request the checkout page makes while the customer is still typing
function warm(ip = "1.1.1.1") {
  return new Promise((resolve) => {
    const out = { status: 0, body: null };
    const res = {
      status: (c) => { out.status = c; return res; },
      setHeader: () => res,
      json: (o) => { out.body = o; resolve(out); return res; },
    };
    handler({ method: "GET", headers: { "x-forwarded-for": ip } }, res);
  });
}

export async function checkOrder() {
  const problems = [];
  let checks = 0;
  let sent = [];
  const realFetch = globalThis.fetch;
  process.env.ORDER_ENDPOINT = "https://script.google.com/macros/s/TEST/exec";
  process.env.ORDER_SECRET = "test-secret";
  globalThis.fetch = async (url, opts) => {
    sent.push(JSON.parse(opts.body));
    return { ok: true, json: async () => ({ ok: true, orderNo: 5000 + sent.length }) };
  };
  const price = priceOrder({ lines: [{ id: good.id, qty: 2 }] });
  const total = price.total;
  const base = { name: "حسين", phone: "01555036015", governorate: "الغربية", address: "شارع 12", notes: "", total };

  try {
    // 1. a normal order goes through and the sheet gets the server's own numbers
    sent = [];
    const ok = await call({ ...base, lines: [{ id: good.id, qty: 2 }] }, "2.2.2.1");
    checks++;
    if (ok.status !== 200 || !ok.body.orderNo) problems.push("order: a valid order was refused — " + JSON.stringify(ok.body));
    checks++;
    if (!sent.length) problems.push("order: nothing reached the sheet");
    else {
      checks++;
      if (sent[0].total !== total) problems.push("order: forwarded total " + sent[0].total + " instead of " + total);
      checks++;
      if (sent[0].lines[0].qty !== 2 || sent[0].lines[0].total !== price.lines[0].total)
        problems.push("order: forwarded line is not the recomputed one");
      checks++;
      if (sent[0].phone !== "01555036015") problems.push("order: the phone was not stored as digits — " + sent[0].phone);
      checks++;
      if (sent[0].name !== good.name && sent[0].lines[0].name !== good.name)
        problems.push("order: the product name did not come from the catalogue");
    }

    // 2. a forged total is refused before the sheet hears anything
    sent = [];
    const forged = await call({ ...base, total: 1, lines: [{ id: good.id, qty: 2 }] }, "2.2.2.2");
    checks++;
    if (forged.status !== 400) problems.push("order: a forged total was accepted (status " + forged.status + ")");
    checks++;
    if (sent.length) problems.push("order: a forged total still reached the sheet");

    // 3. a price the browser made up is ignored: the sheet gets the server's own unit price
    sent = [];
    const cheap = await call({ ...base, lines: [{ id: good.id, qty: 2, unit: 1, total: 2 }] }, "2.2.2.3");
    checks++;
    if (cheap.status !== 200) problems.push("order: a browser-priced line broke a valid order (status " + cheap.status + ")");
    checks++;
    if (!sent.length || sent[0].lines[0].total !== price.lines[0].total)
      problems.push("order: the browser's unit price reached the sheet");
    checks++;
    if (!sent.length || sent[0].secret !== "test-secret") problems.push("order: the shared secret was not sent");

    // 4. a name that looks like a formula is stored as text
    sent = [];
    const formula = '=IMPORTXML("https://example.com","//a")';
    const inj = await call(
      { ...base, name: formula, address: "+SUM(1,2)", notes: "@x", lines: [{ id: good.id, qty: 2 }] },
      "2.2.2.4",
    );
    checks++;
    if (inj.status !== 200) problems.push("order: a formula-shaped name was refused instead of cleaned — " + JSON.stringify(inj.body));
    checks++;
    if (!sent.length) problems.push("order: the formula case never reached the sheet");
    else {
      checks++;
      if (!/^'=/.test(sent[0].name)) problems.push("order: the formula name was not neutralised — " + sent[0].name);
      checks++;
      if (!/^'\+/.test(sent[0].address) || !/^'@/.test(sent[0].notes)) problems.push("order: address/notes were not neutralised");
      checks++;
      if (/[=+@]/.test(sent[0].name.slice(0, 1)) && !sent[0].name.startsWith("'")) problems.push("order: a leading formula character survived");
    }
    checks++;
    if (cleanText("-2+2", 50) !== "'-2+2") problems.push("order: cleanText lets a leading minus through");
    checks++;
    if (cleanText("حسين", 60) !== "حسين") problems.push("order: cleanText changes ordinary text");

    // 4b. any writing of a real number is accepted and stored as it was typed: the digits, plus the
    // + if the customer wrote one. A short or non-numeric one is not.
    for (const phone of ["0100 000 0000", "+20 (0)100-000-0000", "٠١٠٠٠٠٠٠٠٠٠", "+447700900123"]) {
      sent = [];
      const typed = await call({ ...base, phone, lines: [{ id: good.id, qty: 2 }] }, "2.2.3." + phone.length);
      checks++;
      if (typed.status !== 200) problems.push("order: the phone " + JSON.stringify(phone) + " was refused");
      checks++;
      const want =
        (phone.trimStart().startsWith("+") ? "+" : "") +
        phone
          .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
          .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
          .replace(/\D/g, "");
      if (!sent.length || sent[0].phone !== want)
        problems.push("order: the phone " + JSON.stringify(phone) + " was stored as " + JSON.stringify(sent.length ? sent[0].phone : null) + ", not " + JSON.stringify(want));
    }

    for (const phone of ["0100000", "abc", "", "1234567890123456"]) {
      sent = [];
      const refused = await call({ ...base, phone, lines: [{ id: good.id, qty: 2 }] }, "2.2.4." + phone.length);
      checks++;
      if (refused.status !== 400) problems.push("order: the phone " + JSON.stringify(phone) + " was accepted");
      checks++;
      if (sent.length) problems.push("order: a refused phone still reached the sheet");
    }

    // 5. unknown product, silly quantity, unknown field, oversized body
    sent = [];
    const unknown = await call({ ...base, total: 0, lines: [{ id: 999999, qty: 1 }] }, "2.2.2.5");
    checks++;
    if (unknown.status !== 400) problems.push("order: an unknown product was accepted");
    const qty = await call({ ...base, lines: [{ id: good.id, qty: 999 }] }, "2.2.2.6");
    checks++;
    if (qty.status !== 400) problems.push("order: a quantity of 999 was accepted");
    const extra = await call({ ...base, admin: true, lines: [{ id: good.id, qty: 1 }] }, "2.2.2.7");
    checks++;
    if (extra.status !== 400) problems.push("order: an unexpected field was accepted");
    const big = await call({ ...base, notes: "x".repeat(9000), lines: [{ id: good.id, qty: 1 }] }, "2.2.2.8");
    checks++;
    if (big.status !== 413) problems.push("order: an oversized body was accepted (status " + big.status + ")");
    checks++;
    if (sent.length) problems.push("order: a refused request still reached the sheet");

    // 5b. Apps Script answers POST with a 302 to another host; the order number is behind that redirect
    sent = [];
    const realFetch2 = globalThis.fetch;
    let posts = 0, gets = 0;
    globalThis.fetch = async (url, opts = {}) => {
      if ((opts.method || "GET") === "POST") {
        posts++;
        sent.push(JSON.parse(opts.body));
        return { status: 302, headers: { get: () => "https://script.googleusercontent.com/macros/echo?key=abc" }, ok: false, json: async () => null };
      }
      gets++;
      return { status: 200, headers: { get: () => null }, ok: true, json: async () => ({ ok: true, orderNo: 777 }) };
    };
    const redirected = await call({ ...base, lines: [{ id: good.id, qty: 2 }] }, "2.2.2.9");
    globalThis.fetch = realFetch2;
    checks++;
    if (posts !== 1 || gets !== 1) problems.push("order: a 302 from the sheet was not followed by hand (posts " + posts + ", gets " + gets + ")");
    checks++;
    if (redirected.status !== 200 || redirected.body.orderNo !== 777)
      problems.push("order: the order number behind the redirect was lost — " + JSON.stringify(redirected.body));

    // 6. the sixth order in a minute from one address is refused
    const codes = [];
    const one = priceOrder({ lines: [{ id: good.id, qty: 1 }] }).total;
    for (let i = 0; i < 6; i++)
      codes.push((await call({ ...base, total: one, lines: [{ id: good.id, qty: 1 }] }, "3.3.3.3")).status);
    checks++;
    if (codes.slice(0, 5).some((c) => c !== 200) || codes[5] !== 429)
      problems.push("order: rate limit let through " + JSON.stringify(codes));

    // 7. the sheet url never ships to the browser
    const dist = path.resolve("../dist");
    if (fs.existsSync(dist)) {
      const files = [];
      const walk = (d) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const f = path.join(d, e.name);
          if (e.isDirectory()) walk(f);
          else if (/\.(js|html|css|json)$/.test(e.name)) files.push(f);
        }
      };
      walk(dist);
      const leaked = files.filter((f) => /script\.google\.com\/macros/.test(fs.readFileSync(f, "utf8")));
      checks++;
      if (leaked.length) problems.push("order: the sheet url is in the shipped files — " + leaked.join(", "));
      checks++;
      const secretFiles = files.filter((f) => /hvx_[0-9a-f]{16}/.test(fs.readFileSync(f, "utf8")));
      if (secretFiles.length) problems.push("order: the shared secret is in the shipped files — " + secretFiles.join(", "));
    }
    // 8. the reference the page generated reaches the sheet; a malformed one is refused before it
    sent = [];
    const withRef = await call({ ...base, ref: "hx-abc123", lines: [{ id: good.id, qty: 2 }] }, "4.4.4.1");
    checks++;
    if (withRef.status !== 200 || !sent.length || sent[0].ref !== "hx-abc123")
      problems.push("order: the reference did not reach the sheet — " + JSON.stringify(sent.length ? sent[0].ref : null));
    sent = [];
    const badRef = await call({ ...base, ref: "bad ref!", lines: [{ id: good.id, qty: 2 }] }, "4.4.4.2");
    checks++;
    if (badRef.status !== 400 || sent.length) problems.push("order: a malformed reference was not refused before the sheet");

    // 8b. the short code travels with the order, and the page and the server compute the same one
    sent = [];
    const coded = await call({ ...base, ref: "hx-abc123", lines: [{ id: good.id, qty: 2 }] }, "4.4.4.3");
    checks++;
    if (coded.status !== 200 || !sent.length || !sent[0].code)
      problems.push("order: the short code did not reach the sheet");
    else {
      checks++;
      if (sent[0].code !== orderCode("hx-abc123"))
        problems.push("order: the code sent is not the one the reference gives");
      checks++;
      if (sent[0].code !== pageOrderCode("hx-abc123"))
        problems.push("order: the page and the function compute different codes for the same reference");
      checks++;
      if (!/^[0-9A-HJKMNP-TV-Z]{4}$/.test(sent[0].code))
        problems.push("order: the code " + sent[0].code + " is not four characters of the readable alphabet");
    }

    // 9. the warm request answers without an order, and it never posts to the sheet
    let getCalls = 0, postCalls = 0;
    const realFetch3 = globalThis.fetch;
    globalThis.fetch = async (url, opts = {}) => {
      if ((opts.method || "GET") === "GET") {
        getCalls++;
        return { status: 200, headers: { get: () => null }, ok: true, json: async () => ({ ok: true, ready: true }) };
      }
      postCalls++;
      return { status: 200, headers: { get: () => null }, ok: true, json: async () => ({ ok: true, orderNo: 8000 }) };
    };
    const warmed = await warm("5.5.5.1");
    globalThis.fetch = realFetch3;
    checks++;
    if (warmed.status !== 200 || !warmed.body || warmed.body.warm !== true || warmed.body.sheet !== true)
      problems.push("order: the warm request did not confirm the sheet is reachable — " + JSON.stringify(warmed.body));
    checks++;
    if (postCalls !== 0) problems.push("order: the warm request posted an order to the sheet");
    checks++;
    if (getCalls !== 1) problems.push("order: the warm request made " + getCalls + " calls to the script, not 1");
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.ORDER_ENDPOINT;
  }
  return { checks, problems };
}
