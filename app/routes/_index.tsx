import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";
import { useEffect, useState } from "react";
import { Link } from "react-router";

import { LuxeCard, type LuxePiece } from "~/components/LuxeCard";
import {
  CATEGORY_ORDER,
  CATEGORY_TILES,
  EDIT,
  FILMSTRIP,
  HERO_SLIDES,
  HOUSE_PICKS,
  type EditorialPick,
} from "~/lib/editorial";
import { formatPrice } from "~/lib/money";
import { storefrontClientContext } from "~/lib/storefront";
import { getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/_index";

const HOME_QUERY = gql(`
  query Home($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 60, sortKey: BEST_SELLING) {
      nodes {
        handle
        title
        productType
        availableForSale
        images(first: 6) {
          nodes {
            url
            altText
          }
        }
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
        }
        selectedOrFirstAvailableVariant {
          id
          availableForSale
        }
      }
    }
  }
`);

export function meta({ matches }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  return [
    { title: `${shopName} — Gold and pearl jewelry, made to be worn every day` },
    {
      name: "description",
      content:
        "Ellavoir designs gold-tone and baroque pearl jewelry: necklaces, earrings, rings and bracelets from $39, with free tracked shipping on orders over $50.",
    },
  ];
}

type Img = { url: string; altText: string | null };
type Piece = LuxePiece & { type: string };

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => {
  const storefrontClient = context.get(storefrontClientContext);
  const { data } = await storefrontClient.graphql(HOME_QUERY);
  const pieces: Piece[] = (data?.products.nodes ?? []).map((node) => ({
    handle: node.handle,
    title: node.title,
    type: node.productType,
    images: node.images.nodes.map((image) => ({ url: image.url, altText: image.altText ?? null })),
    price: {
      amount: node.priceRange.minVariantPrice.amount,
      currencyCode: node.priceRange.minVariantPrice.currencyCode,
    },
    variantId: node.selectedOrFirstAvailableVariant?.id ?? null,
    available: Boolean(
      node.availableForSale && node.selectedOrFirstAvailableVariant?.availableForSale,
    ),
  }));
  return { pieces };
});

function sized(url: string, width: number) {
  return `${url}${url.includes("?") ? "&" : "?"}width=${width}`;
}

function pick(pieces: Piece[], p: EditorialPick): { piece: Piece; image: Img } | null {
  const piece = pieces.find((item) => item.handle === p.handle);
  if (!piece) return null;
  const image = piece.images[p.image] ?? piece.images[piece.images.length - 1];
  return image ? { piece, image } : null;
}

function Arrow() {
  return (
    <span className="arrow" aria-hidden="true">
      →
    </span>
  );
}

/* ─── 1. Cinematic hero: the pieces as worn, one after another ── */

const SLIDE_MS = 6500;

