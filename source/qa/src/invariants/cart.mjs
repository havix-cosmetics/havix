// Cart arithmetic: the total on the page equals the sum of its lines, and the order message
// carries the same total. Only checked on the cart route, where both exist.
export const name = "cart";
export async function assert(page) {
  // The list and the summary do not mount in the same tick. Wait until the page is consistent
  // (a total with its lines) before judging, up to a second, then read once.
  const state = () => page.evaluate(() => ({
    onCart: /^#\/cart/.test(location.hash),
    lines: document.querySelectorAll(".hv-cart-line-total, .hv-cart-line-price").length,
    total: /إجمالي المنتجات/.test(document.body.innerText),
  }));
  for (let i = 0; i < 5; i++) {
    const s = await state();
    if (!s.onCart || !s.total || s.lines > 0) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  return page.evaluate(() => {
    const problems = [];
    let checks = 0;
    const A = (ok, m) => { checks++; if (!ok) problems.push(m); };
    if (!/^#\/cart/.test(location.hash)) return { problems, checks };
    const num = (s) => { const m = String(s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/[\d,]+/); return m ? Number(m[0].replace(/,/g, "")) : null; };
    // the line's own total, which is what the summary adds up; the unit price is a different
    // number and summing it would compare the wrong things
    const lines0 = [...document.querySelectorAll(".hv-cart-line-total")].length || [...document.querySelectorAll(".hv-cart-line-price")].length;
    if (!lines0 && /إجمالي المنتجات/.test(document.body.innerText)) return { problems, checks, suspect: "a total with no line elements" };
    const lines = [...document.querySelectorAll(".hv-cart-line-total")].length
      ? [...document.querySelectorAll(".hv-cart-line-total")]
      : [...document.querySelectorAll(".hv-cart-line-price")];
    if (!lines.length) return { problems, checks };
    const texts = lines.map((t) => t.textContent.trim());
    if (texts.every((t) => !t)) return { problems, checks, suspect: "line elements with no text yet" };
    const sum = lines.reduce((s, t) => s + (num(t) || 0), 0);
    const total = num((document.body.innerText.match(/إجمالي المنتجات[^\d]{0,30}([\d,]+)/) || [])[1]);
    A(total === sum, "cart total " + total + " != sum " + sum);
    const wa = [...document.querySelectorAll('a[href^="https://wa.me/"]')].pop();
    const msg = wa ? decodeURIComponent((wa.getAttribute("href").split("text=")[1] || "")) : "";
    const wt = num((msg.match(/إجمالي المنتجات:\s*([\d,]+)/) || [])[1]);
    A(wt == null || wt === total, "order message total " + wt + " != cart " + total);
    const qtys = [...document.querySelectorAll(".hv-cart-line")].map((l) => { const m = (l.innerText.match(/−\s*(\d+)\s*\+/) || [])[1]; return m ? Number(m) : null; });
    A(qtys.every((q) => q == null || (q >= 1 && q <= 20)), "cart quantity outside 1..20");
    return { problems, checks };
  });
}
