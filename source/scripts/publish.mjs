// Copies the built site (dist/) into the repository root, which is what the host serves.
// Run `npm run build` first. Removes old bundle files so assets/ only holds the current build.
import fs from "node:fs";
import path from "node:path";
const dist = path.resolve("dist");
const target = path.resolve(process.argv[2] || "..");
if (!fs.existsSync(path.join(dist, "index.html"))) throw new Error("run npm run build first");
for (const dir of ["assets", "p"]) fs.rmSync(path.join(target, dir), { recursive: true, force: true });
for (const entry of fs.readdirSync(dist)) {
  if (entry === ".vite") continue;
  fs.cpSync(path.join(dist, entry), path.join(target, entry), { recursive: true });
}
console.log("published dist ->", target);
