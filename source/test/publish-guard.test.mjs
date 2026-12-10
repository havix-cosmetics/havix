// publish.mjs must refuse to run when products.json / products/ differ, and must never touch them.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
const script = path.resolve("scripts/publish.mjs");
function setup(distProducts, repoProducts, distImg = "A", repoImg = "A") {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "pub-"));
  const dist = path.join(base, "dist"), repo = path.join(base, "repo");
  for (const [root, json, img] of [[dist, distProducts, distImg], [repo, repoProducts, repoImg]]) {
    fs.mkdirSync(path.join(root, "products/cat"), { recursive: true });
    fs.writeFileSync(path.join(root, "products.json"), json);
    fs.writeFileSync(path.join(root, "products/cat/p1.webp"), img);
  }
  fs.writeFileSync(path.join(dist, "index.html"), "NEW");
  fs.writeFileSync(path.join(repo, "index.html"), "OLD");
  return { dist, repo };
}
const run = ({ dist, repo }) => spawnSync("node", [script, repo], { env: { ...process.env, PUBLISH_DIST: dist }, encoding: "utf8" });
test("refuses when products.json differs, changes nothing", () => {
  const s = setup('{"a":1}', '{"a":2}'); const r = run(s);
  assert.notEqual(r.status, 0); assert.match(r.stderr, /PUBLISH REFUSED/); assert.match(r.stderr, /products\.json/);
  assert.equal(fs.readFileSync(path.join(s.repo, "index.html"), "utf8"), "OLD");
  assert.equal(fs.readFileSync(path.join(s.repo, "products.json"), "utf8"), '{"a":2}');
});
test("refuses when an image differs", () => {
  const s = setup('{"a":1}', '{"a":1}', "ORIGINAL", "CLEANED"); const r = run(s);
  assert.notEqual(r.status, 0); assert.match(r.stderr, /products\/cat\/p1\.webp/);
  assert.equal(fs.readFileSync(path.join(s.repo, "products/cat/p1.webp"), "utf8"), "CLEANED");
});
test("refuses when a file exists only in the repo (admin added a product image)", () => {
  const s = setup('{"a":1}', '{"a":1}'); fs.writeFileSync(path.join(s.repo, "products/cat/p2.webp"), "X");
  const r = run(s); assert.notEqual(r.status, 0); assert.match(r.stderr, /p2\.webp/);
});
test("publishes when in sync and never touches owned files", () => {
  const s = setup('{"a":1}', '{"a":1}'); const r = run(s);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fs.readFileSync(path.join(s.repo, "index.html"), "utf8"), "NEW");
  assert.equal(fs.readFileSync(path.join(s.repo, "products.json"), "utf8"), '{"a":1}');
});
