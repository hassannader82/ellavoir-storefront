import { AnalyticsEvent, gql, withStorefrontRateLimit } from "@shopify/hydrogen";
import { useEffect } from "react";
import { Link, useNavigate } from "react-router";

import { LuxeCard, type LuxePiece } from "~/components/LuxeCard";
import { NAV_LINKS } from "~/lib/nav";
import { storefrontClientContext } from "~/lib/storefront";
import { formatPageTitle, getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/collections.$handle";

const SORTS = {
  featured: { label: "Most loved", sortKey: "BEST_SELLING", reverse: false },
  "price-asc": { label: "Price, low to high", sortKey: "PRICE", reverse: false },
  "price-desc": { label: "Price, high to low", sortKey: "PRICE", reverse: true },
  newest: { label: "Newest", sortKey: "CREATED", reverse: true },
} as const;
type SortId = keyof typeof SORTS;

const COLLECTION_QUERY = gql(`
  query LuxeCollection(
    $handle: String!
    $sortKey: ProductCollectionSortKeys
    $reverse: Boolean
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      id
      handle
      title
      description
      products(first: 100, sortKey: $sortKey, reverse: $reverse) {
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
  }
`);

const INTROS: Record<string, string> = {
  all: "Every piece in the house: warm gold, baroque pearls and quiet stones, from $39.",
  necklaces: "Fine chains, crescents and pearls that sit close to the collarbone and layer with ease.",
  earrings: "Studs, drops and hoops in gold and pearl, light enough for every day.",
  rings: "Sculpted gold and pearl rings, made to be stacked or worn alone.",
  bracelets: "Delicate chains and pearl bracelets that move with the wrist.",
};

export function meta({ matches, loaderData }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  const title = loaderData?.collection.title ?? "Collection";
  return [
    { title: formatPageTitle(title, shopName) },
    {
      name: "description",
      content: INTROS[loaderData?.collection.handle ?? ""] ?? `${title} by ${shopName}.`,
    },
  ];
}

export const loader = withStorefrontRateLimit(
  async ({ context, params, url }: Route.LoaderArgs) => {
    const handle = params.handle;
    if (!handle) throw new Response("Not Found", { status: 404 });
    const sortParam = url.searchParams.get("sort") ?? "featured";
    const sort: SortId = sortParam in SORTS ? (sortParam as SortId) : "featured";
    const storefrontClient = context.get(storefrontClientContext);
    const { data } = await storefrontClient.graphql(COLLECTION_QUERY, {
      variables: {
        handle,
        sortKey: SORTS[sort].sortKey,
        reverse: SORTS[sort].reverse,
      },
    });
    const collection = data?.collection;
    if (!collection) throw new Response("Not Found", { status: 404 });
    const pieces: LuxePiece[] = collection.products.nodes.map((node) => ({
      handle: node.handle,
      title: node.title,
      type: node.productType,
      images: node.images.nodes.map((image) => ({
        url: image.url,
        altText: image.altText ?? null,
      })),
      price: {
        amount: node.priceRange.minVariantPrice.amount,
        currencyCode: node.priceRange.minVariantPrice.currencyCode,
      },
      variantId: node.selectedOrFirstAvailableVariant?.id ?? null,
      available: Boolean(
        node.availableForSale && node.selectedOrFirstAvailableVariant?.availableForSale,
      ),
    }));
    return {
      collection: {
        id: collection.id,
        handle: collection.handle,
        title: collection.title,
        description: collection.description,
      },
      pieces,
      sort,
    };
  },
);

const TABS = [{ label: "All", to: "/collections/all" }, ...NAV_LINKS.slice(0, 4)];

export default function CollectionPage({ loaderData }: Route.ComponentProps) {
  const { collection, pieces, sort } = loaderData;
  const navigate = useNavigate();
  const intro = INTROS[collection.handle] ?? collection.description;

  useEffect(() => {
    window.Shopify?.analytics?.publish(AnalyticsEvent.COLLECTION_VIEWED, {
      collection: { id: collection.id, handle: collection.handle },
    });
  }, [collection.id, collection.handle]);

  return (
    <main id="main-content" tabIndex={-1} className="collection-page flex-1">
      <header className="collection-hero" data-reveal>
        <p className="caps text-accent">The collection</p>
        <h1 className="collection-title">{collection.handle === "all" ? "Every piece" : collection.title}</h1>
        {intro ? <p className="collection-intro">{intro}</p> : null}
      </header>

      <div className="collection-bar">
        <nav aria-label="Collections" className="tabs collection-tabs">
          {TABS.map((tab) => {
            const current = tab.to === `/collections/${collection.handle}`;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className="tab"
                aria-current={current ? "page" : undefined}
                aria-selected={current}
                prefetch="intent"
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
        <div className="collection-tools">
          <span className="caps text-on-surface-secondary">
            {pieces.length} {pieces.length === 1 ? "piece" : "pieces"}
          </span>
          <label className="sort">
            <span className="sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(event) =>
                navigate(
                  event.currentTarget.value === "featured"
                    ? `/collections/${collection.handle}`
                    : `/collections/${collection.handle}?sort=${event.currentTarget.value}`,
                  { preventScrollReset: true },
                )
              }
            >
              {(Object.keys(SORTS) as SortId[]).map((id) => (
                <option key={id} value={id}>
                  {SORTS[id].label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {pieces.length > 0 ? (
        <div className="luxe-grid collection-grid" key={`${collection.handle}-${sort}`}>
          {pieces.map((piece, index) => (
            <LuxeCard key={piece.handle} piece={piece} index={index} priority={index < 4} />
          ))}
        </div>
      ) : (
        <p className="collection-empty">New pieces are on their way. Please visit again soon.</p>
      )}
    </main>
  );
}
