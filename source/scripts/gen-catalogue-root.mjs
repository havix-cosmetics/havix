// Cloudflare Pages runs this as the project's build command, on every deploy.
//
// Two files describe the same catalogue: `products.json` at the repo root is what the site serves
// and what /admin writes, and `api/catalogue.json` is the slice the order function prices from.
// Regenerating the second from the first at build time is what keeps a price edit from turning into
// "total mismatch" on the next real order. Nobody has to remember a command.
import fs from "node:fs";

const data = JSON.parse(fs.readFileSync("products.json", "utf8"));
const products = (Array.isArray(data.products) ? data.products : []).map((p) => ({
  id: p.id,
  name: p.name,
  size: p.size || "",
  price: p.price,
  offer: p.offer,
  offerBy: p.offerBy,
  stock: p.stock || "",
}));
const body = {
  updated: data.updated || "",
  products,
  campaigns: data.campaigns || (data.campaign ? [data.campaign] : []),
  offers: data.offers || [],
};
fs.writeFileSync("api/catalogue.json", JSON.stringify(body));
console.log("api/catalogue.json: " + products.length + " products, " + body.campaigns.length + " campaigns, " + body.offers.length + " offers");
