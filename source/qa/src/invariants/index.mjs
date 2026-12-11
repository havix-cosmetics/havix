// Every group, run in order. Each returns {problems, checks}; the caller sums the checks.
import * as layout from "./layout.mjs";
import * as images from "./images.mjs";
import * as cart from "./cart.mjs";
import * as checkout from "./checkout.mjs";

export const groups = [layout, images, cart, checkout];

export async function runAll(page, consoleGuard) {
  const problems = [];
  let checks = 0;
  let corrected = 0;
  const con = consoleGuard.assert();
  problems.push(...con.problems); checks += con.checks;
  for (const g of groups) {
    const r = await g.assert(page);
    problems.push(...r.problems); checks += r.checks;
    if (r.corrected) corrected++;
  }
  return { problems, checks, corrected };
}
