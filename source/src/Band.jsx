import { cloneElement, useEffect, useRef } from "react";

// Infinite moving strip that the customer can also drag.
// JS transform loop instead of a CSS animation: a CSS keyframe cannot be grabbed,
// dragged backwards, snapped to a card and resumed without fighting itself.
const SPEED = 24; // px per second - slow enough to read a product name

export default function Band({ label, items, renderItem }) {
  const viewport = useRef(null);
  const track = useRef(null);
  const api = useRef(null);
  const st = useRef({ offset: 0, setW: 0, step: 0, dragging: false, hovering: false, startX: 0, startOffset: 0, moved: 0, rtl: true, tween: null });

  useEffect(() => {
    const el = track.current;
    const vp = viewport.current;
    if (!el || !vp) return;
    st.current.rtl = getComputedStyle(el).direction === "rtl";

    const measure = () => {
      const set = el.querySelector(".hv-band-set");
      const item = el.querySelector(".hv-band-item");
      if (!set || !item) return;
      st.current.setW = set.getBoundingClientRect().width;
      // step = the real distance between two neighbouring cards (width + gap),
      // read from the layout instead of assuming a gap, so a press lands on a card edge
      const pair = el.querySelectorAll(".hv-band-item");
      if (pair.length > 1) {
        const a = pair[0].getBoundingClientRect();
        const b = pair[1].getBoundingClientRect();
        st.current.step = Math.abs(a.left - b.left) || a.width;
      } else {
        st.current.step = item.getBoundingClientRect().width;
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    const wrap = (v) => {
      const w = st.current.setW;
      if (!w) return v;
      return ((v % w) + w) % w;
    };
    const paint = () => {
      const { offset, rtl } = st.current;
      el.style.transform = `translate3d(${rtl ? offset : -offset}px,0,0)`;
    };

    let raf, last = performance.now();
    const tick = (now) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      const s = st.current;
      if (s.tween) {
        const p = Math.min(1, (now - s.tween.start) / s.tween.dur);
        const ease = 1 - Math.pow(1 - p, 3);
        s.offset = s.tween.from + (s.tween.to - s.tween.from) * ease;
        paint();
        if (p >= 1) {
          s.offset = wrap(s.tween.to);
          s.tween = null;
          paint();
        }
      } else if (!s.dragging && !s.hovering) {
        s.offset = wrap(s.offset + SPEED * dt);
        paint();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // one card per press: animate by exactly one step, then hand back to auto-scroll.
    // Across the seam we shift start and target by a whole set first, which is the same
    // picture because the track holds three identical copies.
    const go = (dir) => {
      const s = st.current;
      if (!s.step || !s.setW) return;
      let from = s.offset;
      let to = from + dir * s.step;
      if (to < 0) {
        from += s.setW;
        to += s.setW;
      } else if (to > s.setW) {
        from -= s.setW;
        to -= s.setW;
      }
      s.offset = from;
      s.tween = { from, to, start: performance.now(), dur: 300 };
      paint();
    };
    api.current = { next: () => go(1), prev: () => go(-1) };

    const onDown = (e) => {
      const s = st.current;
      s.tween = null;
      s.dragging = true;
      s.moved = 0;
      s.startX = e.clientX;
      s.startOffset = s.offset;
      // No setPointerCapture here: capturing retargets the follow-up click to the
      // viewport, so a plain tap on a card never reached the product link.
    };
    const onMove = (e) => {
      const s = st.current;
      if (!s.dragging) return;
      const dx = e.clientX - s.startX;
      s.moved = Math.max(s.moved, Math.abs(dx));
      s.offset = wrap(s.startOffset + (s.rtl ? dx : -dx));
      paint();
    };
    const onUp = () => {
      const s = st.current;
      if (!s.dragging) return;
      s.dragging = false;
      // settle on a card boundary, then keep moving from there
      if (s.step) s.offset = wrap(Math.round(s.offset / s.step) * s.step);
      paint();
    };
    const onEnter = () => { st.current.hovering = true; };
    const onLeave = () => { st.current.hovering = false; };
    const onClick = (e) => {
      if (st.current.moved > 8) {
        e.preventDefault();
        e.stopPropagation();
        st.current.moved = 0;
      }
    };

    vp.addEventListener("pointerdown", onDown);
    // move/up on window so a drag that leaves the strip still tracks and releases
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    vp.addEventListener("pointerenter", onEnter);
    vp.addEventListener("pointerleave", onLeave);
    vp.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      vp.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      vp.removeEventListener("pointerenter", onEnter);
      vp.removeEventListener("pointerleave", onLeave);
      vp.removeEventListener("click", onClick, true);
    };
  }, []);

  const press = (dir) => (e) => {
    e.preventDefault();
    if (dir > 0) api.current && api.current.next();
    else api.current && api.current.prev();
  };

  return (
    <div className="hv-band-stage">
      <div className="hv-band-viewport" ref={viewport} role="group" aria-label={label}>
        <div className="hv-band-track" ref={track}>
          {[0, 1, 2].map((copy) => (
            <div className="hv-band-set" key={copy} aria-hidden={copy === 0 ? undefined : true}>
              {items.map((item, index) =>
                // the strip holds three copies of the same set, so the key carries the copy number
                cloneElement(renderItem(item, copy, index), { key: copy + "-" + (item && item.id != null ? item.id : index) }),
              )}
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="hv-band-arrow hv-band-arrow-start"
        aria-label="المنتج السابق"
        onClick={press(-1)}
      >
        <span aria-hidden="true">{"\u203A"}</span>
      </button>
      <button
        type="button"
        className="hv-band-arrow hv-band-arrow-end"
        aria-label="المنتج التالي"
        onClick={press(1)}
      >
        <span aria-hidden="true">{"\u2039"}</span>
      </button>
    </div>
  );
}
