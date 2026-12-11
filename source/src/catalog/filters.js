// The catalogue's own controls: how many products a page holds, and the price buckets.

export const PRICE_BUCKETS = [
  { key: "all", label: "كل الأسعار", test: () => !0 },
  { key: "u500", label: "أقل من 500", test: (e) => e < 500 },
  { key: "500-1000", label: "500 – 1000", test: (e) => e >= 500 && e <= 1e3 },
  { key: "1000-2000", label: "1000 – 2000", test: (e) => e > 1e3 && e <= 2e3 },
  { key: "o2000", label: "أكتر من 2000", test: (e) => e > 2e3 },
];
export const PAGE_SIZE = 24;
