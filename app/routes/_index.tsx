import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";
import { useState } from "react";
import { Link } from "react-router";

import { EllavoirLogo } from "~/components/EllavoirLogo";
import { PaymentMarks } from "~/components/PaymentMarks";
import { useCartForm } from "~/lib/cart";
import { openCartDrawer } from "~/lib/cart-drawer";
import {
  ABOUT_FIGURE,
  ABOUT_PICK,
  CATEGORY_ORDER,
  FILMSTRIP,
  HERO_PANELS,
  MATERIALS,
  materialOf,
  type EditorialPick,
} from "~/lib/editorial";
import { formatPrice } from "~/lib/money";
import { NAV_LINKS } from "~/lib/nav";
import { storefrontClientContext } from "~/lib/storefront";
import { getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/_index";

const HOME_QUERY = gql(`
  query Home($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 60, sortKey: BEST_SELLING) {
      nodes {
        id
        handle
        title
        productType
        description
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
type Money = { amount: string; currencyCode: string };
type Piece = {
  id: string;
  handle: string;
  title: string;
  type: string;
  material: string;
  description: string;
  images: Img[];
  price: Money;
  variantId: string | null;
  available: boolean;
};

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => {
  const storefrontClient = context.get(storefrontClientContext);
  const { data } = await storefrontClient.graphql(HOME_QUERY);
  const pieces: Piece[] = (data?.products.nodes ?? []).map((node) => ({
    id: node.id,
    handle: node.handle,
    title: node.title,
    type: node.productType,
    material: materialOf(node.title),
    description: firstSentences(node.description, 220),
    images: node.images.nodes.map((image) => ({ url: image.url, altText: image.altText ?? null })),
    price: node.priceRange.minVariantPrice as Money,
    variantId: node.selectedOrFirstAvailableVariant?.id ?? null,
    available: Boolean(
      node.availableForSale && node.selectedOrFirstAvailableVariant?.availableForSale,
    ),
  }));
  return { pieces };
});

function firstSentences(text: string, max: number) {
  const clean = text.replace(/\s+/g, " ").replace(/^description\s*/i, "").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const stop = cut.lastIndexOf(". ");
  return stop > 60 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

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

/* ─── 1. The monument: the name split to two corners, the pieces passing between ── */

function Monument({ pieces }: { pieces: Piece[] }) {
  const panels = HERO_PANELS.map((panel) => ({ ...panel, found: pick(pieces, panel.pick) }));

  return (
    <section aria-labelledby="home-title" className="monument">
      <h1 id="home-title" className="sr-only">
        Ellavoir: gold and pearl jewelry, made to be worn every day
      </h1>
      {/* The two halves of the name stay pinned to opposite corners while the panels pass. */}
      <div className="monument-track" aria-hidden="true">
        <div className="monument-pin">
          <EllavoirLogo part="ella" decorative className="monument-ella" />
          <EllavoirLogo part="voir" decorative className="monument-voir" />
        </div>
      </div>

      {panels.map((panel, index) => (
        <div key={panel.pick.handle} className={`monument-panel monument-panel-${index + 1}`}>
          <div className="monument-photo bg-surface-secondary" data-reveal-self>
            {panel.found ? (
              <img
                src={sized(panel.found.image.url, 1400)}
                alt={panel.found.image.altText ?? `${panel.found.piece.title}, worn`}
                width={1400}
                height={1400}
                className={index === 0 ? "drift" : undefined}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
              />
            ) : null}
          </div>
          <div className="monument-copy" data-reveal>
            <p className="font-heading monument-line">{panel.line}</p>
            {index === 0 ? (
              <>
                <p className="monument-sub mt-5 max-w-[36ch]">
                  Necklaces, earrings, rings and bracelets from $39, with free tracked shipping
                  over $50.
                </p>
                <div className="mt-6 md:mt-8">
                  <Link to={panel.link.to} className="btn btn-ink">
                    {panel.link.label} <Arrow />
                  </Link>
                </div>
              </>
            ) : (
              <div className="mt-6">
                <Link to={panel.link.to} className="text-link">
                  {panel.link.label}
                  {panel.found ? `, ${formatPrice(panel.found.piece.price)}` : ""} <Arrow />
                </Link>
              </div>
            )}
          </div>
          {index === 0 ? (
            <nav aria-label="Shop by category" className="monument-links">
              {NAV_LINKS.slice(0, 4).map((item) => (
                <Link key={item.to} to={item.to}>
                  {item.label}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>
      ))}
    </section>
  );
}

/* ─── 2. The live thing: choose pearl, gold or stone and see the piece ── */

function AddToBag({ piece }: { piece: Piece }) {
  const { formProps, register } = useCartForm();
  if (!piece.variantId || !piece.available) {
    return (
      <span className="btn btn-tone showcase-cell opacity-70" aria-disabled="true">
        Sold out
      </span>
    );
  }
  return (
    <form {...formProps({ beforeSubmit: openCartDrawer })} className="w-full">
      <input type="hidden" {...register("merchandiseId", { value: piece.variantId })} />
      <input type="hidden" name="quantity" value="1" />
      <button {...register("add")} className="btn btn-ink showcase-cell">
        Add to bag · {formatPrice(piece.price)}
      </button>
    </form>
  );
}

function Showcase({ pieces }: { pieces: Piece[] }) {
  const groups = MATERIALS.map((material) => ({
    name: material.name,
    items: material.handles
      .map((handle) => pieces.find((piece) => piece.handle === handle))
      .filter((piece): piece is Piece => Boolean(piece)),
  })).filter((group) => group.items.length > 0);
  const [groupIndex, setGroupIndex] = useState(0);
  const [itemIndex, setItemIndex] = useState(0);
  if (groups.length === 0) return null;
  const group = groups[Math.min(groupIndex, groups.length - 1)];
  const piece = group.items[itemIndex % group.items.length];
  const image = piece.images[0];

  return (
    <section aria-labelledby="showcase-title" className="showcase">
      <div className="showcase-plate">
        {image ? (
          <img
            key={piece.handle}
            src={sized(image.url, 1200)}
            alt={image.altText ?? piece.title}
            width={1200}
            height={1200}
            className="showcase-image"
            loading="lazy"
          />
        ) : null}
      </div>
      <div className="showcase-side">
        <div>
          <h2 id="showcase-title" className="type-heading-xl">
            Pearl, gold or stone
          </h2>
          <div role="tablist" aria-label="Choose a material" className="showcase-tabs">
            {groups.map((item, index) => (
              <button
                key={item.name}
                type="button"
                role="tab"
                aria-selected={index === groupIndex}
                className="showcase-tab"
                onClick={() => {
                  setGroupIndex(index);
                  setItemIndex(0);
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>

        <div role="tabpanel" aria-live="polite" key={piece.handle} className="showcase-piece">
          <p className="text-on-surface-secondary">
            {piece.type} · {(itemIndex % group.items.length) + 1} of {group.items.length}
          </p>
          <h3 className="font-heading showcase-name">
            <Link to={`/products/${piece.handle}`}>{piece.title}</Link>
          </h3>
          {piece.description ? <p className="mt-6 max-w-[44ch]">{piece.description}</p> : null}
          {group.items.length > 1 ? (
            <div className="mt-6 flex flex-wrap gap-6">
              <button
                type="button"
                className="text-link"
                onClick={() =>
                  setItemIndex((itemIndex - 1 + group.items.length) % group.items.length)
                }
              >
                Previous piece
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => setItemIndex((itemIndex + 1) % group.items.length)}
              >
                Next piece <Arrow />
              </button>
            </div>
          ) : null}
        </div>

        <div className="showcase-cells">
          <AddToBag piece={piece} />
          <Link to={`/products/${piece.handle}`} className="btn btn-ivory showcase-cell">
            See every detail
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ─── 2b. The pieces as worn, drifting past ── */

function Filmstrip({ pieces }: { pieces: Piece[] }) {
  const frames = FILMSTRIP.map((p) => pick(pieces, p)).filter(
    (frame): frame is { piece: Piece; image: Img } => Boolean(frame),
  );
  if (frames.length < 4) return null;
  return (
    <section aria-labelledby="worn-title" className="filmstrip">
      <div className="filmstrip-head" data-reveal>
        <h2 id="worn-title" className="type-heading-xl">
          As it is worn
        </h2>
        <Link to="/collections/all" className="text-link">
          Shop every piece <Arrow />
        </Link>
      </div>
      <div className="filmstrip-track">
        {[0, 1].map((copy) => (
          <ul key={copy} role="list" className="filmstrip-row" aria-hidden={copy === 1}>
            {frames.map(({ piece, image }) => (
              <li key={`${copy}-${piece.handle}`}>
                <Link
                  to={`/products/${piece.handle}`}
                  className="filmstrip-frame"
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

/* ─── 3. The collection as a jeweller's price list ── */

function PriceList({ pieces }: { pieces: Piece[] }) {
  const groups = CATEGORY_ORDER.map((type) => ({
    type,
    items: pieces
      .filter((piece) => piece.type === type)
      .sort((a, b) => Number(b.price.amount) - Number(a.price.amount)),
  })).filter((group) => group.items.length > 0);
  const [preview, setPreview] = useState<Piece | null>(null);
  const shown = preview ?? groups[0]?.items[0] ?? null;

  return (
    <section aria-labelledby="list-title" className="pricelist">
      <div className="pricelist-head" data-reveal>
        <h2 id="list-title" className="type-heading-xl">
          The full collection
        </h2>
        <p className="max-w-[44ch]">
          Every piece we make, with its price. Select a name to see the piece up close.
        </p>
      </div>
      <div className="pricelist-body">
        <div className="pricelist-table">
          {groups.map((group) => (
            <div key={group.type} className="pricelist-group">
              <h3 className="pricelist-type">
                <Link to={`/collections/${group.type.toLowerCase()}`}>{group.type}</Link>
              </h3>
              <ul role="list">
                {group.items.map((piece) => (
                  <li key={piece.handle}>
                    <Link
                      to={`/products/${piece.handle}`}
                      className="pricelist-row"
                      onMouseEnter={() => setPreview(piece)}
                      onFocus={() => setPreview(piece)}
                    >
                      <span className="pricelist-name">{piece.title}</span>
                      <span className="pricelist-material">{piece.material}</span>
                      <span className="pricelist-price">{formatPrice(piece.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="pricelist-preview" aria-hidden="true">
          {shown?.images[0] ? (
            <figure>
              <div className="pricelist-frame">
                <img
                  key={shown.handle}
                  src={sized(shown.images[0].url, 900)}
                  alt=""
                  width={900}
                  height={900}
                  className="pricelist-image"
                  loading="lazy"
                />
              </div>
              <figcaption>
                <span>{shown.title}</span>
                <span>{formatPrice(shown.price)}</span>
              </figcaption>
            </figure>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/* ─── 4. The house: the name explained, the portrait set as a drop capital ── */

function House({ pieces }: { pieces: Piece[] }) {
  const portrait = pick(pieces, ABOUT_PICK);
  const figure = pick(pieces, ABOUT_FIGURE);
  return (
    <section aria-labelledby="house-title" className="house">
      <div className="house-facts" data-reveal>
        <p>
          <span className="block">Ships worldwide</span>
          <span className="text-on-surface-secondary block">Tracked, 5–10 business days</span>
        </p>
        <p>
          <span className="block">From $39</span>
          <span className="text-on-surface-secondary block">Free shipping over $50</span>
        </p>
        <p>
          <span className="block">Write to us</span>
          <a href="mailto:hello@ellavoir.com" className="text-on-surface-secondary block underline">
            hello@ellavoir.com
          </a>
        </p>
      </div>
      <div className="house-text" data-reveal>
        <h2 id="house-title" className="type-heading-xl">
          The name, explained
        </h2>
        <p className="house-statement">
          {portrait ? (
            <img
              src={sized(portrait.image.url, 500)}
              alt={portrait.image.altText ?? `${portrait.piece.title}, worn`}
              width={500}
              height={500}
              className="house-portrait"
              loading="lazy"
            />
          ) : null}
          Ellavoir joins two words: ella, her, and voir, to see. We make jewelry that is noticed
          quietly: warm gold tones, baroque pearls whose shapes are never quite the same, and fine
          chains that sit close to the skin.
        </p>
        <p className="house-statement text-on-surface-secondary">
          Every order is packed in the Ellavoir box and sent with tracking, ready to keep or to
          give.
        </p>
      </div>
      {figure ? (
        <figure className="house-figure" data-reveal-self>
          <img
            src={sized(figure.image.url, 900)}
            alt={figure.image.altText ?? `${figure.piece.title}, worn`}
            width={900}
            height={1125}
            loading="lazy"
          />
          <figcaption>
            <Link to={`/products/${figure.piece.handle}`}>{figure.piece.title}</Link>
            <span>{formatPrice(figure.piece.price)}</span>
          </figcaption>
        </figure>
      ) : null}
    </section>
  );
}

/* ─── 5. The promise, drawn: each pledge animates as it comes into view ── */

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
        <path className="draw" pathLength={1} d="M160 78 C 140 50, 118 62, 136 78 M160 78 C 180 50, 202 62, 184 78" />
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
    text: "Every parcel leaves with a tracking number and arrives in 5–10 business days, wherever you are.",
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
    details: ["PayPal, Visa, Mastercard", "Prices in US dollars", "Your details never touch this site"],
    art: <DrawLock />,
  },
];

function PromiseSection() {
  return (
    <section aria-labelledby="promise-title" className="promise">
      <div className="promise-head" data-reveal>
        <h2 id="promise-title" className="type-heading-xl">
          The Ellavoir promise
        </h2>
        <p className="text-champagne max-w-[40ch]">
          Three things we keep to with every order, from the moment you choose a piece.
        </p>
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
      <PaymentMarks tone="dark" className="promise-pay" />
    </section>
  );
}

/* ─── 6. Questions ── */

const FAQ: [string, string][] = [
  [
    "How long does delivery take?",
    "Each piece is prepared and dispatched within a few days, then travels with tracking. Most orders arrive within 5–10 business days, and the tracking number reaches you by email as soon as it ships.",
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
    "Checkout accepts PayPal, and Visa or Mastercard through PayPal without opening an account. All prices are in US dollars.",
  ],
  [
    "Can I return a piece?",
    "Our returns policy sets out the time you have and how to send a piece back. Write to hello@ellavoir.com with your order number and we will guide you.",
  ],
];

function Questions() {
  return (
    <section aria-labelledby="faq-title" className="faq">
      <h2 id="faq-title" className="faq-title font-heading">
        Questions, answered
      </h2>
      <div className="faq-list">
        {FAQ.map(([question, answer]) => (
          <details key={question} className="faq-item" name="faq">
            <summary>
              <span>{question}</span>
              <span className="faq-chevron" aria-hidden="true" />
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
      <Monument pieces={pieces} />
      <Showcase pieces={pieces} />
      <Filmstrip pieces={pieces} />
      <PriceList pieces={pieces} />
      <House pieces={pieces} />
      <PromiseSection />
      <Questions />
    </main>
  );
}
