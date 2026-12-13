# HANDOFF — HAVIX

Everything here is state, not a plan. No secrets, no endpoint URLs, no keys: those live in the
server environment (see "What is waiting" below) and nowhere in this repo.

## Where the work lives

- Branch: `main` — the only branch since 2026-12-11, when `rebuild-from-source` was fast-forwarded into it and deleted.
- Last commit before this file: `deb94f1` (og: the old preview file is gone from the repo too)
- Repo layout: the published site sits at the root (`index.html`, `p/*.html`, `c/*.html`,
  `404.html`, `_headers`, `assets/`), the source that produces it sits in `source/`, the two Pages
  Functions sit in `functions/`, and the QA harness sits in `source/qa/`.
- The site itself: Vite + React, catalogue-driven. `source/public/products.json` is the single source
  of truth and is owned by the admin screen; the build refuses to overwrite it.

## Build, publish, push

From `source/`:

```
npm run build          # vite build -> vite ssr -> scripts/prerender.mjs -> scripts/gen-pages.mjs
node scripts/publish.mjs /tmp/havix
```

Then copy the source into the repo copy and commit:

```
rsync -a --delete --exclude node_modules --exclude dist --exclude dist-ssr --exclude dist-dev \
  ./ /tmp/havix/source/
cd /tmp/havix && git add -A && git commit -m "..."
```

Push with a GitHub token read from the vault inside the command that uses it (never echoed).
The browser walks serve `/tmp/havix` (the published copy), not `dist`, so republish after every build
or the batches measure stale files.

## Hosting: Cloudflare Pages

