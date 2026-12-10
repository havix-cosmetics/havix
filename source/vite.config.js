import { defineConfig } from "vite";
import fs from "node:fs";

// public/site.json holds the one public origin used for canonical, og:url, og:image and the sitemap.
const { origin } = JSON.parse(fs.readFileSync("public/site.json", "utf8"));
// The home page's description counts products and categories. Read them from the catalog at
// build time so the number can never go stale when he adds or removes a product.
const catalog = JSON.parse(fs.readFileSync("public/products.json", "utf8"));
const AR = "٠١٢٣٤٥٦٧٨٩";
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[d]);

export default defineConfig({
  base: "./",
  esbuild: { jsx: "automatic" },
  plugins: [
    {
      name: "site-origin",
      transformIndexHtml: (html) =>
        html
          .replaceAll("__ORIGIN__", origin.replace(/\/$/, ""))
          .replaceAll("__COUNT__", ar((catalog.products || []).length))
          .replaceAll("__CATS__", ar((catalog.categories || []).length)),
    },
  ],
  build: { outDir: "dist", assetsDir: "assets", manifest: true, assetsInlineLimit: 0 },
});
