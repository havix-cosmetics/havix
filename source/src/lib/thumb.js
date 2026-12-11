// The catalogue ships one 360px photo per product. A cart line shows it at 46px and a card at
// about 160px, so the publish step writes a smaller copy of every photo and the page asks for the
// copy its box needs. A photo the small copy was never made for falls back to the original.
export function thumbSmall(url, size) {
  return String(url || "").replace("/products/thumbs/", "/assets/thumbs/" + size + "/");
}

// one attempt at the small copy, then the original: a product added from the admin panel has no
// small copy until the next publish
export function thumbFallback(original) {
  return (ev) => {
    const el = ev.currentTarget;
    if (!el || el.dataset.thumbFallback) return;
    el.dataset.thumbFallback = "1";
    el.src = original;
  };
}
