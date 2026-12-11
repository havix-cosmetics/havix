// The site must not be able to claim an order landed when it did not.
// Two things are checked on the shipped function: it only answers ok when the sheet gave an
// order number back, and the configured endpoint (env or the committed json) is a web app URL.
import fs from "node:fs";
import path from "node:path";

export function checkEndpoint(file = "../api/order.js", jsonFile = "../api/order-endpoint.json") {
  const problems = [];
  let checks = 0;
  const src = fs.readFileSync(path.resolve(file), "utf8");

  checks++;
  const okLines = src.split("\n").filter((l) => /ok:\s*true/.test(l));
  if (!okLines.length) problems.push("endpoint: never answers ok");
  checks++;
  if (!okLines.every((l) => /orderNo/.test(l))) problems.push("endpoint: answers ok without an order number");
  checks++;
  if (/ok:\s*true[^\n]*orderNo:\s*[`"']?\d/.test(src)) problems.push("endpoint: invents the order number itself instead of taking the sheet's");
  checks++;
  if (!/ORDER_ENDPOINT|order-endpoint\.json/.test(src)) problems.push("endpoint: has no configurable sheet URL");

  let url = "";
  try {
    url = JSON.parse(fs.readFileSync(path.resolve(jsonFile), "utf8")).url || "";
  } catch {
    problems.push("endpoint: api/order-endpoint.json is missing or not json");
  }
  checks++;
  if (url && !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(url)) {
    problems.push("endpoint: the saved url is not an /exec web app url — " + url);
  }
  return { checks, problems, configured: Boolean(url) };
}
