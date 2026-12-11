// Artifacts and the human summary: one folder per seed, every failure replayable.
import fs from "node:fs";
import path from "node:path";

export function openRun({ dir, seed }) {
  const runDir = path.join(dir, "seed-" + seed);
  fs.mkdirSync(runDir, { recursive: true });
  return {
    dir: runDir,
    write(name, data) { fs.writeFileSync(path.join(runDir, name), typeof data === "string" ? data : JSON.stringify(data, null, 1)); },
    shot(page, name) { return page.screenshot({ path: path.join(runDir, name) }).then(() => path.join(runDir, name)).catch(() => null); },
  };
}

export function summarise({ seed, steps, assertions, coverage, properties, failures, corrected, ms }) {
  return {
    seed, steps, assertions,
    states: coverage.states, edges: coverage.edges,
    properties: properties.map((p) => ({ name: p.name, runs: p.runs, counterexample: p.counterexample })),
    failures: failures.length,
    correctedBeforeJudging: corrected,
    stepsPerMinute: Math.round(steps / (ms / 60000)),
  };
}
