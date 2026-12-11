import * as u from "react/jsx-runtime";
import { getSettings } from "../app/settings.js";
import { bannerText } from "../../public/pricing.js";

// The running-campaign banner under the header. It never changes a price: prices come from
// each product's own offer.
export function CampaignBanner({ onShop }) {
  const { products, campaigns } = getSettings();
  // the figure is read off the resolved prices, never typed, so it cannot promise more
  // than the cards actually give
  const text = bannerText(products, campaigns);
  if (!text) return null;
  return u.jsx("aside", {
    className: "hv-campaign",
    role: "note",
    children: u.jsx("strong", { className: "hv-campaign-title", children: text }),
  });
}
