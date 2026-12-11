// Delta debugging: given a sequence that reproduced a problem, drop actions one at a time and
// keep the shorter version whenever the problem still happens. The result is the minimal
// sequence that still fails, which is what a person needs to see.
export async function shrink(seq, stillFails, budget = 12) {
  let best = seq.slice();
  let tries = 0;
  let changed = true;
  while (changed && tries < budget) {
    changed = false;
    for (let i = 0; i < best.length && tries < budget; i++) {
      const candidate = best.slice(0, i).concat(best.slice(i + 1));
      tries++;
      if (await stillFails(candidate)) { best = candidate; changed = true; break; }
    }
  }
  return { seq: best, tries };
}
