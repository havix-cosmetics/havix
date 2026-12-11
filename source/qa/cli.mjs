#!/usr/bin/env node
// Entry point. Two modes:
//   node qa/cli.mjs props            -- the quantified properties and the differential model check
//   node qa/cli.mjs walk --seed 7    -- the browser walk over the state graph
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.mjs";
import { runProperties } from "./src/properties.mjs";
import { checkShell } from "./src/invariants/shell.mjs";
import { checkSheet } from "./src/invariants/sheet.mjs";
import { checkEndpoint } from "./src/invariants/endpoint.mjs";
import { checkOrder } from "./src/invariants/order.mjs";
import { checkForm } from "./src/invariants/form.mjs";
import { runFocus, id as focusId } from "./src/invariants/focus.mjs";
import { runBatching } from "./src/invariants/batching.mjs";
import { resolve, best, cartTotal } from "./src/model.mjs";

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith("--")) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : true]);
  return acc;
}, []));
const mode = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "props";
const seed = Number(args.seed || config.seed);
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = mulberry32(seed * 7919 + 13);

if (mode === "sheet") {
  const r = checkSheet(process.env.SHEET_SCRIPT || "../scripts/sheet-appsscript.gs");
  console.log(JSON.stringify({ checks: r.checks, problems: r.problems }));
  process.exit(r.problems.length ? 1 : 0);
}
if (mode === "form") {
  const r = checkForm();
  console.log(JSON.stringify({ checks: r.checks, problems: r.problems }));
  process.exit(r.problems.length ? 1 : 0);
}
if (mode === "order") {
  const r = await checkOrder();
  console.log(JSON.stringify({ checks: r.checks, problems: r.problems }));
  process.exit(r.problems.length ? 1 : 0);
}
if (mode === "endpoint") {
  const r = checkEndpoint();
  console.log(JSON.stringify({ checks: r.checks, problems: r.problems }));
  process.exit(r.problems.length ? 1 : 0);
}
if (mode === "shell") {
  const r = checkShell(process.env.SHELL_ROOT || "../dist");
  console.log(JSON.stringify({ checks: r.checks, problems: r.problems }));
  process.exit(r.problems.length ? 1 : 0);
}
if (mode === "props") {
  const props = runProperties(rnd);
  // differential: the reference model against the site's own pricing module over generated input
  const site = await import("../public/pricing.js");
  const lines = [];
  for (let i = 0; i < 300; i++) {
    const type = rnd() < 0.5 ? "percent" : "fixed";
    const value = [0, 1, 2, 5, 10, 25, 50, 90, 91, 100, 200, 400, 1000][Math.floor(rnd() * 13)];
    lines.push({ id: "l" + i, active: true, scope: "all", type, value });
  }
  const prices = [0, 1, 2, 9, 10, 11, 100, 399, 400, 401, 999, 1000, 1600];
  let diffs = [], runs = 0;
  for (const p of prices) for (const l of lines) {
    runs++;
    const product = { id: 1, name: "x", price: p };
    const siteOut = site.resolveProducts([product], [l])[0];
    const want = best(p, [l]);
    const got = siteOut.offer == null ? (p > 0 ? p : null) : siteOut.offer;
    const expect = want == null ? (p > 0 ? p : null) : want;
    if (got !== expect) diffs.push({ price: p, line: { type: l.type, value: l.value }, site: got, model: expect });
  }
  props.push({ name: "differential: the site agrees with the reference model", runs, counterexample: diffs[0] || null });
  const out = { seed, mode, properties: props };
  const dir = path.join(config.artifacts, "props");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "seed-" + seed + ".json"), JSON.stringify(out, null, 1));
  const bad = props.filter((p) => p.counterexample);
  console.log(JSON.stringify({ seed, properties: props.length, runs: props.reduce((s, p) => s + p.runs, 0), counterexamples: bad.length }));
  for (const b of bad) console.log("COUNTEREXAMPLE", b.name, JSON.stringify(b.counterexample));
  process.exit(0);
}

// walk mode
const { default: puppeteer } = await import("/tmp/rb/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js");
const { Explorer } = await import("./src/explorer.mjs");
const { Mutator } = await import("./src/mutator.mjs");
const { shrink } = await import("./src/shrinker.mjs");
const { buildActions } = await import("./src/actions.mjs");
const { runAll } = await import("./src/invariants/index.mjs");
const { makeCollector } = await import("./src/invariants/console.mjs");
const { openRun, summarise } = await import("./src/reporter.mjs");
const { pick, LONG_TEXT } = await import("./src/fuzzer.mjs");
const http = await import("node:http");
const fsp = await import("node:fs/promises");

