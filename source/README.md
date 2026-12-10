# HAVIX shop source

React + Vite single-page shop. The host serves the **repository root**, which holds the built
site; this folder (`source/`) is the project that produces it.

## Change something
```
cd source
npm install
npm run dev        # not needed for small changes; use build + preview
npm test           # discount rules
npm run build      # -> dist/
npm run publish    # copies dist/ into the repo root, then regenerates /p pages, sitemap, robots from products.json
```
Commit the result. `products.json` is edited by `/admin.html`; a GitHub Action then regenerates
`p/*.html`, `sitemap.xml` and `robots.txt`.

## Where things are
- `src/main.js` app logic (cart, checkout, filters, routes). `src/Hero.jsx` home hero. `src/styles.css` all styles.
- `public/` copied as is: `admin.html` + `admin.js` + `pricing.js`, `site.json` (public origin for canonical/og/sitemap). `products.json` and `products/` (images) live in the repo root and are never overwritten by a build.
- `scripts/gen-pages.mjs` builds the static product pages from products.json.
- Discounts: `offer` on a product is the discounted price, `price` is never changed. `campaign` in products.json drives the banner.
