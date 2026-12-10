// The blurred backdrop behind a product picture only paints once the picture is there.
// the blurred backdrop behind a product picture only paints once the picture is there
export function shotLoaded(ev) {
  const box = ev.currentTarget.closest(".hv-card-media, .hv-pdp-media, .hv-band-shot, .hv-thumb, .hv-rel-media");
  if (box) box.classList.add("is-loaded");
}
