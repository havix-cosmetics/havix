// The order has to be recorded, and the customer must not wait for it. WhatsApp opens on the tap
// with the whole order in the message, so the message is the record and the sheet is the copy.
// The copy is written beside it, with a reference this file generates: the same reference travels
// on every retry of the same order, and the sheet script answers a reference it has already seen
// with the number it already gave, so a retry, a double tap or a second visit cannot write twice.
const QUEUE_KEY = "havix-order-queue-v1";
const MAX_QUEUE = 10;
const QUEUE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
// wait between attempts made for one tap; four attempts in all, about 14 s
const RETRY_DELAYS = [1200, 3500, 9000];
// an answer that means "the sheet may not have it, ask again": no answer at all, or the function
// or the script failing. A 400 is a refusal that a retry cannot fix, and a 429 is our own limit.
const RETRY_STATUS = new Set([0, 500, 502, 503, 504]);
// what is worth keeping to send again on a later visit
const QUEUE_STATUS = new Set([0, 429, 500, 502, 503, 504]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// True once the sheet script has said it answers a repeated reference with the row it already has.
// Until it does, nothing here retries: a retry against a script that cannot recognise the order
// would be a second row, and one row too many is worse than a write the customer is told about.
let dedupe = false;
let warmPromise = null;

// The short code the customer and the owner both read. It is derived from the order's reference,
// so a retry that repeats the reference repeats the code and the two can never drift apart. Four
// characters of an alphabet with no O, I, L or U (so nothing looks like a 0 or a 1), which is what
// keeps it readable off a phone screen.
const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export function orderCode(ref) {
  let h = 0x811c9dc5;
  for (let i = 0; i < String(ref || "").length; i++) {
    h ^= String(ref).charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += CODE_ALPHABET[h & 31];
    h = Math.floor(h / 32);
  }
  return out;
}

export function newOrderRef() {
  return "hx-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

async function attempt(payload) {
  try {
    const r = await fetch("/api/order", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true, // the page may be leaving for WhatsApp right now
    });
    if (!r.ok) return { ok: false, status: r.status, reason: "http " + r.status };
    const j = await r.json().catch(() => null);
    if (!j || j.ok !== true || !j.orderNo) return { ok: false, status: r.status, reason: "no confirmation from the sheet" };
    return { ok: true, orderNo: String(j.orderNo) };
  } catch (e) {
    // no answer: the write may still have landed, which is why the reference goes again
    return { ok: false, status: 0, reason: String(e && e.message ? e.message : e).slice(0, 80) };
  }
}

export async function postOrder(payload) {
  let res = await attempt(payload);
  if (res.ok) return res;
  const canRetry = dedupe || (await warmOrderEndpoint());
  for (const delay of RETRY_DELAYS) {
    if (!canRetry || !RETRY_STATUS.has(res.status)) break;
    await sleep(delay);
    res = await attempt(payload);
  }
  return res;
}

export function shouldQueue(res) {
  return dedupe && !res.ok && QUEUE_STATUS.has(res.status);
}

function readQueue() {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(QUEUE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x) => x && x.payload && x.payload.ref) : [];
  } catch {
    return [];
  }
}

function writeQueue(list) {
  try {
    if (typeof localStorage === "undefined") return;
    if (list.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(list));
    else localStorage.removeItem(QUEUE_KEY);
  } catch {}
}

// An order whose write failed waits here instead of being dropped. The WhatsApp message the
// customer already has is the order; this is the sheet catching up with it.
export function queueOrder(payload) {
  const list = readQueue().filter((x) => x.payload.ref !== payload.ref);
  list.push({ payload, at: Date.now() });
  writeQueue(list.slice(-MAX_QUEUE));
}

// One attempt per waiting order, once per visit: a slow or down Google is not asked more often
// than a customer actually arrives.
export async function flushOrderQueue() {
  if (!(await warmOrderEndpoint())) return { sent: 0, left: readQueue().length };
  const list = readQueue();
  if (!list.length) return { sent: 0, left: list.length };
  const now = Date.now();
  const left = [];
  let sent = 0;
  for (const item of list) {
    if (now - (item.at || 0) > QUEUE_MAX_AGE_MS) continue; // a week old is not a live order
    const res = await attempt(item.payload);
    if (res.ok) sent++;
    else left.push(item);
  }
  writeQueue(left);
  return { sent, left: left.length };
}

// Opening the checkout pays for the cold start and the Apps Script connection before the customer
// taps, so the tap itself does not. Nothing waits on this.
export function warmOrderEndpoint() {
  if (!warmPromise) {
    try {
      warmPromise = fetch("/api/order?warm=1", { cache: "no-store", keepalive: true })
        .then((r) => r.json())
        .then((j) => (dedupe = !!(j && j.dedupe === true)))
        .catch(() => (dedupe = false));
    } catch {
      warmPromise = Promise.resolve(false);
    }
  }
  return warmPromise;
}

export function orderPayload(lines, form, subtotal, message) {
  return {
    name: form.name.trim(),
    phone: form.phone.trim(),
    governorate: form.governorate,
    address: form.address.trim(),
    notes: (form.notes || "").trim(),
    // only what the server cannot work out for itself: the id and how many. The name, the unit
    // price and the line total are recomputed there from the catalogue.
    lines: lines.map((l) => ({ id: l.id, qty: l.qty })),
    total: subtotal,
  };
}
