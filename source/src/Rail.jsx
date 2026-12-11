import { useCallback, useEffect, useRef, useState } from "react";

// A one-line horizontal row with prev/next arrows that move exactly one card.
// RTL-aware: "next" moves in the reading direction. Arrows sit outside the row edges,
// disable at the start and end, and are hidden on narrow screens (swipe instead).
export default function Rail({ label, className = "", resetKey = null, children }) {
  const scroller = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const pos = rtl ? -el.scrollLeft : el.scrollLeft;
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    setEdge({ start: pos <= 1, end: pos >= max - 1 });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  // used by the category strip: a new search must not leave the strip scrolled away from "الكل"
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ left: 0, top: 0, behavior: "auto" });
  }, [resetKey]);

  const move = useCallback((direction) => {
    const el = scroller.current;
    if (!el) return;
    // the scroller may hold one wrapper (e.g. the chips row); measure the first real card inside it
    const box = el.querySelector("[data-rail-items]") || el;
    const first = box.firstElementChild;
    if (!first) return;
    const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
    const step = first.getBoundingClientRect().width + gap;
    const rtl = getComputedStyle(el).direction === "rtl";
    const delta = direction === "next" ? step : -step;
    el.scrollBy({ left: rtl ? -delta : delta, behavior: "smooth" });
  }, []);

  const onKeyDown = (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const forward = event.key === (rtl ? "ArrowLeft" : "ArrowRight");
    move(forward ? "next" : "prev");
  };

  return (
    <div
      className={
        `hv-rail ${className}` +
        (edge.start ? " hv-rail-at-start" : "") +
        (edge.end ? " hv-rail-at-end" : "")
      }
      role="group"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      <button
        type="button"
        className="hv-rail-btn hv-rail-prev"
        aria-label="السابق"
        disabled={edge.start}
        onClick={() => move("prev")}
      >
        <span aria-hidden="true">›</span>
      </button>
      <div className="hv-rail-scroll" ref={scroller}>
        {children}
      </div>
      <button
        type="button"
        className="hv-rail-btn hv-rail-next"
        aria-label="التالي"
        disabled={edge.end}
        onClick={() => move("next")}
      >
        <span aria-hidden="true">‹</span>
      </button>
    </div>
  );
}
