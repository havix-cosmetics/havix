// The same order pipeline as api/order.js, written for Cloudflare Pages Functions.
// api/order.js is the Vercel handler (Node: req/res, node:fs); this file is the Workers handler
// (Request/Response, env bindings). The rules are identical on purpose: the price of every line is
// recomputed here from api/catalogue.json, a total that disagrees is refused rather than corrected,
// customer text is neutralised before it can reach the sheet as a formula, and the sheet url and
// the shared secret come from the environment only.
//
// The two files must stay in step. A differential run over the same request bodies (see HANDOFF.md)
// is what proves they still answer the same way.
// esbuild (which builds Pages Functions) inlines a JSON import; Node needs the "with" attribute,
// which this bundler does not accept, so the attribute stays out of the shipped file.
import catalogueJson from "../../api/catalogue.json";
import { resolveProducts, linesOf } from "../../pricing.js";

const MAX_BYTES = 8192;
const MAX_LINES = 30;
const MAX_QTY = 20;
const MAX_PER_WINDOW = 5;
const MAX_WARMS_PER_WINDOW = 10;
const WINDOW_MS = 60000;
const FIELD_MAX = { name: 60, phone: 40, governorate: 40, address: 200, notes: 300 };
// message and at are what older copies of the page still send; they are accepted and dropped
const ALLOWED = ["name", "phone", "governorate", "address", "notes", "lines", "total", "message", "at", "ref"];
const hits = new Map();
const warms = new Map();

// text that cannot start a formula, cannot carry control characters, cannot run long
// The short code the customer and the owner both read, derived from the order's reference so the
// message and the row cannot drift apart. Same alphabet as the page: no O, I, L or U.
const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export function orderCode(ref) {
  let h = 0x811c9dc5;
  const s = String(ref || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += CODE_ALPHABET[h & 31];
    h = Math.floor(h / 32);
  }
  return out;
}

export function cleanText(value, max) {
  const s = String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028\u2029]/g, " ")
    .trim()
    .slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function overLimit(ip, map = hits, max = MAX_PER_WINDOW) {
  const now = Date.now();
  const live = (map.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (live.length >= max) {
    map.set(ip, live);
    return true;
  }
  live.push(now);
  map.set(ip, live);
  if (map.size > 5000) {
    for (const [k, v] of map) if (!v.some((t) => now - t < WINDOW_MS)) map.delete(k);
  }
  return false;
}

function clientIp(request) {
  return (
    String(request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "")
      .split(",")[0]
      .trim() || "unknown"
  );
}

export function priceOrder(body) {
  const catalogue = catalogueJson;
  if (!catalogue) return { error: "catalogue missing" };
  const byId = new Map(catalogue.products.map((p) => [String(p.id), p]));
  const lines = linesOf(catalogue);
  const priced = resolveProducts(catalogue.products, lines);
  const priceById = new Map(priced.map((p) => [String(p.id), p]));
  const out = [];
  for (const line of body.lines) {
    const product = byId.get(String(line.id));
    if (!product) return { error: "unknown product " + String(line.id).slice(0, 20) };
    const resolved = priceById.get(String(product.id));
    if (String(product.stock || "").trim() === "خلص") return { error: "out of stock " + product.id };
    const unit = typeof resolved.offer === "number" && resolved.offer > 0 ? resolved.offer : resolved.price;
    if (!(unit > 0)) return { error: "no price " + product.id };
    out.push({ name: product.name, size: product.size || "", qty: line.qty, unit, total: unit * line.qty });
  }
  const total = out.reduce((n, l) => n + l.total, 0);
  return { lines: out, total };
}

const json = (status, body, extra) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...(extra || {}) },
  });

// The checkout page calls this while the customer is still typing. It writes nothing: it pays for
// the cold start of this function and for the Apps Script connection, so the order itself does not.
// Capped per address so it cannot be used to hammer the script.
export async function onRequestGet({ request, env }) {
  const noStore = { "cache-control": "no-store" };
  if (overLimit(clientIp(request), warms, MAX_WARMS_PER_WINDOW)) return json(429, { ok: false, error: "too many" }, noStore);
  const url = (env && env.ORDER_ENDPOINT) || "";
  if (!url) return json(503, { ok: false, error: "no order endpoint configured" }, noStore);
  try {
    const r = await fetch(url, { method: "GET", redirect: "follow" });
    const j = await r.json().catch(() => null);
    return json(200, { ok: true, warm: true, sheet: !!(j && j.ok === true), dedupe: !!(j && Number(j.v) >= 2) }, noStore);
  } catch {
    return json(502, { ok: false, error: "sheet unreachable" }, noStore);
  }
}

