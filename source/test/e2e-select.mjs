// Run: node test/e2e-select.mjs   (needs puppeteer-core + Chrome; override with PUPPETEER_CORE and CHROME)
// Loads every page that has a <select> and checks computed colours of the select and its options.
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const puppeteer = (await import(process.env.PUPPETEER_CORE || "/tmp/rb/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js")).default;
const root = process.env.SITE_ROOT || "/tmp/havix";
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
  let f = path.join(root, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, "index.html");
  r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" }[path.extname(f)] || "application/octet-stream");
  r.end(fs.readFileSync(f));
}).listen(8095);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lum = (c) => { const [r, g, b] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const b = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let fail = 0; const rows = [];
async function check(page, label) {
  const res = await page.evaluate(() => [...document.querySelectorAll("select")].map((s) => {
    let temp = null; if (!s.options.length) { temp = document.createElement("option"); temp.textContent = "x"; s.append(temp); } /* admin fills some lists after sign-in */ const o = [...s.options]; const sel = o.find((x) => x.selected) || o[0];
    const cs = getComputedStyle(s);
    const pick = (el) => { const c = getComputedStyle(el); return { color: c.color, bg: c.backgroundColor }; };
    // transparent select backgrounds sit on the page; resolve to the nearest opaque ancestor
    let bgEl = s, selBg = cs.backgroundColor; const alpha = (c) => { const m = c.match(/[\d.]+/g).map(Number); return m.length > 3 ? m[3] : 1; }; while (alpha(selBg) < 0.9 && bgEl.parentElement) { bgEl = bgEl.parentElement; selBg = getComputedStyle(bgEl).backgroundColor; }
    const out = { id: s.id || s.getAttribute("aria-label") || s.closest("label")?.innerText.trim().slice(0, 20) || "select", scheme: cs.colorScheme, field: { color: cs.color, bg: selBg }, option: pick(o[0]), n: o.length - (temp ? 1 : 0), emptyUntilLogin: !!temp }; if (temp) temp.remove(); return out;
  }));
  for (const r of res) {
    const fieldRatio = ratio(r.field.color, r.field.bg), optRatio = ratio(r.option.color, r.option.bg);
    const ok = r.scheme.includes("dark") && fieldRatio >= 7 && optRatio >= 7;
    if (!ok) fail++;
    rows.push(`${ok ? "PASS" : "FAIL"} ${label} | ${r.id} | options ${r.n}${r.emptyUntilLogin ? " (filled after sign-in)" : ""} | field ${fieldRatio.toFixed(1)}:1 | option ${optRatio.toFixed(1)}:1 | scheme ${r.scheme}`);
  }
  if (!res.length) { fail++; rows.push(`FAIL ${label}: no select found`); }
}
for (const [name, vp] of [["mobile", { width: 390, height: 844, isMobile: true, hasTouch: true }], ["desktop", { width: 1280, height: 900 }]]) {
  const pg = await b.newPage(); await pg.setViewport(vp);
  await pg.goto("http://localhost:8095/", { waitUntil: "networkidle2" });
  await pg.waitForSelector(".hv-select select"); await check(pg, `storefront home/catalog (${name})`);
  await (await pg.$$(".hv-grid .hv-add"))[0].click(); await sleep(300);
  await pg.evaluate(() => { location.hash = "#/checkout"; }); await sleep(800); await check(pg, `storefront checkout (${name})`);
  await pg.goto("http://localhost:8095/admin.html", { waitUntil: "networkidle2" }); await check(pg, `admin (${name})`);
  await pg.close();
}
await b.close(); srv.close();
console.log(rows.join("\n")); console.log(fail ? `${fail} FAILED` : "all selects readable"); process.exit(fail ? 1 : 0);
