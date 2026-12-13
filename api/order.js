// The one place an order is written. Everything the browser says about money is ignored:
// the price of every line is recomputed here from api/catalogue.json (generated from the same
// products.json the site shows), and a total that does not match is refused, not corrected.
// Customer text is cleaned before it goes near the sheet, so a name like =IMPORTXML(...) is
// stored as text instead of running as a formula.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolveProducts, linesOf } from "../source/public/pricing.js";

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

function local(name) {
  try {
    return JSON.parse(readFileSync(fileURLToPath(new URL("./" + name, import.meta.url)), "utf8"));
  } catch {
    return null;
  }
}

// Both come from the server environment and nowhere else: the repo is public, so neither the
// sheet url nor the shared secret may appear in a tracked file.
function config() {
  const url = process.env.ORDER_ENDPOINT || "";
  const secret = process.env.ORDER_SECRET || "";
  return url && secret ? { url, secret } : null;
}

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

export function priceOrder(body) {
  const catalogue = local("catalogue.json");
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

export default async function handler(req, res) {
  const ip = String((req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"])) || "")
    .split(",")[0]
    .trim() || "unknown";

  // the same warm-up the Workers handler answers, so both forms of this file behave alike
  if (req.method === "GET") {
    res.setHeader("cache-control", "no-store");
    if (overLimit(ip, warms, MAX_WARMS_PER_WINDOW)) return res.status(429).json({ ok: false, error: "too many" });
    const conf0 = config();
    if (!conf0) return res.status(503).json({ ok: false, error: "no order endpoint configured" });
    try {
      const r = await fetch(conf0.url, { method: "GET", redirect: "follow" });
      const j = await r.json().catch(() => null);
      return res.status(200).json({ ok: true, warm: true, sheet: !!(j && j.ok === true), dedupe: !!(j && Number(j.v) >= 2) });
    } catch {
      return res.status(502).json({ ok: false, error: "sheet unreachable" });
    }
  }
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "POST only" });

  if (overLimit(ip)) return res.status(429).json({ ok: false, error: "too many orders" });

  let body = req.body;
  if (typeof body === "string") {
    if (body.length > MAX_BYTES) return res.status(413).json({ ok: false, error: "too large" });
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: "bad json" });
    }
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return res.status(400).json({ ok: false, error: "bad body" });
  if (JSON.stringify(body).length > MAX_BYTES) return res.status(413).json({ ok: false, error: "too large" });

  const keys = Object.keys(body);
  if (keys.some((k) => !ALLOWED.includes(k))) return res.status(400).json({ ok: false, error: "unexpected field" });
  if (!Array.isArray(body.lines) || body.lines.length === 0) return res.status(400).json({ ok: false, error: "no lines" });
  if (body.lines.length > MAX_LINES) return res.status(400).json({ ok: false, error: "too many lines" });

  const lines = [];
  for (const raw of body.lines) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return res.status(400).json({ ok: false, error: "bad line" });
    if (Object.keys(raw).some((k) => !["id", "qty", "name", "size", "unit", "total"].includes(k)))
      return res.status(400).json({ ok: false, error: "unexpected line field" });
    const qty = Number(raw.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return res.status(400).json({ ok: false, error: "bad qty" });
    if (raw.id == null || String(raw.id) === "") return res.status(400).json({ ok: false, error: "bad id" });
    lines.push({ id: raw.id, qty });
  }

  if (typeof body.name !== "string" || body.name.trim().length < 2) return res.status(400).json({ ok: false, error: "missing name" });
  // any way of writing a mobile number is fine; what must survive is 10 to 15 digits. The number is
  // stored as it was typed: a + in front (the country code) stays, the symbols do not.
  const phoneTyped = String(body.phone == null ? "" : body.phone)
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  const phoneDigits = phoneTyped.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 15) return res.status(400).json({ ok: false, error: "bad phone" });
  const phone = (phoneTyped.trimStart().startsWith("+") ? "+" : "") + phoneDigits;
  for (const f of ["governorate", "address", "notes"]) {
    if (body[f] != null && typeof body[f] !== "string") return res.status(400).json({ ok: false, error: "bad " + f });
  }

  // the reference the page generated for this order: the sheet answers a reference it has
  // already seen with the number it already gave, so a retry cannot write a second row
  const ref = body.ref == null ? "" : String(body.ref);
  if (ref && !/^[A-Za-z0-9-]{6,64}$/.test(ref)) return res.status(400).json({ ok: false, error: "bad ref" });

  const priced = priceOrder({ lines });
  if (priced.error) return res.status(400).json({ ok: false, error: "order refused" });
  if (Number(body.total) !== priced.total) return res.status(400).json({ ok: false, error: "total mismatch" });

  const conf = config();
  if (!conf) return res.status(503).json({ ok: false, error: "no order endpoint configured" });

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
    secret: conf.secret,
  };

  try {
    // Apps Script answers a POST with a 302 to script.googleusercontent.com. Following it with a
    // POST turns the request into a GET, which lands on doGet and loses the order number, so the
    // redirect is read by hand: take the Location and GET it, which is where the JSON actually is.
    const r = await fetch(conf.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "manual",
    });
    let j = null;
    if (r.status >= 300 && r.status < 400) {
      const location = r.headers.get("location");
      if (!location) return res.status(502).json({ ok: false, error: "sheet gave no answer" });
      const answer = await fetch(location, { redirect: "follow" });
      j = await answer.json().catch(() => null);
    } else {
      j = await r.json().catch(() => null);
    }
    if (!j || j.ok !== true || !j.orderNo) return res.status(502).json({ ok: false, error: "sheet did not confirm" });
    return res.status(200).json({ ok: true, orderNo: j.orderNo });
  } catch {
    return res.status(502).json({ ok: false, error: "sheet unreachable" });
  }
}