The store is served by the Cloudflare Pages project `havixcosmetics` (https://havixcosmetics.pages.dev),
git-connected to `havix-cosmetics/havix`. Vercel's free plan is for non-commercial use only, so Pages is
the host the shop can actually sell on.

- **Production branch: `main`.** Every push to it is a production deployment. Until 2026-12-11 the
  production branch was `rebuild-from-source`; that branch was fast-forwarded into `main` and deleted,
  so there is one branch and the admin, the deploy and the work all point at it.
- **Build command: `node source/scripts/cf-build.mjs`, output `/`.** The repo root *is* the published
  site, so the build regenerates it: it syncs the root `products.json` into `source/public/`, runs
  `npm ci && npm run build` (vite, ssr, prerender, `gen-pages.mjs`), copies `index.html`, `p/`,
  `sitemap.xml`, `robots.txt`, `og-image.jpg` and `assets/` back to the root, and regenerates
  `api/catalogue.json`. That last file is why the build exists at all: without it a price edited in
  `/admin` leaves the order function pricing from a stale catalogue and refusing real orders with
  "total mismatch".
- **The order pipeline is a Pages Function: `functions/api/order.js`** (`export onRequestPost`).
  `api/order.js` stays as the Vercel form of the same handler. The rules are identical in both:
  the price of every line comes from the catalogue on the server, a total that disagrees is refused,
  30 lines / qty 20 / 8 kB body, only known fields, 5 orders per minute per address, customer text
  neutralised so it cannot reach the sheet as a formula, and the 302 from Apps Script read by hand so
  the order number is not lost. A differential run (19 request bodies, including the payload actually
  sent to the sheet) proves the two answer identically; re-run it after touching either file.
- **Environment (Pages -> Settings -> Variables and secrets, Production and Preview):** `ORDER_ENDPOINT`
  (the Apps Script web app `/exec` url) and `ORDER_SECRET` (the shared secret). Both are set as secrets
  and appear in no file here.
- **`/admin` writes `products.json` to `main`** (the `BRANCH` constant in `admin.js` and
  `source/public/admin.js`), because that is the branch that deploys. Point it elsewhere only if the
  production branch moves.
- **Rollback:** Pages -> Deployments -> pick an earlier production deployment -> Rollback. No rebuild.
- **GitHub Pages is still switched on for this repo** (source `main`, path `/`). It rebuilds on every
  push to `main` and serves a second copy of the site at https://havix-cosmetics.github.io/havix/.
  It is not the shop and nothing points customers at it, but it is a live duplicate and should be
  turned off in the repo settings unless the owner wants it.
- **Vercel is gone.** The owner asked for it to be deleted on 2026-12-11; the project `havix` (team
  `havix-cosmetics`) and its domains are removed, and `havix-cosmetics.vercel.app` returns
  DEPLOYMENT_NOT_FOUND. `vercel.json` was removed with it; `api/order.js` stays as the Node form of the
  handler, with nothing deploying it.
- **Public origin:** `site.json` says `https://havixcosmetics.pages.dev`, and `gen-pages.mjs` bakes it
  into the canonical, `og:url`, `sitemap.xml` and `robots.txt`. Changing that value changes nothing on
  the live site until the pages are rebuilt and published — the origin is in the files, not read at
  request time.

## Checks, by name

Run from `source/qa/`:

```
node cli.mjs props      # 8 quantified properties + differential vs the site's pricing module
node cli.mjs shell      # 5: the generated shell carries the first cards, no hand-written HTML
node cli.mjs sheet      # 5: header row, sequential unique numbers, empty order refused, secret refused
node cli.mjs endpoint   # 9: no invented order numbers, url+secret from env only, nothing secret in the repo
node cli.mjs order      # 25: forged total, browser-priced line, formula name, unknown product, qty cap,
                        #     oversized body, unknown field, rate limit, secret sent, sheet url not shipped
```

Browser walk (needs Chrome at /usr/bin/google-chrome):

```
N=4 STEPS=45 BASE=NNNN ./batch.sh
```

Test harnesses used during the work lived in `/tmp` (`ordertest.mjs`, `gas-test.mjs`, `cls.mjs`,
`perf2.mjs`, `reqs.mjs`, `conf.mjs`, `append2.mjs`, `hyd2.mjs`, `diff2.mjs`). They are scratch, not
part of the repo; rebuild them if needed. `hyd2.mjs` used to point at `dist-dev`, which made an old
build look broken — it now points at `dist`.

## Done and measured

- CLS: 0.7495 -> 0.0027 (home) and 0.7476 -> 0.0029 (product page). First clickable card 3,598 ms ->
  1,811 ms on 4G. After trimming the shell to 8 cards: 685 kB / 25 requests, FCP/LCP 2,064 ms,
  TBT 543 ms, CLS 0.0005.
- Hydration: the page is prerendered and the client mounts with `createRoot`, not `hydrateRoot`. The
  console is clean (0 errors) on the current build. `hydrateRoot` produced React #418/#423 because the
  generated HTML can never match: image URLs are resolved through `import.meta.url` at render time.
- Type floor is a real 12px (`max(12px, ...)`); the root font is 15.5px, so `0.75rem` was 11.6px.
- Order pipeline: POST to `/api/order` first, WhatsApp second. If the sheet refuses, the customer sees
  the failure state and a WhatsApp button, and no order number. A 20-line cart sends a 1,004-character
  summary link instead of a ~4,300-character message.
- `api/order.js`: prices every line from `api/catalogue.json` (generated from `products.json` by
  `scripts/gen-api-catalogue.mjs`, wired into the build), rejects a total that disagrees, rejects
  unknown products and out-of-stock lines, caps 30 lines / qty 20 / 8 kB body, allows only known fields,
  rate-limits 5 orders per minute per address (per server instance — a distributed flood can spread
  across instances), and neutralises leading `= + - @` in every customer text field before it can reach
  Sheets as a formula. Field caps: name 60, phone 20, governorate 40, address 200, notes 300.
- The sheet url and the shared secret come from `ORDER_ENDPOINT` and `ORDER_SECRET` only. Nothing about
  them is committed; `api/order-endpoint.json` is gitignored and the `endpoint` check fails if a
  secret-shaped string or a live `script.google.com/macros` url appears in a tracked file.
- Apps Script: a standalone project in the owner's Drive, deployment "HAVIX orders", Web app,
  Execute as Me, Who has access Anyone. It uses `SpreadsheetApp.openById` (standalone, not bound), so
  the sheet tab must stay named «الطلبات». It refuses any request whose `secret` does not match, before
  touching the sheet, then appends the row and returns the order number under a script lock.
- Sheet «طلبات HAVIX» on hussein.mostafa.dev@gmail.com, tab «الطلبات», ten-column header. Not shared
  with anyone.

## What is waiting

1. Nothing: `ORDER_ENDPOINT` and `ORDER_SECRET` are set on Cloudflare Pages (Production and Preview).
   The Vercel copy this item used to name no longer exists.
2. Done on 2026-12-11: a real order placed from the site (number 1009) landed in the sheet as a row
   and the customer saw the number. Repeat it after any change to `functions/api/order.js`.

## Open, not started

- The stale GitHub Actions workflow (`source/.github/workflows/regen-pages.yml`) is gone as of
  2026-12-11. Regeneration now happens in the Pages build itself, so an admin edit is baked into
  `p/*.html`, `sitemap.xml`, `robots.txt` and `api/catalogue.json` by the deploy that follows it.

- One build-time-only React warning: `Each child in a list should have a unique "key" prop`, printed by
  the prerender step, never seen in the browser. The exact element was not pinned down; a `key` was
  added to the related-products `li` in `src/pages/Product.jsx`, which did not silence it.
- Remaining browser-walk batches over the state graph.
- The Gmail integration returns HTTP 401 (invalid token) as of 2026-12-11; mail was read through the
  signed-in browser instead. Reconnecting the account is the fix.

## Decisions worth keeping

- The customer's browser never decides money: name, unit price and line total are recomputed server-side.
- Customer text is cleaned server-side rather than in the sheet script, so the owner never has to
  repaste it for that reason.
- The sheet script carries the shared secret as a constant and refuses everything else first; a
  request that fails the secret check must not write a row.
- Do not sign out of the Google session in the browser: the owner asked to keep it for the next day.
- Do not add a second authenticator or change any security setting on the owner's accounts without his
  explicit agreement.
- A check that disagrees with a screenshot is the check's fault until proven otherwise.

## Real addresses: products, categories, 404 (2026-12-13)

Every page a crawler or a shared link can reach is a real path generated from `products.json`.
Nothing about it is typed by hand, and nothing about it is written by the admin screen.

- **Product links are `/p/<id>`.** The grid, the featured strip, the related row and the chips all
  render real `href`s; the app moves between them with `history.pushState`, so a click is as fast as
  it was on the hash, and a reload, a share or a crawler gets the static page. `#/p/<id>` links that
  were shared before the change are rewritten to `/p/<id>` before the first render.
- **Categories are `/c/<slug>`**, where the slug is `categorySlug(name)` from
  `source/src/catalog/slug.js` — a pure function of the name (Arabic kept, harakat and tatweel
  dropped, runs of space/punctuation to one dash). The same function names the file, the href, the
  canonical and the sitemap entry, so they cannot disagree. On load the address is resolved back to
  the catalogue's own name (`resolveCategory`) — a name with a space in it never equals its slug,
  and filtering on the raw address showed an empty category.
- **The cart and the checkout stay on `#/cart` / `#/checkout`.** They carry nothing a search engine
  should index, and the order flow was not worth moving for cosmetics.
- **`404.html` is the real 404**: the host answers an unknown path with it and status 404, noindex,
  no canonical. The app shows the same message for a product or category address with nothing behind
  it, and `head.js` marks that noindex.
- **`_headers`** keeps the host from caching a generated page (it kept its own copy of a deleted
  page for days otherwise). The bundle under `/assets/` is content-hashed and cached for ever.
- **`functions/p/[id].js` and `functions/c/[slug].js`** are the last word on 404s. A copy the host
  cached before a deletion is not evicted by the deployment that deletes the file, so these two
  routes check the id against `api/catalogue.json` and the slug against `api/categories.json` (both
  regenerated by the build) and answer the 404 page with `no-store` when it is gone. A product or
  category that is still in the catalogue is served by the asset server exactly as before. Measured
  2026-12-13: without them a deleted `/p/113` kept answering 200 from the edge while the origin was
  404; with them it is 404 on the first request.

`node source/scripts/cf-build.mjs` regenerates all of it. `gen-pages.mjs` writes `p/`, `c/`,
`404.html`, `_headers`, `api/categories.json`, `sitemap.xml` and `robots.txt` from `products.json`;
a product or category added in admin gets its page, its link and its sitemap line on the next
deploy, and a deleted one loses all three. Two categories that slug the same fail the build rather
than overwrite each other.
