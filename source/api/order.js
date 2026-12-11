// Vercel function: the one place an order is written. It forwards to the sheet's Apps Script
// endpoint (a public URL in site.json, no secret in the code) and only answers ok when the
// sheet answers ok with the order number it assigned.
export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ ok: false, error: "POST only" }); return; }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { res.status(400).json({ ok: false, error: "bad json" }); return; } }
  if (!body || !body.name || !Array.isArray(body.lines) || body.lines.length === 0) {
    res.status(400).json({ ok: false, error: "incomplete order" });
    return;
  }
  let endpoint = process.env.ORDER_ENDPOINT || "";
  if (!endpoint) { res.status(503).json({ ok: false, error: "no order endpoint configured" }); return; }
  try {
    const r = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || j.ok !== true || !j.orderNo) { res.status(502).json({ ok: false, error: "sheet did not confirm" }); return; }
    res.status(200).json({ ok: true, orderNo: j.orderNo });
  } catch (e) {
    res.status(502).json({ ok: false, error: "sheet unreachable" });
  }
}
