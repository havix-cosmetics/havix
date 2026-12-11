// The one place an order is written. It forwards to the sheet's Apps Script web app and only
// answers ok when the sheet answered ok with the order number it assigned.
// The endpoint is a public URL, not a secret: it can only append a row. It is read from the
// ORDER_ENDPOINT env var, or from api/order-endpoint.json committed next to this file.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

function endpoint() {
  if (process.env.ORDER_ENDPOINT) return process.env.ORDER_ENDPOINT;
  try {
    const file = fileURLToPath(new URL("./order-endpoint.json", import.meta.url));
    const url = JSON.parse(readFileSync(file, "utf8")).url;
    return typeof url === "string" ? url : "";
  } catch {
    return "";
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "POST only" });
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return res.status(400).json({ ok: false, error: "bad json" }); }
  }
  if (!body || !body.name || !body.phone || !Array.isArray(body.lines) || body.lines.length === 0) {
    return res.status(400).json({ ok: false, error: "incomplete order" });
  }
  const url = endpoint();
  if (!url) return res.status(503).json({ ok: false, error: "no order endpoint configured" });
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      redirect: "follow",
    });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || j.ok !== true || !j.orderNo) return res.status(502).json({ ok: false, error: "sheet did not confirm" });
    return res.status(200).json({ ok: true, orderNo: j.orderNo });
  } catch {
    return res.status(502).json({ ok: false, error: "sheet unreachable" });
  }
}