const steps = Number(args.steps || config.stepsPerWorker);
const port = Number(args.port || 8700);
const started = Date.now();
const root = process.env.QA_ROOT || "/tmp/havix";
const real = JSON.parse(fs.readFileSync(path.join(root, "products.json"), "utf8"));
const plain = (() => { const d = structuredClone(real); delete d.campaign; delete d.offers; d.campaigns = []; d.products = d.products.map((p) => { const n = { ...p }; delete n.offer; delete n.offerBy; delete n.offerCampaign; delete n.handOffer; return n; }); return d; })();
const promo = (() => { const d = structuredClone(plain); d.campaigns = [{ id: "q1", active: true, title: "عرض", scope: "all", type: "percent", value: 10, schedule: { on: true, to: "2027-06-01T00:00" } }]; d.products = d.products.map((p) => p.price == null ? p : { ...p, offer: Math.round(p.price * 0.9), offerBy: "campaign", offerCampaign: "q1" }); return d; })();
let served = JSON.stringify(plain);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
  // The walk has no order endpoint behind it (the real one writes to the owner's sheet), so it
  // answers the way a confirmed order answers. Without that the confirmation state is unreachable
  // and every check on it reports a failure that says nothing about the page.
  if (p === "/api/order") {
    r.setHeader("content-type", "application/json");
    return r.end(JSON.stringify({ ok: true, orderNo: 5001 }));
  }
  if (p === "/products.json") { r.setHeader("content-type", "application/json"); r.setHeader("cache-control", "no-store"); return r.end(served); }
  let f = path.join(root, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, "index.html");
  r.setHeader("content-type", TYPES[path.extname(f)] || "application/octet-stream"); r.end(fs.readFileSync(f));
}).listen(port);

