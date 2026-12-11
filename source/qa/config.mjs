// One place for everything a run needs. Nothing here touches the site's build.
export const config = {
  baseUrl: process.env.QA_BASE_URL || "http://localhost:8700",
  widths: [390, 1280],
  workers: Number(process.env.QA_WORKERS || 4),
  stepsPerWorker: Number(process.env.QA_STEPS || 40),
  seed: Number(process.env.QA_SEED || 1),
  timeouts: { action: 5000, settle: 900, image: 800, animation: 250 },
  artifacts: process.env.QA_ARTIFACTS || "/tmp/qa-artifacts",
  stateDir: "qa/state",
};
