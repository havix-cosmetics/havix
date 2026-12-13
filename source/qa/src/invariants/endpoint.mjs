// The order function must not be able to claim an order landed when it did not, and neither the
// sheet url nor the shared secret may sit in the public repo: both come from the environment.
import fs from "node:fs";
import path from "node:path";

const SECRET_SHAPE = /hvx_[0-9a-f]{16,}/;

export function checkEndpoint(file = "../api/order.js") {
  const problems = [];
  let checks = 0;
  const src = fs.readFileSync(path.resolve(file), "utf8");

  checks++;
  const okLines = src.split("\n").filter((l) => /ok:\s*true/.test(l));
  // the warm answer is the one ok that carries no order: it reports the endpoint, it does not
  // claim an order landed, and every answer that does claim one must carry the sheet's number
  const orderLines = okLines.filter((l) => !/warm:\s*true/.test(l));
  if (!orderLines.length) problems.push("endpoint: never answers ok");
  checks++;
  if (!orderLines.every((l) => /orderNo/.test(l))) problems.push("endpoint: answers ok without an order number");
  checks++;
  if (/ok:\s*true[^\n]*orderNo:\s*[`"']?\d/.test(src)) problems.push("endpoint: invents the order number itself instead of taking the sheet's");

  checks++;
  if (!/process\.env\.ORDER_ENDPOINT/.test(src)) problems.push("endpoint: the sheet url does not come from the environment");
  checks++;
  if (!/process\.env\.ORDER_SECRET/.test(src)) problems.push("endpoint: the shared secret does not come from the environment");
  checks++;
  if (/order-endpoint\.json/.test(src)) problems.push("endpoint: still reads a url from a file in the repo");
  checks++;
  if (!/secret:\s*conf\.secret/.test(src)) problems.push("endpoint: does not send the shared secret with the order");

  // nothing tracked may carry the secret or a sheet url
  // qa/ sits directly under the project root: one level up, not two (two would scan all of /tmp)
  const repo = path.resolve("..");
  const skip = new Set(["node_modules", ".git", "dist", "dist-ssr", "dist-dev", "qa-artifacts"]);
  const files = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (skip.has(e.name)) continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f);
      else if (/\.(js|mjs|jsx|json|md|html|css|txt|gs|sh|yml|yaml)$/.test(e.name)) files.push(f);
    }
  };
  walk(repo);
  checks++;
  const withSecret = files.filter((f) => SECRET_SHAPE.test(fs.readFileSync(f, "utf8")));
  if (withSecret.length) problems.push("endpoint: a secret-shaped string is in the repo — " + withSecret.map((f) => path.relative(repo, f)).join(", "));
  checks++;
  const withUrl = files.filter((f) => /script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}/.test(fs.readFileSync(f, "utf8")));
  if (withUrl.length) problems.push("endpoint: a live sheet url is in the repo — " + withUrl.map((f) => path.relative(repo, f)).join(", "));

  return { checks, problems, configured: Boolean(process.env.ORDER_ENDPOINT && process.env.ORDER_SECRET) };
}
