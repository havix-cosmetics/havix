// Images: nothing on screen is empty. Waits for decoding first, so a slow photo is not a defect.
export const name = "images";
export async function assert(page) {
  const settle = async () => page.evaluate(async () => {
    const on = () => [...document.images].filter((i) => {
      const r = i.getBoundingClientRect();
      return r.width > 2 && r.height > 2 && r.top < window.innerHeight && r.bottom > 0 && r.left < window.innerWidth && r.right > 0;
    });
    const until = Date.now() + 800;
    while (Date.now() < until && on().some((i) => i.naturalWidth === 0 && !i.complete)) await new Promise((r) => setTimeout(r, 80));
    await Promise.all(on().map((i) => Promise.race([i.decode ? i.decode().catch(() => {}) : Promise.resolve(), new Promise((r) => setTimeout(r, 200))])));
  });
  const count = () => page.evaluate(() => [...document.images].filter((i) => {
    const r = i.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && r.top < window.innerHeight && r.bottom > 0 && r.left < window.innerWidth && r.right > 0 && i.naturalWidth === 0;
  }).length);
  const first = await count();
  if (!first) return { problems: [], checks: 1, corrected: false };
  await settle();
  const after = await count();
  return { problems: after ? ["broken image on screen: " + after] : [], checks: 1, corrected: true };
}