export async function onRequestPost({ request, env }) {
  const ip = clientIp(request);
  if (overLimit(ip)) return json(429, { ok: false, error: "too many orders" });

  let body = await request.text();
  if (body.length > MAX_BYTES) return json(413, { ok: false, error: "too large" });
  try {
    body = JSON.parse(body);
  } catch {
    return json(400, { ok: false, error: "bad json" });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json(400, { ok: false, error: "bad body" });
  if (JSON.stringify(body).length > MAX_BYTES) return json(413, { ok: false, error: "too large" });

  const keys = Object.keys(body);
  if (keys.some((k) => !ALLOWED.includes(k))) return json(400, { ok: false, error: "unexpected field" });
  if (!Array.isArray(body.lines) || body.lines.length === 0) return json(400, { ok: false, error: "no lines" });
  if (body.lines.length > MAX_LINES) return json(400, { ok: false, error: "too many lines" });

  const lines = [];
  for (const raw of body.lines) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return json(400, { ok: false, error: "bad line" });
    if (Object.keys(raw).some((k) => !["id", "qty", "name", "size", "unit", "total"].includes(k)))
      return json(400, { ok: false, error: "unexpected line field" });
    const qty = Number(raw.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return json(400, { ok: false, error: "bad qty" });
    if (raw.id == null || String(raw.id) === "") return json(400, { ok: false, error: "bad id" });
    lines.push({ id: raw.id, qty });
  }

  if (typeof body.name !== "string" || body.name.trim().length < 2) return json(400, { ok: false, error: "missing name" });
  // any way of writing a mobile number is fine; what must survive is 10 to 15 digits. The number is
  // stored as it was typed: a + in front (the country code) stays, the symbols do not.
  const phoneTyped = String(body.phone == null ? "" : body.phone)
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  const phoneDigits = phoneTyped.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 15) return json(400, { ok: false, error: "bad phone" });
  const phone = (phoneTyped.trimStart().startsWith("+") ? "+" : "") + phoneDigits;
  for (const f of ["governorate", "address", "notes"]) {
    if (body[f] != null && typeof body[f] !== "string") return json(400, { ok: false, error: "bad " + f });
  }

  // the reference the page generated for this order: the sheet answers a reference it has
  // already seen with the number it already gave, so a retry cannot write a second row
  const ref = body.ref == null ? "" : String(body.ref);
  if (ref && !/^[A-Za-z0-9-]{6,64}$/.test(ref)) return json(400, { ok: false, error: "bad ref" });

  const priced = priceOrder({ lines });
  if (priced.error) return json(400, { ok: false, error: "order refused" });
  if (Number(body.total) !== priced.total) return json(400, { ok: false, error: "total mismatch" });

  // Both come from the Pages project's environment (Settings -> Variables and secrets) and nowhere
  // else: the repo is public, so neither the sheet url nor the shared secret may appear in a file.
  const url = (env && env.ORDER_ENDPOINT) || "";
  const secret = (env && env.ORDER_SECRET) || "";
  if (!url || !secret) return json(503, { ok: false, error: "no order endpoint configured" });

  const payload = {
    name: cleanText(body.name, FIELD_MAX.name),
    // the number as the customer typed it: digits, with its + if it had one, and no quote mark in
    // front of it. The sheet keeps that column as text, which is what keeps the leading zero.
    phone: phone,
    governorate: cleanText(body.governorate, FIELD_MAX.governorate),
    address: cleanText(body.address, FIELD_MAX.address),
    notes: cleanText(body.notes, FIELD_MAX.notes),
    lines: priced.lines.map((l) => ({ name: cleanText(l.name, 80), size: cleanText(l.size, 30), qty: l.qty, total: l.total })),
    total: priced.total,
    ref: ref,
    code: orderCode(ref),
    secret: secret,
  };

  try {
    // Apps Script answers a POST with a 302 to script.googleusercontent.com. Following it with a
    // POST turns the request into a GET, which lands on doGet and loses the order number, so the
    // redirect is read by hand: take the Location and GET it, which is where the JSON actually is.
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "manual",
    });
    let j = null;
    if (r.status >= 300 && r.status < 400) {
      const location = r.headers.get("location");
      if (!location) return json(502, { ok: false, error: "sheet gave no answer" });
      const answer = await fetch(location, { redirect: "follow" });
      j = await answer.json().catch(() => null);
    } else {
      j = await r.json().catch(() => null);
    }
    if (!j || j.ok !== true || !j.orderNo) return json(502, { ok: false, error: "sheet did not confirm" });
    return json(200, { ok: true, orderNo: j.orderNo });
  } catch {
    return json(502, { ok: false, error: "sheet unreachable" });
  }
}
