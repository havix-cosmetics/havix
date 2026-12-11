// Cart arithmetic: the total on the page equals the sum of its lines, and the order message
// carries the same total. Only checked on the cart route, where both exist.
export const name = "cart";
export async function assert(page) {
  return page.evaluate(() => {
    const problems = [];
    let checks = 0;
    const A = (ok, m) => { checks++; if (!ok) problems.push(m); };
    if (!/^#\/cart/.test(location.hash)) return { problems, checks };
    const num = (s) => { const m = String(s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/[\d,]+/); return m ? Number(m[0].replace(/,/g, "")) : null; };
    const lines = [...document.querySelectorAll(".hv-cart-line-price")];
    if (!lines.length) return { problems, checks };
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