function Hero({ pieces }: { pieces: Piece[] }) {
  const slides = HERO_SLIDES.map((p) => pick(pieces, p)).filter(
    (slide): slide is { piece: Piece; image: Img } => Boolean(slide),
  );
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setActive((active + 1) % slides.length), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [active, paused, slides.length]);

  const current = slides[active];

  return (
    <section aria-labelledby="hero-title" className="hero">
      <div className="hero-stage" aria-hidden="true">
        {slides.map((slide, index) => (
          <div
            key={slide.piece.handle}
            className={`hero-slide ${index === active ? "is-active" : ""}`}
          >
            <img
              src={sized(slide.image.url, 2000)}
              alt=""
              width={2000}
              height={2000}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
            />
          </div>
        ))}
        <div className="hero-scrim" />
      </div>

      <div className="hero-content">
        <div className="hero-copy" data-reveal>
          <p className="caps">Ellavoir · Fine fashion jewelry</p>
          <h1 id="hero-title" className="hero-title">
            <span className="line">
              <span>Jewelry made to</span>
            </span>{" "}
            <span className="line">
              <span className="sheen">be worn every day</span>
            </span>
          </h1>
          <p className="hero-sub">
            Gold-tone pieces and baroque pearls from $39. Free tracked shipping over $50.
          </p>
          <div className="hero-actions">
            <Link to="/collections/all" className="btn btn-ivory">
              Shop the collection <Arrow />
            </Link>
            <a href="#collection" className="hero-link">
              Bestsellers
            </a>
          </div>
        </div>

        {current ? (
          <div className="hero-foot">
            <div className="hero-dots" role="group" aria-label="Choose a photograph">
              {slides.map((slide, index) => (
                <button
                  key={slide.piece.handle}
                  type="button"
                  className={`hero-dot ${index === active ? "is-active" : ""} ${paused ? "is-paused" : ""}`}
                  aria-label={`Show ${slide.piece.title}`}
                  aria-pressed={index === active}
                  onClick={() => setActive(index)}
                >
                  <span style={{ animationDuration: `${SLIDE_MS}ms` }} />
                </button>
              ))}
              <button
                type="button"
                className="hero-pause caps"
                onClick={() => setPaused(!paused)}
                aria-label={paused ? "Play the slideshow" : "Pause the slideshow"}
              >
                {paused ? "Play" : "Pause"}
              </button>
            </div>
            <Link
              to={`/products/${current.piece.handle}`}
              className="hero-caption"
              key={current.piece.handle}
            >
              <span className="caps">Worn here</span>
              <span className="hero-caption-name">{current.piece.title}</span>
              <span>{formatPrice(current.piece.price)}</span>
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* ─── 2. Trust, said once and quietly ── */

function TrustStrip() {
  const items = [
    "Free tracked shipping over $50",
    "Delivered worldwide, duties included",
    "Packed in the Ellavoir box",
    "Secure checkout",
  ];
  return (
    <section aria-label="Shopping with Ellavoir" className="trust">
      <ul role="list" className="trust-row">
        {items.map((item) => (
          <li key={item} className="caps">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ─── 3. Shop by category ── */

function Categories({ pieces }: { pieces: Piece[] }) {
  return (
    <section aria-labelledby="cat-title" className="categories">
      <div className="section-head" data-reveal>
        <p className="caps text-accent">Shop by piece</p>
        <h2 id="cat-title">Find what she reaches for</h2>
      </div>
      <ul role="list" className="cat-grid" data-reveal>
        {CATEGORY_TILES.map((tile) => {
          const found = pick(pieces, tile.pick);
          return (
            <li key={tile.to}>
              <Link to={tile.to} className="cat-tile" data-cursor="Discover">
                <span className="cat-frame">
                  {found ? (
                    <img
                      src={sized(found.image.url, 900)}
                      alt=""
                      width={900}
                      height={1200}
                      loading="lazy"
                    />
                  ) : null}
                </span>
                <span className="cat-label">
                  <span className="cat-name">{tile.label}</span>
                  <span className="caps">Discover</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ─── 3b. An editorial band: the house's words, drifting ── */

const BAND = ["Gold", "Pearl", "Ella", "Voir", "Worn every day"];

function Band() {
  return (
    <section aria-label="Ellavoir" className="band">
      <div className="band-track" aria-hidden="true">
        {[0, 1].map((copy) => (
          <p key={copy} className="band-row">
            {BAND.map((word) => (
              <span key={`${copy}-${word}`}>
                <em>{word}</em>
                <svg viewBox="0 0 64 48" className="band-gem">
                  <path d="M17 2 H47 L62 14 L32 46 L2 14 Z" />
                </svg>
              </span>
            ))}
          </p>
        ))}
      </div>
    </section>
  );
}

/* ─── 4. The collection: a jeweller's case with tabs ── */

const TABS = ["All", ...CATEGORY_ORDER] as const;

function Collection({ pieces }: { pieces: Piece[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const inTab = tab === "All" ? pieces : pieces.filter((piece) => piece.type === tab);
  const list = inTab.slice(0, 8);
  const target = tab === "All" ? "/collections/all" : `/collections/${tab.toLowerCase()}`;

  return (
    <section id="collection" aria-labelledby="collection-title" className="collection">
      <div className="section-head" data-reveal>
        <p className="caps text-accent">Most loved</p>
        <h2 id="collection-title">The collection</h2>
      </div>
      <div role="tablist" aria-label="Filter the collection" className="tabs">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            className="tab"
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={tab} key={tab} className="luxe-grid">
        {list.map((piece, index) => (
          <LuxeCard key={piece.handle} piece={piece} index={index} priority={index < 4} />
        ))}
      </div>
      <div className="collection-more">
        <Link to={target} className="btn btn-ink">
          View all {inTab.length} {tab === "All" ? "pieces" : tab.toLowerCase()} <Arrow />
        </Link>
      </div>
    </section>
  );
}

/* ─── 5. An edit: shop the look ── */

function Edit({ pieces }: { pieces: Piece[] }) {
  const hero = pick(pieces, EDIT.pick);
  const items = EDIT.handles
    .map((handle) => pieces.find((piece) => piece.handle === handle))
    .filter((piece): piece is Piece => Boolean(piece));
  if (!hero || items.length === 0) return null;
  return (
    <section aria-labelledby="edit-title" className="edit">
      <div className="edit-photo" data-reveal-self>
        <img
          src={sized(hero.image.url, 1600)}
          alt={`${hero.piece.title}, worn`}
          width={1600}
          height={2000}
          loading="lazy"
        />
      </div>
      <div className="edit-side">
        <div data-reveal>
          <p className="caps text-accent">Shop the look</p>
          <h2 id="edit-title" className="edit-title">
            {EDIT.title}
          </h2>
          <p className="edit-text">{EDIT.text}</p>
        </div>
        <div className="edit-items">
          {items.map((piece, index) => (
            <LuxeCard key={piece.handle} piece={piece} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── 6. The pieces as worn, drifting past ── */

function Filmstrip({ pieces }: { pieces: Piece[] }) {
  const frames = FILMSTRIP.map((p) => pick(pieces, p)).filter(
    (frame): frame is { piece: Piece; image: Img } => Boolean(frame),
  );
  if (frames.length < 4) return null;
  return (
    <section aria-labelledby="worn-title" className="filmstrip">
      <div className="section-head" data-reveal>
        <p className="caps text-accent">On her</p>
        <h2 id="worn-title">As it is worn</h2>
      </div>
      <div className="filmstrip-track">
        {[0, 1].map((copy) => (
          <ul key={copy} role="list" className="filmstrip-row" aria-hidden={copy === 1}>
            {frames.map(({ piece, image }) => (
              <li key={`${copy}-${piece.handle}`}>
                <Link
                  to={`/products/${piece.handle}`}
                  className="filmstrip-frame"
                  data-cursor="View"
                  tabIndex={copy === 1 ? -1 : undefined}
                >
                  <img
                    src={sized(image.url, 700)}
                    alt={copy === 1 ? "" : (image.altText ?? `${piece.title}, worn`)}
                    width={700}
                    height={875}
                    loading="lazy"
                  />
                  <span className="filmstrip-caption">
                    <span className="font-heading">{piece.title}</span>
                    <span>{formatPrice(piece.price)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}

/* ─── 7. The house: what the name means ── */

function House({ pieces }: { pieces: Piece[] }) {
  const left = pick(pieces, HOUSE_PICKS.left);
  const right = pick(pieces, HOUSE_PICKS.right);
  return (
    <section aria-labelledby="house-title" className="house">
      <div className="house-photo house-photo-left" data-reveal-self>
        {left ? (
          <img
            src={sized(left.image.url, 900)}
            alt={`${left.piece.title}, worn`}
            width={900}
            height={1125}
            loading="lazy"
          />
        ) : null}
      </div>
      <div className="house-text" data-reveal>
        <p className="caps text-accent">The house</p>
        <h2 id="house-title" className="house-title">
          Ella, her. Voir, to see.
        </h2>
        <p>
          Our name joins two words and one idea: jewelry that is noticed quietly. Warm gold
          tones, baroque pearls whose shapes are never quite the same, and fine chains that sit
          close to the skin.
        </p>
        <p>
          Every order is packed in the Ellavoir box and sent with tracking, ready to keep or to
          give.
        </p>
        <p>
          <Link to="/collections/all" className="text-link">
            Discover the collection <Arrow />
          </Link>
        </p>
      </div>
      <div className="house-photo house-photo-right" data-reveal-self>
        {right ? (
          <img
            src={sized(right.image.url, 900)}
            alt={`${right.piece.title}, worn`}
            width={900}
            height={1125}
            loading="lazy"
          />
        ) : null}
      </div>
    </section>
  );
}

/* ─── 8. The promise, drawn ── */

function DrawRoute() {
  return (
    <svg viewBox="0 0 320 200" className="promise-art" aria-hidden="true">
      <path className="draw" pathLength={1} d="M30 160 C 90 40, 230 40, 290 150" />
      <path className="draw dotted" pathLength={1} d="M30 172 H 290" />
      <circle className="draw" pathLength={1} cx="30" cy="160" r="6" />
      <path className="draw" pathLength={1} d="M290 128 a14 14 0 1 1 0.1 0 M290 142 L290 162" />
      <g className="parcel">
        <rect x="-11" y="-9" width="22" height="18" />
        <path d="M-11 -2 H11 M0 -9 V9" />
      </g>
    </svg>
  );
}

function DrawBox() {
  return (
    <svg viewBox="0 0 320 200" className="promise-art" aria-hidden="true">
      <path className="draw" pathLength={1} d="M100 96 H220 V178 H100 Z" />
      <path className="draw" pathLength={1} d="M160 96 V178" />
      <g className="lid">
        <path className="draw" pathLength={1} d="M92 78 H228 V96 H92 Z" />
        <path
          className="draw"
          pathLength={1}
          d="M160 78 C 140 50, 118 62, 136 78 M160 78 C 180 50, 202 62, 184 78"
        />
      </g>
      <g className="spark">
        <path d="M160 34 l9 7 -9 13 -9 -13 z" />
      </g>
    </svg>
  );
}

function DrawLock() {
  return (
    <svg viewBox="0 0 320 200" className="promise-art" aria-hidden="true">
      <path className="draw" pathLength={1} d="M120 100 H200 V176 H120 Z" />
      <path className="draw shackle" pathLength={1} d="M136 100 V78 a24 24 0 0 1 48 0 V100" />
      <circle className="draw" pathLength={1} cx="160" cy="132" r="7" />
      <path className="draw" pathLength={1} d="M160 139 V152" />
      <g className="card">
        <rect x="214" y="58" width="70" height="44" />
        <path d="M214 70 H284 M224 90 H246" />
      </g>
    </svg>
  );
}

const PLEDGES = [
  {
    title: "Tracked to your door",
    text: "Every parcel leaves with a tracking number and arrives in 3–12 business days, wherever you are, with duties included.",
    details: ["Free on orders over $50", "Flat $8.99 below $50", "Tracking sent by email"],
    art: <DrawRoute />,
  },
  {
    title: "Wrapped to be given",
    text: "Each piece travels in packaging printed with our name, ready to keep or to hand to someone else.",
    details: ["The Ellavoir box", "Packed piece by piece", "No price inside the parcel"],
    art: <DrawBox />,
  },
  {
    title: "Paid in confidence",
    text: "Checkout runs on Shopify's secure checkout. Pay with PayPal, or with your card through PayPal.",
    details: [
      "Visa, Mastercard, Amex, Discover",
      "Prices in US dollars",
      "Your card details never touch this site",
    ],
    art: <DrawLock />,
  },
];

function PromiseSection() {
  return (
    <section aria-labelledby="promise-title" className="promise">
      <div className="section-head" data-reveal>
        <p className="caps text-champagne">With every order</p>
        <h2 id="promise-title">The Ellavoir promise</h2>
      </div>
      <ol className="promise-grid">
        {PLEDGES.map((pledge) => (
          <li key={pledge.title} className="promise-card" data-reveal>
            {pledge.art}
            <h3 className="font-heading promise-title">{pledge.title}</h3>
            <p className="promise-text">{pledge.text}</p>
            <ul role="list" className="promise-details">
              {pledge.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ─── 9. Questions ── */

const FAQ: [string, string][] = [
  [
    "How long does delivery take?",
    "Each piece is prepared and dispatched within a few days, then travels with tracking. Most orders arrive within 3–12 business days depending on destination, duties included, and the tracking number reaches you by email as soon as it ships.",
  ],
  [
    "Is shipping free?",
    "Yes, on every order of $50 or more. Below $50, delivery is a flat $8.99 whatever you order.",
  ],
  [
    "What are the pieces made of?",
    "Most of the collection is plated in gold over a base metal and set with pearls, crystal or stone. Each product page lists the materials of that piece.",
  ],
  [
    "How should I care for my jewelry?",
    "Put it on last and take it off first: keep it away from perfume, lotion, chlorine and the shower. Wipe it with a soft dry cloth and store each piece on its own so chains do not tangle.",
  ],
  [
    "How can I pay?",
    "Checkout accepts PayPal, and Visa, Mastercard, American Express or Discover through PayPal, without opening an account. All prices are in US dollars.",
  ],
  [
    "Can I return a piece?",
    "Our returns policy sets out the time you have and how to send a piece back. Write to hello@ellavoir.com with your order number and we will guide you.",
  ],
];

function Questions() {
  return (
    <section aria-labelledby="faq-title" className="faq">
      <div className="faq-intro" data-reveal>
        <p className="caps text-accent">Client care</p>
        <h2 id="faq-title" className="faq-title">
          Questions, answered
        </h2>
        <p className="text-on-surface-secondary">
          Anything else? Write to{" "}
          <a href="mailto:hello@ellavoir.com" className="underline underline-offset-4">
            hello@ellavoir.com
          </a>{" "}
          and we will gladly help.
        </p>
      </div>
      <div className="faq-list">
        {FAQ.map(([question, answer]) => (
          <details key={question} className="faq-item" name="faq">
            <summary>
              <span>{question}</span>
              <span className="faq-plus" aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { pieces } = loaderData;
  return (
    <main className="home flex-1" id="main-content" tabIndex={-1}>
      <Hero pieces={pieces} />
      <TrustStrip />
      <Categories pieces={pieces} />
      <Collection pieces={pieces} />
      <Band />
      <Edit pieces={pieces} />
      <Filmstrip pieces={pieces} />
      <House pieces={pieces} />
      <PromiseSection />
      <Questions />
    </main>
  );
}
