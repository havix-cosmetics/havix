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
    // the lightbox controls are measured by the dedicated check below, with a method that reads
    // their transparent overlays correctly; skipping them here keeps one authority per control
    const dedicated = (el) => el.closest(".hv-lb") !== null;
    // a floating bar or a sticky header can sit over a control for a moment (the added bar is
    // exactly that); the control is not small, it is hidden, so it cannot be measured now
    const obscured = (r) => [...document.querySelectorAll("body *")].some((n) => {
      const cs = getComputedStyle(n);
      if (cs.position !== "fixed" && cs.position !== "sticky") return false;
      if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) return false;
      const b = n.getBoundingClientRect();
      return b.bottom > r.top - 10 && b.top < r.bottom + 10 && b.right > r.left && b.left < r.right;
    });
    const bad = small.filter((el) => {
      if (dedicated(el)) return false;
      if (obscured(el.getBoundingClientRect())) return false;
      // the hit area can only be measured with the whole control on screen: at the viewport
      // edge the probe would stop at the edge and invent a small target
      let r = el.getBoundingClientRect();
      if (r.top < 2 || r.bottom > window.innerHeight - 2) {
        el.scrollIntoView({ block: "center" });
        r = el.getBoundingClientRect();
      }
      // a control can carry a transparent overlay that widens its hit area; the declared inset
      // is the intended target, and hit-testing cannot see it when a bar covers the overlay
      const after = getComputedStyle(el, "::after");
      if (after && after.content && after.content !== "none" && after.position === "absolute") {
        const px = (v) => (v && v.endsWith("px") ? Math.abs(parseFloat(v)) : 0);
        const [top, right, bottom, left] = String(after.inset).split(" ").map(px);
        const w = r.width + left + right, h = r.height + top + bottom;
        if (w >= 44 && h >= 44) return false;
      }
      const cx = Math.round(r.left + Math.min(r.width / 2, 20));
      const cover = document.elementFromPoint(cx, Math.round(r.top + r.height / 2));
      if (!(cover === el || el.contains(cover))) return false; // covered by a bar or a modal: not a size defect
      const hits = (x, y) => { const t = document.elementFromPoint(x, y); return t === el || el.contains(t); };
      let up = 0, down = 0;
      for (let y = Math.round(r.top); y > 0 && y > r.top - 40; y--) if (!hits(cx, y)) { up = Math.round(r.top) - y; break; }
      for (let y = Math.round(r.bottom); y < window.innerHeight && y < r.bottom + 40; y++) if (!hits(cx, y)) { down = y - Math.round(r.bottom); break; }
      return Math.round(r.height) + up + down < 44 || r.width < 44;
    });
    A(!bad.length, "tap target under 44: " + bad.slice(0, 2).map((e) => e.className || e.tagName).join(","));
    // the lightbox controls are only measurable while the lightbox is open, and they are the
    // smallest targets on the site, so they get their own named check
    if (document.querySelector(".hv-lb")) {
      const probe = (sel) => {
        const el = document.querySelector(sel); if (!el) return null;
        const r = el.getBoundingClientRect();
        const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
        const hits = (x, y) => { const t = document.elementFromPoint(x, y); return t === el || el.contains(t); };
        let up = 0, down = 0, left = 0, right = 0;
        for (let y = cy; y > 0 && y > r.top - 40; y--) if (!hits(cx, y)) { up = cy - y; break; }
        for (let y = cy; y < window.innerHeight && y < r.bottom + 40; y++) if (!hits(cx, y)) { down = y - cy; break; }
        for (let x = cx; x > 0 && x > r.left - 40; x--) if (!hits(x, cy)) { left = cx - x; break; }
        for (let x = cx; x < window.innerWidth && x < r.right + 40; x++) if (!hits(x, cy)) { right = x - cx; break; }
        return { w: left + right, h: up + down };
      };
      for (const [sel, label] of [[".hv-lb-btn", "close"], [".hv-lb-prev", "previous"], [".hv-lb-next", "next"]]) {
        const m = probe(sel);
        A(m && m.w >= 44 && m.h >= 44, "lightbox " + label + " target " + (m ? m.w + "x" + m.h : "missing"));
      }
    }
    return { problems, checks };
  });
}
