// Layout: the page never scrolls sideways, ids are unique, and every control a thumb can reach
// is at least 44x44 of real hit area (an overlay counts, a cover does not).
export const name = "layout";
export async function assert(page) {
  return page.evaluate(() => {
    const problems = [];
    let checks = 0;
    const A = (ok, msg) => { checks++; if (!ok) problems.push(msg); };
    A(document.documentElement.scrollWidth <= window.innerWidth + 1, "sideways scroll");
    const seen = new Set(), dup = [];
    for (const el of document.querySelectorAll("[id]")) { if (seen.has(el.id)) dup.push(el.id); seen.add(el.id); }
    A(!dup.length, "duplicate ids: " + dup.slice(0, 3).join(","));
    const visible = (r) => r.top < window.innerHeight - 2 && r.bottom > 2 && r.left < window.innerWidth && r.right > 0;
    const small = [...document.querySelectorAll("a,button,input,select,textarea")].filter((el) => {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      return visible(r) && r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && (r.height < 44 || r.width < 44);
    }).slice(0, 20);
    const bad = small.filter((el) => {
      const r = el.getBoundingClientRect(), cx = Math.round(r.left + Math.min(r.width / 2, 20));
      const cover = document.elementFromPoint(cx, Math.round(r.top + r.height / 2));
      if (!(cover === el || el.contains(cover))) return false; // covered by a bar or a modal: not a size defect
      const hits = (x, y) => { const t = document.elementFromPoint(x, y); return t === el || el.contains(t); };
      let up = 0, down = 0;
      for (let y = Math.round(r.top); y > 0 && y > r.top - 40; y--) if (!hits(cx, y)) { up = Math.round(r.top) - y; break; }
      for (let y = Math.round(r.bottom); y < window.innerHeight && y < r.bottom + 40; y++) if (!hits(cx, y)) { down = y - Math.round(r.bottom); break; }
      return Math.round(r.height) + up + down < 44 || r.width < 44;
    });
    A(!bad.length, "tap target under 44: " + bad.slice(0, 2).map((e) => e.className || e.tagName).join(","));
    return { problems, checks };
  });
}
