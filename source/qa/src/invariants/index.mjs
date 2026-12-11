// Every group, run in order. Each returns {problems, checks}; the caller sums the checks.
import * as layout from "./layout.mjs";
import * as images from "./images.mjs";
import * as cart from "./cart.mjs";
import * as checkout from "./checkout.mjs";
import * as library from "./library.mjs";

// cart arithmetic reads the page twice and only judges a stable snapshot; back in the failure set.
export const groups = [layout, images, cart, checkout];
export const layered = [library];
export const quarantined = [];

export async function runAll(page, consoleGuard, data) {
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
  for (const g of layered) {
    const r = await g.runLibrary(page, data);
    problems.push(...r.problems); checks += r.checks;
  }
  for (const g of quarantined) {
    const r = await g.assert(page);
    checks += r.checks;
    if (r.suspect) suspects.push(g.name + ": " + r.suspect);
    else if (r.problems.length) suspects.push(g.name + ": " + r.problems[0]);
  }
  return { problems, checks, corrected, suspects };
}
