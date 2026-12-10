import { defineConfig } from "vite";
import fs from "node:fs";

// public/site.json holds the one public origin used for canonical, og:url, og:image and the sitemap.
const { origin } = JSON.parse(fs.readFileSync("public/site.json", "utf8"));

export default defineConfig({
  base: "./",
  esbuild: { jsx: "automatic" },
  plugins: [
    {
      name: "site-origin",
      transformIndexHtml: (html) => html.replaceAll("__ORIGIN__", origin.replace(/\/$/, "")),
    },
  ],
  build: { outDir: "dist", assetsDir: "assets", manifest: true, assetsInlineLimit: 0 },
});
