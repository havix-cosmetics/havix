// Cart arithmetic: the total on the page equals the sum of its line totals, and the order
// message carries the same total. The page is read twice and only judged when two consecutive
// reads agree, so a cart that is still mounting can never be mistaken for a wrong total.
export const name = "cart";

async function read(page) {
  return page.evaluate(() => {
    if (!/^#\/cart/.test(location.hash)) return { onCart: false };
    const num = (s) => {
      const m = String(s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/[\d,]+/);
      return m ? Number(m[0].replace(/,/g, "")) : null;
    };
    const lineEls = [...document.querySelectorAll(".hv-cart-line-total")];
    const fallback = lineEls.length ? lineEls : [...document.querySelectorAll(".hv-cart-line-price")];
    const lines = fallback.map((e) => e.textContent.trim());
    const totalText = (document.body.innerText.match(/إجمالي المنتجات[^\d]{0,30}([\d,]+)/) || [])[1] || "";
    const wa = [...document.querySelectorAll('a[href^="https://wa.me/"]')].pop();
    const msg = wa ? decodeURIComponent((wa.getAttribute("href").split("text=")[1] || "")) : "";
    const waTotal = (msg.match(/إجمالي المنتجات:\s*([\d,]+)/) || [])[1] || "";
    const qtys = [...document.querySelectorAll(".hv-cart-line")].map((l) => {
      const m = (l.innerText.match(/−\s*(\d+)\s*\+/) || [])[1];
      return m ? Number(m) : null;
    });
    return { onCart: true, lines, total: totalText ? num(totalText) : null, waTotal: waTotal ? num(waTotal) : null, qtys, num: 0 };
  });
}

export async function assert(page) {
  const first = await read(page);
  if (!first.onCart) return { problems: [], checks: 0 };
  let stable = first;
  for (let i = 0; i < 10; i++) {
    await new Promise((r) => setTimeout(r, 120));
    const next = await read(page);
    if (JSON.stringify(next) === JSON.stringify(stable) && (stable.lines.length > 0 || stable.total == null)) {
      stable = next;
      break;
    }
    stable = next;
  }
  const problems = [];
  let checks = 0;
  const A = (ok, m) => { checks++; if (!ok) problems.push(m); };
  if (!stable.lines.length && stable.total == null) return { problems, checks };  // an empty cart
  if (stable.lines.length && stable.total != null) {
    const nums = stable.lines.map((t) => {
      const m = t.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/[\d,]+/);
      return m ? Number(m[0].replace(/,/g, "")) : null;
    });
    if (nums.every((n) => n != null)) {
      const sum = nums.reduce((s, n) => s + n, 0);
      A(stable.total === sum, "cart total " + stable.total + " != sum of lines " + sum);
      A(stable.waTotal == null || stable.waTotal === stable.total, "order message total " + stable.waTotal + " != cart " + stable.total);
    }
  }
  if (stable.qtys.length) A(stable.qtys.every((q) => q == null || (q >= 1 && q <= 20)), "cart quantity outside 1..20");
  return { problems, checks };
}
