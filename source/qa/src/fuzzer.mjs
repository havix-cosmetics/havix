// Values a field can be given. Boundaries first, then shapes that break parsers: Arabic-Indic
// digits, spaces, leading zeros, decimals, long text, empty.
export const NUMBERS = [0, 1, 2, 9, 10, 11, 99, 100, 399, 400, 401, 999, 1000];
export const LATIN = (n) => String(n);
export const ARABIC = (n) => String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
export const LONG_TEXT = "محمد احمد علي عبد الرحمن السيد إبراهيم الطنطاوي الشافعي";

export function numberShapes(rnd) {
  const n = NUMBERS[Math.floor(rnd() * NUMBERS.length)];
  return [
    LATIN(n), ARABIC(n), " " + n, "0" + n, n + "0", "", n + ".5", n + " ",
  ][Math.floor(rnd() * 8)];
}
export function pick(rnd, list) { return list[Math.floor(rnd() * list.length)]; }
