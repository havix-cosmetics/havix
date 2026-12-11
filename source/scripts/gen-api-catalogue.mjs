// Writes the slice of the catalogue the order function needs to price an order itself.
// It is generated, never hand-edited: it comes from the same products.json the site shows,
// so the server and the browser can only disagree if the file was not rebuilt.
import fs from "node:fs";
import path from "node:path";

const src = path.resolve("public/products.json");
const out = path.resolve("api/catalogue.json");
const data = JSON.parse(fs.readFileSync(src, "utf8"));
const products = (Array.isArray(data.products) ? data.products : []).map((p) => ({
  id: p.id, name: p.name, size: p.size || "", price: p.price, offer: p.offer, offerBy: p.offerBy, stock: p.stock || "",
}));
const body = { updated: data.updated || "", products, campaigns: data.campaigns || (data.campaign ? [data.campaign] : []), offers: data.offers || [] };
fs.writeFileSync(out, JSON.stringify(body));
console.log("api/catalogue.json: " + products.length + " products, " + body.campaigns.length + " campaigns, " + body.offers.length + " offers");
