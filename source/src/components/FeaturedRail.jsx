import * as u from "react/jsx-runtime";
import { routeHref } from "../app/router.js";
import { getSettings } from "../app/settings.js";
import { productById } from "../catalog/catalog.js";
import { hasOffer, offerLabel } from "../catalog/price-view.js";
import { shotLoaded } from "../lib/shot-loaded.js";
import { campaignLive } from "../../public/pricing.js";
import Band from "../Band.jsx";
import { thumbSmall, thumbFallback } from "../lib/thumb.js";

// The «مختارات من HAVIX» rail under the hero. It shows a spread of the catalogue, and
// the deals rail shows the discounted products, both capped at the same number.
const MAX_PICKS = 14;
export function FeaturedRail({ go: e }) {
  const { products: t, campaigns } = getSettings();
  if (t.length === 0) return null;
  const n = Math.max(1, Math.floor(t.length / MAX_PICKS)),
    r = t.filter((l, i) => i % n === 0).slice(0, MAX_PICKS);
  // One slot, two fills: while a campaign is running the row shows the discounted
  // products, otherwise it shows the featured picks. Same component either way.
  // capped: a site-wide campaign used to put all 109 products in the strip three times over
  const deals = t.filter(hasOffer).slice(0, MAX_PICKS);
  // normalizeCampaign only yields a campaign while one is switched on in admin
  const showDeals = !!(campaigns && campaigns.some((c) => campaignLive(c)) && deals.length >= 2);
  // the picks he makes in admin, in his order; empty means the automatic spread
  const picks = getSettings().featured.map((id) => productById(id)).filter((x) => !!x);
  // his picks first; if he picked fewer than a screenful, the automatic spread fills the rest
  // so the strip never loops the same product over and over
  let row = showDeals ? deals : picks.length ? picks : r;
  if (!showDeals && picks.length && row.length < 6) {
    const fill = r.filter((x) => !row.some((y) => y.id === x.id));
    row = row.concat(fill.slice(0, 6 - row.length));
  }
  // fixed heading on purpose: the campaign title already shows in the banner under the header
  const headLabel = showDeals ? "خصومات HAVIX" : "مختارات من HAVIX";
  const need = showDeals ? 2 : picks.length ? 1 : 4;
  // he can hide the strip from التحكم; a running campaign still shows, because a sale is
  // a promise the site is making right now
  if (!showDeals && getSettings().featuredOn === false) return null;
  return row.length < need
    ? null
    : u.jsxs("section", {
        className: "hv-band",
        "aria-label": headLabel,
        children: [
          u.jsxs("div", {
            className: "hv-band-head",
            children: [
              u.jsx("p", {
                className: "hv-band-label",
                children: headLabel,
              }),
              u.jsx("span", {
                className: "hv-band-rule",
                "aria-hidden": "true",
              }),
            ],
          }),
          u.jsx(Band, {
            label: headLabel,
            items: row,
            renderItem: (i, copy, index) =>
              u.jsxs(
                "a",
                {
                  className: "hv-band-item",
                  style: { "--shot": `url("${thumbSmall(i.thumb, 256)}")` },
                  href: routeHref({ name: "product", id: i.id }),
                  tabIndex: copy === 0 ? undefined : -1,
                  onClick: (ev) => {
                    (ev.preventDefault(), e({ name: "product", id: i.id }));
                  },
                  children: [
                    u.jsx("span", {
                      className: "hv-band-shot",
                      style: { "--shot": `url("${thumbSmall(i.thumb, 256)}")` },
                      children: u.jsx("img", {
                        // the browser picks the copy its box needs instead of always taking 360px
                        src: thumbSmall(i.thumb, 256),
                        srcSet: thumbSmall(i.thumb, 96) + " 96w, " + thumbSmall(i.thumb, 256) + " 256w, " + i.thumb + " 360w",
                        sizes: "(max-width: 700px) 33vw, 132px",
                        alt: "عبوة " + i.name,
                        width: 132,
                        height: 176,
                        // the first cards of the visible copy are on screen at once
                        loading: copy === 0 && index < 4 ? "eager" : "lazy",
                        decoding: "async",
                        draggable: false,
                        onLoad: shotLoaded,
                        onError: thumbFallback(i.thumb),
                      }),
                    }),
                    hasOffer(i)
                      ? u.jsx("span", {
                          className: "hv-off-ribbon",
                          children: offerLabel(i),
                        })
                      : null,
                    u.jsx("span", { className: "hv-band-name", children: i.name }),
                  ],
                },
                copy + "-" + i.id,
              ),
          }),
        ],
      });
}
