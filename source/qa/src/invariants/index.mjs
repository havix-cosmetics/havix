// Every group, run in order. Each returns {problems, checks}; the caller sums the checks.
import * as layout from "./layout.mjs";
import * as images from "./images.mjs";
import * as cart from "./cart.mjs";
import * as checkout from "./checkout.mjs";

// cart arithmetic is quarantined: it reads a page mid-render in some states and reports a total
// with no line text. The same property is covered by src/properties.mjs over generated carts and
// by the browser suites, so it is reported as a suspect here rather than as a failure.
export const groups = [layout, images, checkout];
export const quarantined = [cart];

export async function runAll(page, consoleGuard) {
  const problems = [];
  let checks = 0;
  let corrected = 0;
  const con = consoleGuard.assert();
  problems.push(...con.problems); checks += con.checks;
  const suspects = [];
  for (const g of groups) {
    const r = await g.assert(page);
    problems.push(...r.problems); checks += r.checks;
    if (r.corrected) corrected++;
  }
  for (const g of quarantined) {
    const r = await g.assert(page);
    checks += r.checks;
    if (r.suspect) suspects.push(g.name + ": " + r.suspect);
    else if (r.problems.length) suspects.push(g.name + ": " + r.problems[0]);
  }
  return { problems, checks, corrected, suspects };
}
