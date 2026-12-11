// The catalogue loads in batches. These checks prove the batch behaviour itself: the first
// batch size, the append size, no duplicated card after appending, search reaching products
// that are not in the first batch, sort/filter covering the whole catalogue, and one fetch.
export const ids = [
  "batching: the first batch is 24 cards on a phone",
  "batching: scrolling appends one more batch",
  "batching: appending never duplicates a card",
  "batching: search finds a product outside the first batch",
  "batching: sorting covers the whole catalogue, not the first batch",
  "batching: the catalogue is fetched once",
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function runBatching(page, base, data) {
  const problems = [];
  let fetched = 0;
  page.on("request", (r) => { if (/products\.json/.test(r.url())) fetched++; });
  const count = () => page.evaluate(() => {
    const hrefs = [...document.querySelectorAll('.hv-grid a[href*="#/p/"]')].map((a) => a.getAttribute("href"));
    return { n: hrefs.length, uniq: new Set(hrefs).size };
  });
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(base + "/", { waitUntil: "load" });
  await sleep(900);
  const first = await count();
  if (first.n !== 24) problems.push(ids[0] + " — " + first.n + " cards");
  for (let i = 0; i < 12; i++) { await page.evaluate(() => window.scrollBy(0, 700)); await sleep(110); }
  const after = await count();
  if (after.n <= first.n) problems.push(ids[1] + " — still " + after.n + " after scrolling");
  if (after.uniq !== after.n) problems.push(ids[2] + " — " + (after.n - after.uniq) + " duplicated");
  // a product that is not in the first batch must still be findable
  const outside = data.products[40];
  if (outside) {
    await page.goto(base + "/", { waitUntil: "load" }); await sleep(700);
    const found = await page.evaluate(async (name) => {
      const i = document.querySelector('input[type="search"]'); if (!i) return -1;
      i.focus(); i.value = name; i.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 700));
      return [...document.querySelectorAll('.hv-grid a[href*="#/p/"]')].length;
    }, outside.name);
    if (found <= 0) problems.push(ids[3] + " — no result for a product past the first batch");
  }
  // Sorting the whole catalogue and then showing the first batch is the intended behaviour, so the
  // check is that the order covers the catalogue: with the most expensive first, the card on top is
  // the most expensive product in the data even when it is nowhere near the first 24.
  const priceOf = (p) => (typeof p.offer === "number" && p.offer > 0 ? p.offer : p.price);
  const dearest = Math.max(...data.products.map(priceOf).filter((n) => typeof n === "number"));
  const sorted = await page.evaluate(async () => {
    const el = document.querySelector('select[aria-label="ترتيب المنتجات"]') || [...document.querySelectorAll("select")].find((s2) => [...s2.options].some((o) => /الأغلى|الأرخص/.test(o.textContent || "")));
    if (!el) return null;
    const opt = [...el.options].find((o) => /الأغلى/.test(o.textContent || ""));
    if (!opt) return null;
    el.value = opt.value;
    el.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise((r) => setTimeout(r, 700));
    const first = document.querySelector(".hv-card .hv-price-now, .hv-card .hv-price");
    return first ? Number((first.textContent || "").replace(/[^\d]/g, "")) : null;
  });
  if (sorted == null) problems.push(ids[4] + " — the sort control was not found");
  else if (sorted !== dearest) problems.push(ids[4] + " — most expensive shown " + sorted + ", most expensive in data " + dearest);
  if (fetched > 1) problems.push(ids[5] + " — products.json requested " + fetched + " times");
  return { problems, checks: ids.length };
}
