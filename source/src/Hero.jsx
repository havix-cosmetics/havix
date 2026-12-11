import emblem from "./photos/havix-emblem.webp";

// the hero mark is drawn at 70px, so it takes the 128px copy the publish step writes
const emblemSmall = emblem.replace(/havix-emblem[^/]*\.webp$/, "emblem-128.webp");

// Home hero (poster layout). One offer line, one CTA, brand mark on top.
const fmt = (n) => n.toLocaleString("en-US");

// cheapest 1-litre protein, using the discounted price when there is one
function fromPrice(products) {
  const list = products
    .filter((p) => p.cat === "البروتينات" && p.size === "1 لتر")
    .map((p) => (p.offer != null && p.offer < p.price ? p.offer : p.price))
    .filter((n) => typeof n === "number");
  return list.length ? Math.min(...list) : null;
}

export default function Hero({ waHref, products = [], sections = 0, activity = null }) {
  const from = fromPrice(products);
  const count = products.length;
  return (
    <section className="hvA2" aria-labelledby="hv-hero-title">
      <div className="hvA2-in">
        <img
          className="hvA2-emblem"
          src={emblem}
          srcSet={`${emblemSmall} 128w, ${emblem} 320w`}
          sizes="108px"
          alt="HAVIX"
          width="96"
          height="96"
          onError={(e) => {
            const el = e.currentTarget;
            if (!el.dataset.emblemFallback) {
              el.dataset.emblemFallback = "1";
              el.src = emblem;
            }
          }}
        />
        <p className="hvA2-kicker">
          <span dir="ltr">HAVIX</span> <i aria-hidden="true">·</i> كتالوج 2026
        </p>
        <h1 className="hvA2-title" id="hv-hero-title">
          بروتينات وأجهزة<em>ومستلزمات صالونات</em>
        </h1>
        {from != null && (
          <div className="hvA2-offer">
            <b>من {fmt(from)} ج.م</b>
            <span>للبروتين 1 لتر</span>
          </div>
        )}
        <p className="hvA2-sub">
          {fmt(count)} منتج في {fmt(sections)} قسم، بسعر واضح على كل منتج.
          تختار، تحط في السلة، وتطلب على واتساب. توصيل لكل محافظات مصر.
        </p>
        <div className="hvA2-cta">
          <a className="hvA2-btn" href={waHref} target="_blank" rel="noreferrer">اطلب على واتساب</a>
          <a className="hvA2-link" href="#products">تصفح الكتالوج</a>
        </div>
        {activity && (
          <p className="hvA2-activity" role="status" dir="auto">
            <i aria-hidden="true" />
            {activity}
          </p>
        )}
        <ul className="hvA2-stats">
          <li><b>{fmt(count)}</b><span>منتج</span></li>
          <li><b>{fmt(sections)}</b><span>قسم</span></li>
          <li><b>27</b><span>محافظة</span></li>
          <li><b>1 دقيقة</b><span>للطلب</span></li>
        </ul>
      </div>
    </section>
  );
}
