// The generated page must be built from the catalogue, never written by hand.
// This fails if the HTML in dist/index.html and products.json disagree: a product that exists
// in the data but not in the shell, a price that is not the one in the data, a stale copy.
import fs from "node:fs";
import path from "node:path";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const num = (n) => Number(n).toLocaleString("en-US");

export function checkShell(root = "dist") {
  const problems = [];
  let checks = 0;
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const data = JSON.parse(fs.readFileSync(path.join(root, "products.json"), "utf8"));
  const first = data.products.slice(0, 24);
  checks++;
  if (!/window\.__HV_CATALOG__=/.test(html)) problems.push("shell: the catalogue is not inlined in the page");
  checks++;
  const missing = first.filter((p) => !html.includes(esc(p.name)));
  if (missing.length) problems.push("shell: products in the data but not in the generated page — " + missing.map((p) => p.name).join(", "));
  checks++;
  const priced = first.filter((p) => typeof p.price === "number" && !html.includes(num(p.offer != null ? p.offer : p.price)));
  if (priced.length) problems.push("shell: price in the page does not match the data — " + priced.map((p) => p.name).join(", "));
  checks++;
  if (!new RegExp(`<b>${data.products.length}</b>`).test(html)) problems.push("shell: the product count in the hero is not the catalogue count (" + data.products.length + ")");
  checks++;
  const cats = new Set(data.products.map((p) => p.cat)).size;
  if (!new RegExp(`<b>${cats}</b>`).test(html)) problems.push("shell: the category count in the hero is not the catalogue count (" + cats + ")");
  return { problems, checks };
}
