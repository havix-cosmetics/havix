import * as _ from "react";

// The header tucks away while the visitor scrolls down and comes back on the way up.
export function useHideOnScrollDown() {
  const [hidden, setHidden] = _.useState(false);
  _.useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 8) return;
      setHidden(y > lastY && y > 120);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}
