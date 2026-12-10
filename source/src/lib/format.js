// Every number the site prints goes through here, so the Latin-digit rule has one home.
export function ce(e) {
  return String(e);
}
export function Vn(e) {
  return ce(e.toLocaleString("en-US"));
}
export function Te(e) {
  return Vn(e) + " ج.م";
}
