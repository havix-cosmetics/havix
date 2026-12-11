// One probe per run: a failed submit has to take the customer to the first field that is
// wrong, and a successful one has to leave focus on the confirmation heading so it is read.
export const id = "checkout: a failed submit focuses the first invalid field";
export async function runFocus(page, base, productId) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await page.goto(`${base}/#/p/${productId}`, { waitUntil: "load" }); await sleep(600);
  await page.evaluate(() => { [...document.querySelectorAll("button")].find((b) => /أضف|ضيف للسلة/.test(b.textContent || ""))?.click(); });
  await sleep(250);
  await page.goto(`${base}/#/checkout`, { waitUntil: "load" }); await sleep(600);
  const send = () => page.evaluate(() => { const a = [...document.querySelectorAll("a")].find((x) => /أرسل الطلب/.test(x.textContent || "")); a && a.click(); });
  await send(); await sleep(350);
  const empty = await page.evaluate(() => document.activeElement?.name || document.activeElement?.tagName);
  await page.type('input[name="name"]', "تجربة اختبار");
  await page.type('input[name="phone"]', "0123");
  await page.select('select[name="governorate"]', "القاهرة");
  await page.type('textarea[name="address"]', "شارع الاختبار 12 عمارة 3 دور ثاني");
  await sleep(200);
  await send(); await sleep(350);
  const phone = await page.evaluate(() => document.activeElement?.name || document.activeElement?.tagName);
  return { empty, phone, ok: empty === "name" && phone === "phone" };
}
