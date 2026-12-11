// The one holder for site settings: products, categories, campaigns, the WhatsApp number.
// Modules read through getSettings() so nobody reaches into another module's state.
let current = {
  products: [],
  categories: [],
  whatsapp: "201555036015",
  currency: "EGP",
  campaigns: [],
  featured: [],
  featuredOn: true,
  catalogFeatured: [],
  activity: null,
};
export function getSettings() {
  return current;
}
export function setSettings(next) {
  current = next;
}
