// The action set: what can be done to the site, each with the values it can be given.
// A transition is (action, value) -> next state; the explorer owns the graph.
export function buildActions({ cats, ids, rnd, pick, numberShapes, LONG_TEXT }) {
  const A = [];
  const add = (name, tag, fn, values) => A.push({ name, tag, fn, values: values || [null], visits: 0 });
  add("home", "home", async (ctx) => { await ctx.hash("#/"); });
  add("category", "catalogue", async (ctx, v) => {
    await ctx.hash("#/");
    await ctx.page.evaluate((c) => { const chip = [...document.querySelectorAll("button,a")].find((x) => x.textContent.trim() === c); if (chip) chip.click(); }, v || pick(rnd, cats));
    await ctx.wait(180);
  }, cats);
  add("search", "catalogue", async (ctx, v) => { await ctx.hash("#/"); await ctx.fill(ctx.searchSel, v); }, ["", "ا", "زززز", "كافيار", "فيلر", "شامبو", LONG_TEXT]);
  add("sort", "catalogue", async (ctx) => { await ctx.hash("#/"); await ctx.page.evaluate(() => { const el = document.querySelector("select"); if (!el) return; el.value = [...el.options].pop().value; el.dispatchEvent(new Event("change", { bubbles: true })); }); await ctx.wait(140); });
  add("load more", "catalogue", async (ctx) => { await ctx.hash("#/"); await ctx.page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /المزيد|شوف كمان|تحميل/.test(x.textContent)); if (b) b.click(); }); await ctx.wait(180); });
  add("product", "product", async (ctx, v) => { await ctx.hash("#/p/" + (v || pick(rnd, ids))); }, ids.slice(0, 40));
  add("product missing", "product", async (ctx) => { await ctx.hash("#/p/999999"); });
  add("bad route", "any", async (ctx, v) => { await ctx.hash("#/" + v); }, ["nope", "p/abc", "cart/x", "checkout/1", ""]);
  add("qty", "product", async (ctx, v) => { await ctx.hash("#/p/" + pick(rnd, ids)); await ctx.page.evaluate((n) => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "+"); if (b) for (let i = 0; i < n; i++) b.click(); }, Number(v || 1)); await ctx.wait(140); }, [1, 3, 25]);
  add("add to cart", "product", async (ctx) => { await ctx.hash("#/p/" + pick(rnd, ids)); await ctx.click(".hv-pdp-add"); await ctx.wait(200); });
  add("cart", "cart", async (ctx) => { await ctx.hash("#/cart"); });
  add("cart qty", "cart", async (ctx, v) => { await ctx.hash("#/cart"); await ctx.page.evaluate((n) => { const b = [...document.querySelectorAll(".hv-cart-line button")].find((x) => x.textContent.trim() === "+"); if (b) for (let i = 0; i < n; i++) b.click(); }, Number(v || 1)); await ctx.wait(160); }, [1, 5, 25]);
  add("cart remove", "cart", async (ctx) => { await ctx.hash("#/cart"); await ctx.page.evaluate(() => { const b = [...document.querySelectorAll(".hv-cart-line button")].find((x) => /شيل/.test(x.textContent)); if (b) b.click(); }); await ctx.wait(160); });
  add("cart empty", "cart", async (ctx) => { await ctx.hash("#/cart"); await ctx.page.evaluate(() => { for (let i = 0; i < 40; i++) { const b = [...document.querySelectorAll(".hv-cart-line button")].find((x) => /شيل/.test(x.textContent)); if (!b) break; b.click(); } }); await ctx.wait(240); });
  add("checkout", "checkout", async (ctx) => { await ctx.hash("#/checkout"); });
  add("checkout phone", "checkout", async (ctx, v) => { await ctx.hash("#/checkout"); await ctx.fill('input[name="name"], #hv-name', LONG_TEXT); await ctx.fill('input[type="tel"]', v); }, ["123", "01012345678", "٠١٠١٢٣٤٥٦٧٨", " 01012345678 ", "00000000000"]);
  add("checkout fill", "checkout", async (ctx, v) => {
    await ctx.hash("#/checkout");
    await ctx.page.evaluate((v) => {
      const set = (sel, t) => { const el = document.querySelector(sel); if (!el) return; const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, "value").set.call(el, t); el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); };
      set('input[name="name"], #hv-name', v); set('input[type="tel"]', "01012345678");
      const s = document.querySelector("select"); if (s) { s.value = s.options[1].value; s.dispatchEvent(new Event("change", { bubbles: true })); }
      set("textarea", "شارع الجمهورية 12، طنطا");
    }, v);
    await ctx.wait(280);
  }, [LONG_TEXT, "محمد", "  "]);
  add("submit twice", "checkout", async (ctx) => { await ctx.hash("#/checkout"); await ctx.page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /ابعت|أرسل|اطلب/.test(x.textContent)); if (b) { b.click(); b.click(); } }); await ctx.wait(400); });
  add("back", "any", async (ctx) => { await ctx.page.goBack({ waitUntil: "domcontentloaded" }).catch(() => {}); await ctx.wait(200); });
  add("lightbox", "product", async (ctx, v) => {
    await ctx.hash("#/p/" + pick(rnd, ids)); await ctx.click(".hv-card-media, .hv-shot"); await ctx.wait(200);
    if (v === "arrow") { await ctx.page.keyboard.press("ArrowLeft").catch(() => {}); await ctx.wait(120); }
    if (v === "close") { await ctx.page.keyboard.press("Escape").catch(() => {}); await ctx.wait(140); }
  }, [null, "arrow", "close"]);
  add("strip", "home", async (ctx) => { await ctx.hash("#/"); await ctx.page.evaluate(() => { const a = document.querySelector(".hv-band-item"); if (a) a.click(); }); await ctx.wait(220); });
  add("width", "any", async (ctx, v) => { const w = v === "1280" ? 1280 : 390; await ctx.page.setViewport({ width: w, height: 900, deviceScaleFactor: 1, isMobile: w < 500, hasTouch: w < 500 }); await ctx.wait(200); }, ["1280", "390"]);
  return A;
}
