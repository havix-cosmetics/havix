// Cloudflare Web Analytics: free, no cookies, no visitor counter on the page.
// One token per hostname (Cloudflare matches by hostname). Hostnames with no
// token here (for example havixcosmetics.pages.dev) load nothing.
const TOKENS = {
  "havix-cosmetics.vercel.app": "51beafc23b834eca9b2b49d3754481b4",
};

export function initAnalytics() {
  const token = TOKENS[location.hostname];
  if (!token || document.querySelector("script[data-cf-beacon]")) return;
  const s = document.createElement("script");
  s.defer = true;
  s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.setAttribute("data-cf-beacon", JSON.stringify({ token }));
  document.head.appendChild(s);
}