const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", protocolTimeout: 120000, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
let page = await browser.newPage();
// nothing off-site is loaded during a walk: the order links point at WhatsApp, and following
// them stalls the page on a network this sandbox does not have
const guardNet = async (p) => {
  try {
    await p.setRequestInterception(true);
    p.on("request", (r) => { try { const u = r.url(); (u.startsWith("http://localhost") || u.startsWith("data:") || u.startsWith("blob:")) ? r.continue() : r.abort(); } catch {} });
  } catch {}
};
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await guardNet(page);
const guard = makeCollector(page);
const base = "http://localhost:" + port;
await page.goto(base + "/", { waitUntil: "networkidle2" });
// The weight of a screen is measured from its own navigation, so the mark has to exist before the
// first action: otherwise the first read has no mark yet and charges the first screen's load to a
// later screen. The first screen keeps 0, which counts its own initial load.
await page.evaluate(() => {
  window.__hvNavAt = 0;
  const mark = () => { window.__hvNavAt = performance.now(); };
  window.addEventListener("hashchange", mark);
  window.addEventListener("popstate", mark);
});
await new Promise((r) => setTimeout(r, 800));
const ctx = {
  page, searchSel: 'input[type="search"], .hv-search input',
  wait: (ms) => new Promise((r) => setTimeout(r, ms)),
  hash: async (h) => { await page.evaluate((h) => { location.hash = h; }, h); await new Promise((r) => setTimeout(r, 120)); },
  fill: async (sel, t) => { await page.evaluate((s, t) => { const el = document.querySelector(s); if (!el) return; const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, "value").set.call(el, t); el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }, sel, t); await new Promise((r) => setTimeout(r, 100)); },
  click: async (sel) => { await page.evaluate((s) => { const el = document.querySelector(s); if (el) el.click(); }, sel); await new Promise((r) => setTimeout(r, 120)); },
};
const cats = [...new Set(plain.products.map((p) => p.cat))];
const names = new Set(plain.products.map((p) => p.name));
const idset = new Set(plain.products.map((p) => p.id));
const shown = (id) => { const p = plain.products.find((x) => x.id === id); if (!p) return null; return p.offer != null ? p.offer : p.price; };
const dataForChecks = { names, ids: idset, shown };
const ids = plain.products.map((p) => p.id);
const actions = buildActions({ cats, ids, rnd, pick: (r, l) => l[Math.floor(r() * l.length)], numberShapes: null, LONG_TEXT });
const explorer = new Explorer(rnd);
const mutator = new Mutator(rnd);
const run = openRun({ dir: config.artifacts, seed });
let stepsDone = 0, assertions = 0, corrected = 0;
const failures = [];
const suspects = [];
const probeProblems = [];
let seq = [];
for (let i = 0; i < steps; i++) {
  guard.reset();
  const { a, v } = explorer.choose(actions);
  a.visits++;
  seq.push(a.name + "|" + (v == null ? "" : String(v).slice(0, 12)));
  let thrown = null;
  try { await a.fn(ctx, v); } catch (e) { thrown = String(e).slice(0, 120); }
  await page.evaluate(async () => { let last = -1, stable = 0; for (let k = 0; k < 6; k++) { await new Promise((r) => requestAnimationFrame(r)); const n = document.body.innerText.length; if (n === last) { if (++stable >= 1) break; } else { stable = 0; last = n; } } }).catch(() => {});
  await page.evaluate(async () => { const run = document.getAnimations().filter((x) => x.playState === "running"); await Promise.race([Promise.all(run.map((x) => x.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 250))]); }).catch(() => {});
  // an action can leave the page on WhatsApp (every order link is target=_blank or a wa.me
  // navigation); the frame is gone after that, so come back before judging anything
  try {
    const here = page.url();
    if (!here.startsWith(base)) await page.goto(base + "/#/", { waitUntil: "load" });
  } catch { try { await page.goto(base + "/#/", { waitUntil: "load" }); } catch {} }
  let res;
  try { res = await runAll(page, guard, dataForChecks); }
  catch (e) { res = { problems: ["page lost during checks: " + String(e).slice(0, 60)], checks: 0 }; }
  if (thrown) res.problems.unshift("action threw: " + thrown);
  stepsDone++; assertions += res.checks; corrected += res.corrected;
  if (res.suspects && res.suspects.length) suspects.push(...res.suspects);
  // a dead page is a harness problem, not a site problem: replace it and carry on
  let sig = "unknown|unknown|unknown";
  try {
    sig = (await page.evaluate(() => location.hash)).replace(/\/p\/\d+/, "/p/:id") + "|" + (await page.evaluate(() => document.querySelectorAll(".hv-cart-line").length ? "cart:full" : "cart:empty")) + "|" + (await page.evaluate(() => !!document.querySelector(".hv-campaign") ? "campaign" : "plain"));
  } catch {
    try { await page.close(); } catch {}
    page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.goto(base + "/#/", { waitUntil: "load" });
  }
  const isNew = explorer.recordState(sig);
  explorer.recordEdge(a.name, v, sig);
  if (isNew || res.problems.length) mutator.add(seq);
  if (res.problems.length) {
    explorer.noteFailure(a.name);
    const shot = await run.shot(page, "fail-" + stepsDone + ".png");
    failures.push({ step: stepsDone, seed, action: a.name, value: v, problems: res.problems.slice(0, 4), seq: seq.slice(-6), shot });
    // a run does not stop at the first pile of failures: every failure is recorded and the walk
    // carries on, so one noisy screen cannot hide the rest of the graph
    if (failures.length >= 200) break;
  }
  if (seq.length > 40) seq = seq.slice(-20);
  if (mutator.corpus.length && rnd() < 0.12) {
    const m = mutator.mutate();
    for (const k of (m ? m.seq.slice(0, 3) : [])) {
      const [nm, val] = k.split("|");
      const act = actions.find((x) => x.name === nm); if (!act) continue;
      guard.reset();
      try { await act.fn(ctx, val || null); } catch (e) {}
      const r2 = await runAll(page, guard);
      stepsDone++; assertions += r2.checks;
      if (r2.problems.length) failures.push({ step: stepsDone, seed, action: "mutated:" + m.op + ":" + nm, value: val, problems: r2.problems.slice(0, 3), seq: m.seq, shot: null });
    }
  }
}
// probes: they drive the page themselves (a second tab, a popup), so they get their own
// browser once the walk is done instead of sharing the walking page
try {
  const pb = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", protocolTimeout: 120000, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const pp = await pb.newPage();
  await pp.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  try {
    const bt = await runBatching(pp, base, plain);
    assertions += bt.checks; failures.length === 0 && bt.problems.length && failures.push({ step: stepsDone + 1, seed, action: "batching", value: null, problems: bt.problems.slice(0, 4), seq: "", shot: null });
    if (bt.problems.length) probeProblems.push(...bt.problems);
  } catch (e) { probeProblems.push("batching: probe could not run — " + String(e).slice(0, 60)); }
  try {
    const fo = await runFocus(pp, base, plain.products[0].id);
    assertions += 4;
    if (!fo.ok) probeProblems.push(focusId + " — focus went to " + (fo.empty === "name" ? fo.phone : fo.empty));
    if (!fo.confirm.has) probeProblems.push("confirmation: the state renders with a heading and a box — missing");
    else { if (!fo.confirm.clear) probeProblems.push("confirmation: the heading is fully visible below the header"); if (!fo.confirm.inside) probeProblems.push("confirmation: no action crosses the container border"); if (!fo.confirm.ordered) probeProblems.push("confirmation: the actions keep their order"); }
  } catch (e) { probeProblems.push(focusId + " — threw: " + String(e).slice(0, 50)); }
  await pb.close();
} catch (e) { probeProblems.push("probes could not run: " + String(e).slice(0, 60)); }
if (probeProblems.length) failures.push({ step: stepsDone + 1, seed, action: "probes", value: null, problems: probeProblems.slice(0, 6), seq: "", shot: null });
const summary = summarise({ seed, steps: stepsDone, assertions, coverage: explorer.coverage(), properties: [], failures, corrected, ms: Date.now() - started });
run.write("summary.json", summary);
run.write("failures.json", failures);
run.write("suspects.json", suspects);
run.write("graph.json", explorer.toJSON());
run.write("corpus.json", mutator.toJSON());
console.log(JSON.stringify(summary));
for (const f of failures.slice(0, 6)) console.log("FAIL", f.step, f.action, "|", f.problems.slice(0, 2).join(" ;; "), "|", f.seq.join(" > "));
await browser.close(); srv.close();
