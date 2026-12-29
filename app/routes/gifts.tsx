import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";
import { Link, useSearchParams } from "react-router";

import { LuxeCard } from "~/components/LuxeCard";
import { toLuxePiece } from "~/lib/luxe-query";
import { storefrontClientContext } from "~/lib/storefront";
import { formatPageTitle, getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/gifts";

const GIFTS_QUERY = gql(`
  query GiftEdit($country: CountryCode, $language: LanguageCode)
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

const TIERS = [
  { id: "under-50", label: "Under $50", note: "A small gesture, beautifully made.", test: (p: number) => p < 50 },
  { id: "50-70", label: "$50 to $70", note: "The gift she will reach for every day.", test: (p: number) => p >= 50 && p < 70 },
  { id: "70-plus", label: "$70 and above", note: "For the moments that deserve more.", test: (p: number) => p >= 70 },
] as const;

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => {
  const storefrontClient = context.get(storefrontClientContext);
  const { data } = await storefrontClient.graphql(GIFTS_QUERY);
  const pieces = (data?.products.nodes ?? []).map(toLuxePiece);
  return { pieces };
});

export function meta({ matches }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  return [
    { title: formatPageTitle("The gift edit", shopName) },
    { name: "description", content: "Gold and pearl jewelry to give, chosen by price: under $50, $50 to $70, and $70 and above." },
  ];
}

export default function Gifts({ loaderData }: Route.ComponentProps) {
  const { pieces } = loaderData;
  const [params] = useSearchParams();
  const tier = TIERS.find((item) => item.id === params.get("price")) ?? TIERS[0];
  const shown = pieces.filter((piece) => tier.test(Number(piece.price.amount)));
  const cover = pieces.find((piece) => piece.handle === "starlight-pearl-necklace") ?? pieces[0];
  const coverUrl = cover?.images[cover.images.length - 1]?.url;

  return (
    <main id="main-content" tabIndex={-1} className="gifts flex-1">
      <header className="gifts-hero">
        {coverUrl ? (
          <img
            src={`${coverUrl}${coverUrl.includes("?") ? "&" : "?"}width=1800`}
            alt=""
            className="gifts-hero-img"
          />
        ) : null}
        <div className="gifts-hero-copy" data-reveal>
          <p className="caps">The gift edit</p>
          <h1 className="gifts-title">Something to be seen in.</h1>
          <p className="gifts-intro">
            Gold and pearl pieces to give, chosen by what you wish to spend. Every one arrives
            tracked, and ships free over $50.
          </p>
        </div>
      </header>

      <nav aria-label="Gifts by price" className="gift-tiers">
        {TIERS.map((item) => (
          <Link
            key={item.id}
            to={`/gifts?price=${item.id}`}
            preventScrollReset
            className="gift-tier"
            aria-current={item.id === tier.id ? "page" : undefined}
          >
            <span className="gift-tier-label">{item.label}</span>
            <span className="gift-tier-count">
              {pieces.filter((piece) => item.test(Number(piece.price.amount))).length} pieces
            </span>
          </Link>
        ))}
      </nav>

      <section aria-labelledby="tier-title" className="gift-results">
        <div className="section-head">
          <p className="caps text-accent">{tier.label}</p>
          <h2 id="tier-title">{tier.note}</h2>
        </div>
        <div className="luxe-grid" key={tier.id}>
          {shown.map((piece, index) => (
            <LuxeCard key={piece.handle} piece={piece} index={index} />
          ))}
        </div>
      </section>

      <section aria-labelledby="giving-title" className="gift-notes">
        <h2 id="giving-title" className="sr-only">
          Giving with Ellavoir
        </h2>
        <div>
          <p className="gift-note-figure">Free</p>
          <p>Tracked shipping on orders of $50 or more.</p>
        </div>
        <div>
          <p className="gift-note-figure">30 days</p>
          <p>
            To return an unworn piece. <Link to="/policies/refund-policy">Returns & guarantee</Link>
          </p>
        </div>
        <div>
          <p className="gift-note-figure">6 months</p>
          <p>Our guarantee on every piece against manufacturing defects.</p>
        </div>
      </section>
    </main>
  );
}
