// One probe per run: a failed submit has to take the customer to the first field that is
// wrong, and a successful one has to leave focus on the confirmation heading so it is read.
export const id = "checkout: a failed submit focuses the first invalid field";
export async function runFocus(page, base, productId) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await page.goto(`${base}/#/p/${productId}`, { waitUntil: "load" }); await sleep(600);
  await page.evaluate(() => { [...document.querySelectorAll("button")].find((b) => /أضف|ضيف للسلة/.test(b.textContent || ""))?.click(); });
  await sleep(250);
  await page.goto(`${base}/#/checkout`, { waitUntil: "load" }); await sleep(600);
  // the send control is a button on the current build; an anchor was the older shape
  const send = () => page.evaluate(() => { const el = [...document.querySelectorAll("a,button")].find((x) => /أرسل الطلب|ابعت الطلب/.test(x.textContent || "")); el && el.click(); });
  await send(); await sleep(350);
  const empty = await page.evaluate(() => document.activeElement?.name || document.activeElement?.tagName);
  await page.type('input[name="name"]', "تجربة اختبار");
  await page.type('input[name="phone"]', "0123");
  await page.select('select[name="governorate"]', "القاهرة");
  const addrSel = await page.evaluate(() => { const e = document.querySelector('[name="address"]'); return e ? e.tagName.toLowerCase() : null; });
  if (addrSel) await page.type(`${addrSel}[name="address"]`, "شارع الاختبار 12 عمارة 3 دور ثاني");
  await sleep(200);
  await send(); await sleep(350);
  const phone = await page.evaluate(() => document.activeElement?.name || document.activeElement?.tagName);
  // finish the order so the confirmation state can be judged too
  await page.evaluate(() => { const i = document.querySelector('input[name="phone"]'); i.focus(); i.select(); });
  await page.type('input[name="phone"]', "01555036015");
  await sleep(200);
  const pop = new Promise((r) => { page.once("popup", r); setTimeout(() => r(null), 2500); });
  await send();
  const pu = await pop; if (pu) await pu.close().catch(() => {});
  await sleep(700);
  const confirm = await page.evaluate(() => {
    const h1 = document.querySelector(".hv-confirm .hv-cart-title");
    const box = document.querySelector(".hv-confirm .hv-cart-empty");
    const header = document.querySelector("header");
    const hh = header ? header.getBoundingClientRect().height : 0;
    const hr = h1 ? h1.getBoundingClientRect() : null;
    const br = box ? box.getBoundingClientRect() : null;
    const acts = box ? [...box.querySelectorAll("a,button")].map((e) => ({ t: (e.textContent || "").trim(), r: e.getBoundingClientRect() })) : [];
    const inside = acts.every((a) => br && a.r.top >= br.top - 1 && a.r.bottom <= br.bottom + 1);
    const order = acts.map((a) => (/افتح/.test(a.t) ? 0 : /شوف منتجات/.test(a.t) ? 1 : /رجّع/.test(a.t) ? 2 : 9));
    return { has: !!h1 && !!box, clear: !!(hr && hr.top >= hh - 1), inside, ordered: order.join("") === "012", order: order.join("") };
  });
  return { empty, phone, confirm, ok: empty === "name" && phone === "phone" };
}
