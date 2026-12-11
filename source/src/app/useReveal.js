import * as _ from "react";

// useLayoutEffect on the client, useEffect on the server: the same hook either way, so the
// prerendered page and the hydrated one have the same hook order and the build stays quiet.
const useIso = typeof window > "u" || globalThis.__PRERENDER__ ? _.useEffect : _.useLayoutEffect;

// The reveal-on-scroll hooks: one arms a single element, the other watches every
// [data-reveal] inside a root. Both respect prefers-reduced-motion and show the content
// immediately when there is no IntersectionObserver.
export function useStageReveal() {
  const e = _.useRef(null);
  return (
    useIso(() => {
      const t = e.current;
      if (
        !t ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        typeof IntersectionObserver > "u" ||
        t.getBoundingClientRect().top < window.innerHeight * 0.9
      )
        return;
      t.dataset.stage = "armed";
      const n = new IntersectionObserver(
        (r) => {
          r.some((l) => l.isIntersecting) &&
            ((t.dataset.stage = "in"), n.disconnect());
        },
        { threshold: 0.15 },
      );
      return (n.observe(t), () => n.disconnect());
    }, []),
    e
  );
}

export function useReveal(e) {
  const t = _.useRef(null),
    n = _.useRef(null),
    r = _.useRef(!0);
  return (
    _.useEffect(() => {
      const l = t.current;
      if (!l) return;
      if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        typeof IntersectionObserver > "u"
      ) {
        l.querySelectorAll("[data-reveal]").forEach((a) =>
          a.classList.add("hv-in", "hv-instant"),
        );
        return;
      }
      n.current ||
        (n.current = new IntersectionObserver(
          (a) => {
            (a.forEach((c) => {
              var v;
              c.isIntersecting &&
                (c.target.classList.add("hv-in"),
                r.current && c.target.classList.add("hv-instant"),
                (v = n.current) == null || v.unobserve(c.target));
            }),
              (r.current = !1));
          },
          { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
        ));
      const s = () => {
        Array.from(l.querySelectorAll("[data-reveal]:not(.hv-in)")).forEach(
          (c) => {
            var v;
            return (v = n.current) == null ? void 0 : v.observe(c);
          },
        );
      };
      s();
      const o = new MutationObserver(s);
      return (
        o.observe(l, { childList: !0, subtree: !0 }),
        () => o.disconnect()
      );
    }, [e]),
    _.useEffect(
      () => () => {
        var l;
        return (l = n.current) == null ? void 0 : l.disconnect();
      },
      [],
    ),
    t
  );
}
