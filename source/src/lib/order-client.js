// The order has to be recorded before anything else happens, and the screen may only say it was
// recorded when the sheet actually said so. Everything here is about that one rule.
export async function postOrder(payload) {
  try {
    const r = await fetch("/api/order", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true, // the page may be leaving for WhatsApp right now
    });
    if (!r.ok) return { ok: false, reason: "http " + r.status };
    const j = await r.json().catch(() => null);
    if (!j || j.ok !== true || !j.orderNo) return { ok: false, reason: "no confirmation from the sheet" };
    return { ok: true, orderNo: String(j.orderNo) };
  } catch (e) {
    return { ok: false, reason: String(e && e.message ? e.message : e).slice(0, 80) };
  }
}

export function orderPayload(lines, form, subtotal, message) {
  return {
    name: form.name.trim(),
    phone: form.phone.trim(),
    governorate: form.governorate,
    address: form.address.trim(),
    notes: (form.notes || "").trim(),
    lines: lines.map((l) => ({
      id: l.id,
      name: l.product.name,
      size: l.product.size || "",
      qty: l.qty,
      unit: typeof l.product.offer === "number" && l.product.offer > 0 ? l.product.offer : l.product.price,
      total: l.total,
    })),
    total: subtotal,
    message,
    at: new Date().toISOString(),
  };
}
