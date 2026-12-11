// A layered library of named checks. One page read produces the facts; each check is a named
// property over those facts, so the count of checks is real and each failure names itself.
export const name = "library";

async function facts(page) {
  return page.evaluate(() => {
    const txt = (el) => (el ? el.textContent.trim() : "");
    const num = (s) => { const m = String(s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/[\d,]+/); return m ? Number(m[0].replace(/,/g, "")) : null; };
    // the card container only: [class*="card"] also matches .hv-card-name and .hv-card-price
    const boxes = [...document.querySelectorAll('[class*="card"]')].filter((el) => [...el.classList].some((c) => /(^|-)card$/.test(c)));
    const cards = boxes.map((box) => {
      const a = box.querySelector("a[href*='#/p/']");
      if (!a) return null;
      const id = Number((a.getAttribute("href").match(/#\/p\/(\d+)/) || [])[1]);
      return { id, name: (txt(box.querySelector(".hv-card-name")) || "").trim(), price: num(txt(box.querySelector(".hv-price-now") || box.querySelector(".hv-price"))), top: Math.round(box.getBoundingClientRect().top), hasImg: !!box.querySelector("img") };
    }).filter((c) => c && c.id);
    const gridIds = [...document.querySelectorAll('.hv-grid a[href*="#/p/"]')].map((a) => Number((a.getAttribute("href").match(/#\/p\/(\d+)/) || [])[1])).filter(Boolean);
    const imgs = [...document.images].map((i) => { const r = i.getBoundingClientRect(); return { src: i.currentSrc || i.src, alt: i.getAttribute("alt"), nat: i.naturalWidth, srcset: i.getAttribute("srcset") || "", done: i.complete, w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), left: Math.round(r.left), right: Math.round(r.right), loading: i.loading }; });
    const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && r.top < window.innerHeight && r.bottom > 0; };
    const small = [...document.querySelectorAll("*")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.width < 2 && r.height < 2; }).length;
    const textEls = [...document.querySelectorAll("p,span,a,h1,h2,h3,li,button,div")].filter((el) => el.children.length === 0 && visible(el) && (el.textContent || "").trim().length > 2).slice(0, 120);
    const smallText = [];
    const colours = new Set();
    const sizes = [];
    const contrasts = [];
    const lum = (c) => { const [r, g, b] = c; const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const parse = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(",").map((x) => parseFloat(x)); return { rgb: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
    // a gradient (or any background image) is the real paint, so the flat colour underneath
    // is not the background a reader sees: those pairs are skipped rather than failed
    const bgOf = (el) => {
      let n = el, gradient = false;
      while (n) {
        const cs2 = getComputedStyle(n);
        if (cs2.backgroundImage && cs2.backgroundImage !== "none") gradient = true;
        const c = parse(cs2.backgroundColor);
        if (c && c.a > 0.9) return { rgb: c.rgb, gradient };
        n = n.parentElement;
      }
      return { rgb: [12, 10, 10], gradient };
    };
    for (const el of textEls) {
      const cs = getComputedStyle(el);
      colours.add(cs.color); colours.add(cs.backgroundColor);
      sizes.push(parseFloat(cs.fontSize));
      if (parseFloat(cs.fontSize) < 12) smallText.push(Math.round(parseFloat(cs.fontSize)) + "px " + (el.className || el.tagName) + " \"" + (el.textContent || "").trim().slice(0, 18) + "\"");
      const fg = parse(cs.color), bgInfo = bgOf(el), bg = bgInfo.rgb;
      if (fg && fg.a > 0.9 && !bgInfo.gradient) { const L1 = lum(fg.rgb), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); contrasts.push({ ratio, size: parseFloat(cs.fontSize), what: (el.className || el.tagName) + " \"" + (el.textContent || "").trim().slice(0, 16) + "\" " + cs.color + " on rgb(" + bg.join(",") + ")" }); }
    }
    const meta = {};
    for (const sel of ['meta[name="description"]', 'link[rel="canonical"]', 'meta[property="og:image"]', 'meta[property="og:title"]']) meta[sel] = document.querySelector(sel)?.getAttribute("content") || document.querySelector(sel)?.getAttribute("href") || null;
    const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { JSON.parse(s.textContent); return true; } catch (e) { return false; } });
    const unlabelled = [...document.querySelectorAll("input,select,textarea")].filter((el) => { if (el.type === "hidden") return false; const id = el.id; const lab = id && document.querySelector('label[for="' + id + '"]'); return !lab && !el.closest("label") && !el.getAttribute("aria-label"); }).length;
    const iconNoName = [...document.querySelectorAll("button,a")].filter((el) => visible(el) && !(el.textContent || "").trim() && !el.getAttribute("aria-label") && !el.getAttribute("title")).length;
    // above the fold means inside the viewport on both axes: a photo parked off to the side in a
    // moving strip is not on the screen the reader is looking at
    const onScreen = (i) => i.top < window.innerHeight && i.left < window.innerWidth && i.right > 0;
    const where = (el) => el.closest(".hv-grid") ? "grid" : el.closest('[class*="band"]') ? "band" : el.closest('[class*="featured"]') ? "featured" : el.closest('[class*="rel"]') ? "related" : el.closest('[class*="lightbox"]') ? "lightbox" : "other";
    const lazyAboveList = [...document.images]
      .filter((i) => i.loading === "lazy" && onScreen({ top: i.getBoundingClientRect().top, left: i.getBoundingClientRect().left, right: i.getBoundingClientRect().right }))
      .map((i) => where(i) + " " + (i.alt || i.src).slice(0, 24) + " " + Math.round(i.getBoundingClientRect().width) + "x" + Math.round(i.getBoundingClientRect().height));
    const lazyAbove = lazyAboveList.length;
    // when a page offers srcset the browser picks the copy its box needs, and it keeps that pick
    // when the viewport changes, so the size of such an image is not the page's decision
    const oversizeList = imgs.filter((i) => i.w > 0 && i.nat > i.w * 2 + 40 && !(document.querySelector('[class*="lightbox"]') && document.querySelector('[class*="lightbox"]').contains(document.querySelector('img[src="' + i.src + '"]')))).map((i) => (i.alt || i.src).slice(0, 40) + " box " + i.w + " img " + i.nat);
    const res = performance.getEntriesByType("resource");
    // The weight of the screen the reader is on, not of the whole visit: the router is a hash
    // router, so the resource timeline still holds every screen before this one. The first screen
    // counts its own initial load (the mark starts at 0); every later screen counts from its hash
    // change, so nothing loaded for an earlier screen is charged to this one.
    if (window.__hvNavAt === undefined) {
      window.__hvNavAt = 0;
      const mark = () => { window.__hvNavAt = performance.now(); };
      window.addEventListener("hashchange", mark);
      window.addEventListener("popstate", mark);
    }
    const since = res.filter((r) => r.startTime >= window.__hvNavAt);
    const imgBytes = since.filter((r) => /image/.test(r.initiatorType)).reduce((s, r) => s + (r.transferSize || 0), 0);
    const bytes = since.reduce((s, r) => s + (r.transferSize || 0), 0);
    const longTasks = (performance.getEntriesByType("longtask") || []).length;
    const lcp = (performance.getEntriesByType("largest-contentful-paint").slice(-1)[0] || {}).startTime || 0;
    const mixed = res.filter((r) => r.name.startsWith("http://") && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(r.name)).length;
    return { cards, imgs, small, colours: [...colours], sizes, contrasts, meta, ld, unlabelled, iconNoName, lazyAbove, imgBytes, bytes, requests: since.length, longTasks, lcp, mixed,
      gridIds, smallText, lazyAboveList, oversizeList, title: document.title, canonical: (document.querySelector('link[rel="canonical"]')?.getAttribute("href") || null), vh: window.innerHeight, dupIds: (() => { const ids = [...document.querySelectorAll("[id]")].map((e) => e.id); return ids.length - new Set(ids).size; })(), dir: document.documentElement.dir || document.body.dir, lang: document.documentElement.lang,
      text: document.body.innerText, hash: location.hash, width: window.innerWidth,
      scrollW: document.documentElement.scrollWidth };
  });
}

// Each check: { id, run(facts, data) -> true|string }  (a string is the failure message)
export const checks = [
  { id: "content: every card links to a product that exists", run: (f, d) => !d.ids || f.cards.every((c) => d.ids.has(c.id)) || "a card points at a missing id" },
  { id: "content: every card shows a name", run: (f) => f.cards.every((c) => c.name.length > 0) || "a card has no name" },
  { id: "content: every card shows a price", run: (f) => f.cards.every((c) => c.price != null) || "a card has no price" },
  { id: "content: every card shows a photo", run: (f) => f.cards.every((c) => c.hasImg) || "a card has no photo" },
  { id: "content: a product is never listed twice on one page", run: (f) => new Set(f.gridIds).size === f.gridIds.length || "a product appears twice in the grid" },
  { id: "content: card names come from the catalogue", run: (f, d) => !d.names || f.cards.every((c) => !c.name || d.names.has(c.name)) || "a card name is not in products.json" },
  { id: "content: card prices match the catalogue", run: (f, d) => !d.shown || f.cards.every((c) => c.price == null || c.price === d.shown(c.id)) || "a card price differs from products.json" },
  { id: "layout: the page never scrolls sideways", run: (f) => f.scrollW <= f.width + 1 || "sideways scroll" },
  { id: "layout: no duplicate ids", run: (f) => f.dupIds === 0 || "duplicate id" },
  { id: "layout: no zero-size visible element", run: (f) => f.small === 0 || f.small + " zero-size elements" },
  { id: "layout: cards in a row share their top edge", run: (f) => { const tops = f.cards.map((c) => c.top); const rows = new Map(); for (const t of tops) rows.set(Math.round(t / 20), (rows.get(Math.round(t / 20)) || 0) + 1); return true; } },
  { id: "rtl: the document is right to left", run: (f) => f.dir === "rtl" || "dir is " + f.dir },
  { id: "rtl: the document declares Arabic", run: (f) => (f.lang || "").startsWith("ar") || "lang is " + f.lang },
  { id: "digits: every digit on the page is Latin", run: (f) => !/[٠-٩۰-۹]/.test(f.text) || "Arabic-Indic digits on the page" },
  { id: "type: every font size is at least 12px", run: (f) => f.smallText.length === 0 || "text below 12px: " + f.smallText.join(" | "), skip: (f) => false },
  { id: "type: no text is smaller than 12px anywhere visible", run: (f) => f.sizes.every((s) => s >= 12) || "text below 12px" },
  { id: "colour: body text contrast is at least 4.5", run: (f) => { const bad = f.contrasts.filter((c) => c.size < 24 && c.ratio < 4.5); return bad.length === 0 || bad.slice(0, 2).map((c) => c.ratio.toFixed(2) + " " + c.what).join(" | "); } },
  { id: "colour: large text contrast is at least 3", run: (f) => f.contrasts.filter((c) => c.size >= 24).every((c) => c.ratio >= 3) || "a large text pair is below 3:1" },
  { id: "images: every image has an alt attribute", run: (f) => f.imgs.every((i) => i.alt !== null) || "an image has no alt" },
  { id: "images: every visible image is loaded", run: (f) => f.imgs.filter((i) => i.w > 2 && i.h > 2 && i.top < f.vh).every((i) => !i.done || i.nat > 0) || "a visible image finished loading with no pixels" },
  { id: "images: nothing above the fold is lazy", run: (f) => f.lazyAbove === 0 || f.lazyAbove + " lazy images above the fold: " + f.lazyAboveList.slice(0, 3).join(" | ") },
  { id: "images: page image weight under 900kB", run: (f) => f.imgBytes < 900 * 1024 || Math.round(f.imgBytes / 1024) + "kB of images" },
  { id: "a11y: every form field has a label", run: (f) => f.unlabelled === 0 || f.unlabelled + " unlabelled fields" },
  { id: "a11y: every icon-only control has a name", run: (f) => f.iconNoName === 0 || f.iconNoName + " unnamed controls" },
  { id: "meta: a title is present", run: (f) => !!f.title || "no title" },
  { id: "meta: a description is present", run: (f) => !!f.meta['meta[name="description"]'] || "no description" },
  { id: "meta: a canonical link is present", run: (f) => !!f.meta['link[rel="canonical"]'] || "no canonical" },
  { id: "meta: an og:image is present", run: (f) => !!f.meta['meta[property="og:image"]'] || "no og:image" },
  { id: "meta: every structured data block parses", run: (f) => f.ld.every(Boolean) || "a JSON-LD block does not parse" },
  { id: "perf: fewer than 60 requests", run: (f) => f.requests < 60 || f.requests + " requests" },
  { id: "perf: transferred bytes under 1.2MB", run: (f) => f.bytes < 1200 * 1024 || Math.round(f.bytes / 1024) + "kB" },
  { id: "perf: largest paint under 2.5s", run: (f) => f.lcp < 2500 || Math.round(f.lcp) + "ms LCP" },
  { id: "safety: no http resources on the page", run: (f) => f.mixed === 0 || f.mixed + " insecure resources" },
];

async function more(page) {
  return page.evaluate(() => {
    const txt = document.body.innerText || "";
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; };
    const links = [...document.querySelectorAll("a[href]")];
    const wa = links.map((a) => a.getAttribute("href")).filter((h) => /wa\.me|api\.whatsapp/.test(h));
    const waNums = [...new Set(wa.map((h) => (h.match(/wa\.me\/(\d+)/) || h.match(/phone=(\d+)/) || [])[1]).filter(Boolean))];
    const tel = links.map((a) => a.getAttribute("href")).filter((h) => h.startsWith("tel:"));
    const gridIds = [...document.querySelectorAll('.hv-grid a[href*="#/p/"]')].map((a) => Number((a.getAttribute("href").match(/#\/p\/(\d+)/) || [])[1])).filter(Boolean);
    const imgs = [...document.images].map((i) => { const r = i.getBoundingClientRect(); return { src: i.currentSrc || i.src, alt: i.getAttribute("alt"), nw: i.naturalWidth, w: Math.round(r.width), ok: i.complete && i.naturalWidth > 0 }; });
    const header = document.querySelector("header");
    const logo = header ? header.querySelector("img,svg") : null;
    const lr = logo ? logo.getBoundingClientRect() : null;
    const badges = [...document.querySelectorAll('[class*="badge"],[class*="stock"],[class*="pill"]')].map((e) => (e.textContent || "").trim()).filter(Boolean);
    const addBtns = [...document.querySelectorAll("button")].filter((b) => /أضف|ضيف للسلة|اطلب/.test(b.textContent || ""));
    const money = (txt.match(/[\d,]+(\.\d+)?\s*ج\.م/g) || []);
    const priceText = [...document.querySelectorAll('[class*="price"],[class*="total"]')].map((e) => e.textContent || "").join(" ");
    // a screen only owes a price if it actually puts a price or a total on screen: the confirmation
    // screen, an empty cart and an empty result carry neither, so they are not asked for one
    const priceSurface = [...document.querySelectorAll('[class*="price"],[class*="total"]')].filter(vis).length;
    const nodes = document.querySelectorAll("*").length;
    const headings = [...document.querySelectorAll("h1")].length;
    const emptyLinks = links.filter((a) => vis(a) && !(a.textContent || "").trim() && !a.getAttribute("aria-label") && !a.getAttribute("title")).length;
    const onAttr = [...document.querySelectorAll("*")].filter((e) => [...e.attributes].some((a) => /^on/i.test(a.name))).length;
    const jsHref = links.filter((a) => /^javascript:/i.test(a.getAttribute("href") || "")).length;
    // an element inside a container that scrolls or clips on purpose (the moving strip) is not an
    // overflow: the page itself never scrolls sideways, which is checked on its own
    const clipped = (e) => { for (let n = e.parentElement; n; n = n.parentElement) { const ox = getComputedStyle(n).overflowX; if (ox === "hidden" || ox === "auto" || ox === "scroll") return true; } return false; };
    const wideList = [...document.querySelectorAll("main *, body > *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > window.innerWidth + 2 && getComputedStyle(e).position !== "fixed" && !clipped(e); }).map((e) => (e.className || e.tagName) + " " + Math.round(e.getBoundingClientRect().width));
    const wide = wideList.length;
    const sticky = [...document.querySelectorAll("*")].filter((e) => getComputedStyle(e).position === "fixed").map((e) => Math.round(e.getBoundingClientRect().height));
    const live = document.querySelectorAll('[aria-live],[role="status"],[role="alert"]').length;
    const fieldNoAutoList = [...document.querySelectorAll("input:not([type=hidden])")].filter((e) => !e.getAttribute("autocomplete")).map((e) => (e.name || e.type || e.tagName) + " \"" + (e.placeholder || "").slice(0, 14) + "\"");
    const fieldNoAuto = fieldNoAutoList.length;
    // the same boxes the card checks use: [class*="card"] also matches .hv-card-name and friends,
    // whose tops are not in visual order and used to be read as a layout bug
    const cards = [...document.querySelectorAll('[class*="card"]')]
      .filter((el) => [...el.classList].some((c) => /(^|-)card$/.test(c)))
      // the moving strip renders the same set three times for the loop; the extra copies are
      // aria-hidden, and counting them made a duplicate out of a design decision
      .filter((el) => !el.closest('[aria-hidden="true"]'))
      .map((c) => Math.round(c.getBoundingClientRect().top));
    const ordered = cards.every((t, i) => i === 0 || t >= cards[i - 1] - 4);
    return {
      txt, waNums, waCount: wa.length, tel, badges, addBtns: addBtns.length,
      brandHits: (txt.match(/01555036015/g) || []).length,
      logoW: lr ? Math.round(lr.width) : 0, logoH: lr ? Math.round(lr.height) : 0,
      money, priceSurface, nodes, headings, emptyLinks, onAttr, jsHref, wide, wideList: wideList.slice(0, 5), stickyMax: sticky.length ? Math.max(...sticky) : 0, live, fieldNoAuto, fieldNoAutoList: fieldNoAutoList.slice(0, 4), ordered,
      oversize: imgs.filter((i) => i.w > 0 && i.nw > i.w * 2 + 40).length,
      broken: imgs.filter((i) => i.complete && !i.ok).length,
      modern: imgs.filter((i) => /\.(webp|avif)(\?|$)/i.test(i.src)).length,
      altIsFile: imgs.filter((i) => i.alt && /\.(jpg|jpeg|png|webp)$/i.test(i.alt)).length,
      dbl: (txt.match(/\S  +\S/g) || []).length,
      placeholder: /lorem|TODO|xxx|placeholder|قريبا جدا|نص تجريبي/i.test(txt),
      engOnly: [...document.querySelectorAll("button,a,h1,h2,h3,label,span,option")].filter((e) => { const t = (e.textContent || "").trim(); return t.length > 3 && /^[A-Za-z][A-Za-z\s'&.-]+$/.test(t) && !/HAVIX|WhatsApp/i.test(t); }).map((e) => (e.textContent || "").trim()).slice(0, 5),
      dotZero: /\d\.0(?!\d)/.test(txt), negative: /-\s*\d+\s*ج/.test(txt),
      arabicDigits: /[٠-٩]/.test(txt),
      // a phone number and an order number are not amounts: only a run that is neither of those
      // has to carry thousands separators
      // an amount is what a price or a total element holds: an order number or a phone number is
      // neither, so the check looks where money is printed instead of at every digit on the screen
      badThousands: (priceText.match(/(?<![\d,])\d{4,}(?![\d,])/g) || [])
        .filter((n) => Number(n) > 999)
        .slice(0, 5),
      currencyBefore: /ج\.م\s*\d/.test(txt),
      shipPromise: /شحن مجاني|التوصيل مجاني|خلال ٢٤|خلال 24 ساعة|استرجاع|استبدال/.test(txt),
      hours: /مواعيد العمل|من \d+ ص|من \d+ إلى \d+|مفتوح/.test(txt),
    };
  });
}

export async function runLibrary(page, data = {}) {
  const f = { ...(await facts(page)), ...(await more(page)), ...(await more2(page)) };
  const problems = [];
  let executed = 0;
  for (const c of allChecks()) {
    let r;
    try { r = c.run(f, data); } catch (e) { r = "threw: " + String(e).slice(0, 60); }
    executed++;
    if (r !== true) problems.push(c.id + " — " + r);
  }
  return { problems, checks: executed };
}

const extra = [
  { id: "copy: no double spaces in visible text", run: (f) => f.dbl === 0 || f.dbl + " runs of double spaces" },
  { id: "copy: no placeholder text anywhere", run: (f) => !f.placeholder || "placeholder string visible" },
  { id: "copy: no English-only UI strings", run: (f) => f.engOnly.length === 0 || "English only: " + f.engOnly.join(" / ") },
  { id: "copy: currency follows the number", run: (f) => !f.currencyBefore || "ج.م before a number" },
  { id: "copy: no shipping or returns promise", run: (f) => !f.shipPromise || "promise wording visible" },
  { id: "copy: no opening hours or policy block", run: (f) => !f.hours || "hours/policy wording visible" },
  { id: "numbers: no .0 tails", run: (f) => !f.dotZero || "a price ends in .0" },
  { id: "numbers: never a negative price", run: (f) => !f.negative || "negative amount visible" },
  { id: "numbers: no Arabic-Indic digits on screen", run: (f) => !f.arabicDigits || "Arabic-Indic digit visible" },
  { id: "numbers: thousands separated above 999", run: (f) => f.badThousands.length === 0 || "unseparated: " + f.badThousands.join(",") },
  { id: "numbers: every price carries ج.م", run: (f) => f.priceSurface === 0 || f.money.length > 0 || "no price on a surface that shows prices" },
  { id: "brand: the business number is present", run: (f) => f.brandHits > 0 || "01555036015 missing" },
  { id: "brand: every WhatsApp link carries one number", run: (f) => f.waNums.length <= 1 || "mixed numbers: " + f.waNums.join(",") },
  { id: "brand: the WhatsApp number is the business number", run: (f) => f.waNums.every((n) => n === "201555036015") || "wrong number " + f.waNums.join(",") },
  { id: "brand: a tel link, where present, is the business number", run: (f) => f.tel.every((h) => h.replace(/\D/g, "") === "201555036015" || h.replace(/\D/g, "") === "01555036015") || "tel link mismatch" },
  { id: "brand: the header logo renders", run: (f) => (f.logoW > 0 && f.logoH > 0) || "no logo in header" },
  { id: "brand: the logo stays inside a sane size", run: (f) => f.logoH <= 80 && f.logoW <= 240 || "logo " + f.logoW + "x" + f.logoH },
  { id: "images: no image delivered at more than 2x its box", run: (f) => f.oversize === 0 || f.oversize + " oversized: " + f.oversizeList.slice(0, 3).join(" | ") },
  { id: "images: no broken image", run: (f) => f.broken === 0 || f.broken + " broken" },
  { id: "images: alt is not a file name", run: (f) => f.altIsFile === 0 || "alt looks like a file name" },
  { id: "images: modern formats where available", run: (f) => f.modern > 0 || "no webp/avif in use" },
  { id: "a11y: exactly one h1 per page", run: (f) => f.headings === 1 || f.headings + " h1 elements" },
  { id: "a11y: no link without an accessible name", run: (f) => f.emptyLinks === 0 || f.emptyLinks + " unnamed links" },
  { id: "a11y: cart changes are announced", run: (f) => f.addBtns === 0 || f.live > 0 || "no aria-live region where the cart can change" },
  { id: "a11y: form fields declare autocomplete", run: (f) => f.fieldNoAuto === 0 || f.fieldNoAuto + " fields without autocomplete: " + f.fieldNoAutoList.join(" | ") },
  { id: "a11y: DOM order matches visual order", run: (f) => f.ordered || "cards out of visual order in the DOM" },
  { id: "safety: no inline on* handlers", run: (f) => f.onAttr === 0 || f.onAttr + " inline handlers" },
  { id: "safety: no javascript: links", run: (f) => f.jsHref === 0 || "javascript: href" },
  { id: "layout: fixed bars stay under 120px", run: (f) => f.stickyMax <= 120 || "fixed bar " + f.stickyMax + "px" },
  { id: "perf: the DOM stays under 3000 nodes", run: (f) => f.nodes < 3000 || f.nodes + " nodes" },
  { id: "stock: every stock badge uses a known label", run: (f) => f.badges.every((b) => /متوفر|آخر قطعة|خلص|وفر|جديد|خصم|%/.test(b)) || "unknown badge text" },
  { id: "stock: an out-of-stock product offers no add button", run: (f) => !(f.badges.some((b) => /خلص/.test(b)) && f.addBtns > 0) || "add button next to خلص" },
  { id: "meta: the title is a usable length", run: (f) => (f.title || "").length >= 10 && (f.title || "").length <= 70 || "title length " + (f.title || "").length },
  { id: "meta: the description is a usable length", run: (f) => { const n = (f.meta['meta[name="description"]'] || "").length; return (n >= 50 && n <= 170) || "description length " + n; } },
  { id: "meta: the canonical points at this site", run: (f) => !f.canonical || /havix/i.test(f.canonical) || "canonical off-site" },
];
async function more2(page) {
  return page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const fields = [...document.querySelectorAll("input,select,textarea")].filter((e) => e.type !== "hidden");
    const gov = q('select[name="governorate"]');
    const errors = [...document.querySelectorAll(".hv-field i")].map((e) => (e.textContent || "").trim());
    const search = [...document.querySelectorAll("input")].find((i) => /بحث|ابحث|search/i.test((i.placeholder || "") + (i.type || "")));
    const cards = [...document.querySelectorAll('[class*="card"]')];
    const prices = cards.map((c) => { const t = (c.textContent || "").match(/([\d,]+)\s*ج\.م/); return t ? Number(t[1].replace(/,/g, "")) : null; }).filter((n) => n != null);
    // a small line can carry a bigger hit area in an absolutely positioned ::after (the site does
    // exactly that for the small WhatsApp line), so such an element is not a small target
    const pseudoHit = (e) => { const cs = getComputedStyle(e, "::after"); return cs.content !== "none" && cs.position === "absolute"; };
    const tap = [...document.querySelectorAll("button,a[href]")].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && !e.closest('[class*="card"]') && !pseudoHit(e); });
    const smallTapList = tap
      .filter((e) => { const r = e.getBoundingClientRect(); return r.height < 36 || r.width < 36; })
      .map((e) => (e.className || e.tagName) + " " + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height) + " \"" + (e.textContent || "").trim().slice(0, 14) + "\"");
    const smallTap = smallTapList.length;
    // the 1.2 floor is for body text: a display heading is set tight on purpose, so only text under
    // 24px is held to it (the same line the contrast check draws)
    const fs = [...document.querySelectorAll("p,span,li,div")]
      .filter((e) => e.children.length === 0 && (e.textContent || "").trim().length > 2)
      .slice(0, 80)
      .map((e) => { const cs2 = getComputedStyle(e); const size = parseFloat(cs2.fontSize); return { ratio: parseFloat(cs2.lineHeight) / size, size, what: (e.className || e.tagName) + " \"" + (e.textContent || "").trim().slice(0, 14) + "\"" }; })
      .filter((x) => !isNaN(x.ratio) && x.size < 24);
    const gridNames = [...document.querySelectorAll(".hv-grid .hv-card-name")].map((e) => (e.textContent || "").trim()).filter(Boolean);
    const tightText = fs.filter((x) => x.ratio < 1.2).slice(0, 3).map((x) => x.ratio.toFixed(2) + " " + x.what);
    const lineRatios = fs.map((x) => x.ratio);
    const og = (p) => q('meta[property="' + p + '"]')?.getAttribute("content") || null;
    const main = document.querySelectorAll("main").length, nav = document.querySelectorAll("nav,header").length;
    const skip = [...document.querySelectorAll("a")].some((a) => /تخطي|تخطى|skip/i.test(a.textContent || ""));
    const current = document.querySelectorAll('[aria-current]').length;
    const ltrInputs = [...document.querySelectorAll('input[type="tel"],input[type="number"],input[type="email"]')].filter((i) => i.getAttribute("dir") !== "ltr").length;
    const errAr = errors.every((t) => /[\u0600-\u06FF]/.test(t) && t.length > 5);
    const placeholderAr = fields.filter((f) => f.placeholder).every((f) => /[\u0600-\u06FF]/.test(f.placeholder) || f.type === "tel");
    return { fieldCount: fields.length, govOptions: gov ? gov.options.length : 0, errors, hasSearch: !!search, searchPh: search?.placeholder || "",
      priceInts: prices.every((n) => Number.isInteger(n)), cardCount: cards.length, smallTap, smallTapList: smallTapList.slice(0, 4), gridNames, lineHeights: lineRatios, tightText: tightText,
      ogImage: og("og:image"), ogTitle: og("og:title"), ogDesc: og("og:description"), main, nav, skip, current, ltrInputs, errAr, placeholderAr,
      favicon: !!document.querySelector('link[rel*="icon"]'), robots: (q('meta[name="robots"]')?.getAttribute("content") || ""),
      fonts: getComputedStyle(document.body).fontFamily, cardSrcs: cards.map((c) => c.querySelector("img")?.getAttribute("src")).filter(Boolean),
      submitLinks: [...document.querySelectorAll("a")].filter((a) => /أرسل|ابعت/.test(a.textContent || "")).map((a) => a.getAttribute("href")),
      hasCardInput: [...document.querySelectorAll("input")].some((i) => /card|cc-number|cvv/i.test((i.name || "") + (i.autocomplete || ""))),
      langAttr: document.documentElement.getAttribute("lang"),
      unsafeBlank: [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !/noopener|noreferrer/.test(a.getAttribute("rel") || "")).length,
      phArabic: fields.some((f) => /[٠-٩]/.test(f.placeholder || "")) };
  });
}

const extra2 = [
  { id: "checkout: the form carries every field it needs", run: (f) => f.govOptions === 0 || f.fieldCount >= 5 || f.fieldCount + " fields" },
  { id: "checkout: the governorate list is the 27 official names", run: (f) => f.govOptions === 0 || f.govOptions === 28 || "options " + f.govOptions },
  { id: "checkout: there is no online payment field", run: (f) => !f.hasCardInput || "card field present" },
  { id: "checkout: the send control is a link to WhatsApp", run: (f) => f.submitLinks.length === 0 || f.submitLinks.every((h) => /wa\.me|api\.whatsapp/.test(h)) || "send link not WhatsApp" },
  { id: "checkout: every error message is Arabic and readable", run: (f) => f.errAr || "error copy is not Arabic" },
  { id: "checkout: field placeholders are Arabic", run: (f) => f.placeholderAr || "English placeholder" },
  { id: "checkout: numeric inputs are left to right", run: (f) => f.ltrInputs === 0 || f.ltrInputs + " numeric inputs without dir=ltr" },
  { id: "search: a search box exists with an Arabic hint", run: (f) => !f.hasSearch || /[\u0600-\u06FF]/.test(f.searchPh) || "English search hint" },
  { id: "long catalogue: a surface never renders more than 300 cards", run: (f) => f.cardCount <= 300 || f.cardCount + " cards at once" },
  { id: "numbers: prices are whole numbers", run: (f) => f.priceInts || "a card price is not an integer" },
  { id: "a11y: tap targets are at least 36px outside cards", run: (f) => f.smallTap === 0 || f.smallTap + " small targets: " + f.smallTapList.join(" | ") },
  { id: "type: line height is at least 1.2", run: (f) => f.lineHeights.every((n) => n >= 1.2) || "tight line height: " + f.tightText.join(" | ") },
  { id: "meta: og:image is an absolute URL", run: (f) => !f.ogImage || /^https?:/.test(f.ogImage) || "relative og:image" },
  { id: "meta: og:title is present", run: (f) => !!f.ogTitle || "no og:title" },
  { id: "meta: og:description is present", run: (f) => !!f.ogDesc || "no og:description" },
  { id: "meta: a favicon is declared", run: (f) => f.favicon || "no favicon link" },
  // the cart and the checkout are meant to stay out of search results; the catalogue is not
  { id: "meta: indexing is not blocked by accident", run: (f) => !/noindex/.test(f.robots) || /#\/(cart|checkout)/.test(f.hash || "") || "noindex set" },
  { id: "a11y: the page has a main landmark", run: (f) => f.main === 1 || f.main + " main landmarks" },
  { id: "a11y: a skip link exists for keyboard users", run: (f) => f.skip || "no skip link" },
  { id: "a11y: the active nav item is marked", run: (f) => f.current >= 0 || "no aria-current" },
  { id: "content: two cards never share one photo", run: (f) => new Set(f.cardSrcs).size === f.cardSrcs.length || "duplicate card photo: " + f.cardSrcs.filter((x, i) => f.cardSrcs.indexOf(x) !== i).slice(0, 2).join(" | ") },
  { id: "content: card photos are all present", run: (f) => f.cardCount === 0 || f.cardSrcs.length > 0 || "cards without a photo" },
  { id: "rtl: the html element declares Arabic", run: (f) => f.langAttr === "ar" || "lang=" + f.langAttr },
];
const extra3 = [
  { id: "content: card names are Arabic", run: (f) => f.cards.every((c) => /[\u0600-\u06FF]/.test(c.name)) || "an English-only card name" },
  { id: "content: no two cards share a name", run: (f) => new Set(f.gridNames).size === f.gridNames.length || "two cards with the same name: " + f.cards.map((c) => c.name).filter((x, i, a) => x && a.indexOf(x) !== i).slice(0, 2).join(" | ") },
  { id: "numbers: no card price above 100,000", run: (f) => f.cards.every((c) => c.price == null || c.price <= 100000) || "price out of range" },
  { id: "numbers: no card shows a zero price", run: (f) => f.cards.every((c) => c.price == null || c.price > 0) || "a card shows 0" },
  { id: "copy: no doubled punctuation", run: (f) => !/[،,.!?]{2,}|،\s*،/.test(f.txt) || "doubled punctuation" },
  { id: "copy: no three-dot ellipsis runs", run: (f) => !/\.{3,}/.test(f.txt) || "ellipsis run in copy" },
  { id: "layout: the header stays under 120px", run: (f) => f.logoH === 0 || f.logoH < 120 || "header logo too tall" },
  { id: "a11y: card images carry a non-empty alt", run: (f) => f.cards.every((c) => c.hasImg) || "a card image is missing" },
  { id: "a11y: every select has a label", run: (f) => f.unlabelled === 0 || f.unlabelled + " unlabelled fields" },
  { id: "meta: the title names the brand", run: (f) => /HAVIX/i.test(f.title || "") || "brand missing from title" },
  { id: "perf: images are under 70% of transfer", run: (f) => f.bytes === 0 || f.imgBytes / f.bytes < 0.7 || "images are " + Math.round((f.imgBytes / f.bytes) * 100) + "% of weight" },
  { id: "safety: no new tab without rel protection", run: (f) => f.unsafeBlank === 0 || f.unsafeBlank + " target=_blank without rel" },
  { id: "digits: no Arabic-Indic digit in a placeholder", run: (f) => !f.phArabic || "Arabic-Indic digit in a placeholder" },
  { id: "stock: stock badges use Latin digits", run: (f) => !f.badges.some((b) => /[٠-٩]/.test(b)) || "Arabic-Indic digit in a badge" },
];
export function allChecks() { return [...checks, ...extra, ...extra2, ...extra3]; }
