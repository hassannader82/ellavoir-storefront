import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";
import { Link } from "react-router";

import { ProductCard, PRODUCT_CARD_FRAGMENT, type ProductCardData } from "~/components/ProductCard";
import { storefrontClientContext } from "~/lib/storefront";
import { getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/_index";

const CATEGORY_FRAGMENT = gql(`
  fragment HomeCategory on Collection {
    handle
    title
    image {
      url
      altText
    }
    products(first: 1) {
      nodes {
        featuredImage {
          url
          altText
        }
      }
    }
  }
`);

const HOME_QUERY = gql(
  `
    query Home($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
      bestsellers: products(first: 8, sortKey: BEST_SELLING) {
        nodes {
          ...ProductCard
        }
      }
      heroProducts: products(first: 2, sortKey: BEST_SELLING) {
        nodes {
          title
          handle
          featuredImage {
            url
            altText
          }
        }
      }
      necklaces: collection(handle: "necklaces") {
        ...HomeCategory
      }
      earrings: collection(handle: "earrings") {
        ...HomeCategory
      }
      rings: collection(handle: "rings") {
        ...HomeCategory
      }
      bracelets: collection(handle: "bracelets") {
        ...HomeCategory
      }
    }
  `,
  [PRODUCT_CARD_FRAGMENT, CATEGORY_FRAGMENT],
);

export function meta({ matches }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  return [
    { title: `${shopName} — Fine Fashion Jewelry` },
    {
      name: "description",
      content:
        "Ellavoir designs refined gold-tone and pearl jewelry for every day. Necklaces, earrings, rings and bracelets with free tracked shipping on orders over $50.",
    },
  ];
}

type CategoryTile = {
  label: string;
  to: string;
  image: { url: string; altText: string | null } | null;
};

const CATEGORY_LABELS = [
  ["necklaces", "Necklaces"],
  ["earrings", "Earrings"],
  ["rings", "Rings"],
  ["bracelets", "Bracelets"],
] as const;

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => {
  const storefrontClient = context.get(storefrontClientContext);
  const { data } = await storefrontClient.graphql(HOME_QUERY);

  const categories: CategoryTile[] = CATEGORY_LABELS.map(([handle, label]) => {
    const collection = data?.[handle] ?? null;
    return {
      label,
      to: `/collections/${handle}`,
      image: collection?.image ?? collection?.products.nodes[0]?.featuredImage ?? null,
    };
  });

  return {
    bestsellers: (data?.bestsellers.nodes ?? []) as ProductCardData[],
    heroProducts: data?.heroProducts.nodes ?? [],
    categories,
  };
});

function DiamondMark({ className }: { className?: string }) {
  return (
    <svg viewBox="5700 -1520 2020 1560" aria-hidden="true" className={className}>
      <polygon
        points="6268.5,-1465.9 7154.9,-1465.9 7666.3,-1090.9 6711.7,0.0 5757.2,-1090.9"
        fill="currentColor"
      />
      <g fill="none" stroke="var(--logo-cut, var(--color-surface))" strokeWidth="40.9" strokeLinejoin="round">
        <polyline points="5757.2,-1090.9 7666.3,-1090.9" />
        <polyline points="6268.5,-1465.9 6439.0,-1090.9 6711.7,-1465.9 6984.5,-1090.9 7154.9,-1465.9" />
        <polyline points="6439.0,-1090.9 6711.7,0.0 6984.5,-1090.9" />
      </g>
    </svg>
  );
}

const primaryCta =
  "button-primary focus-visible:outline-accent inline-flex h-12 items-center justify-center px-8 no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors";
const outlineCta =
  "button-outline focus-visible:outline-accent inline-flex h-12 items-center justify-center border px-8 no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors";

function Hero({ products }: { products: { title: string; handle: string; featuredImage: { url: string; altText: string | null } | null }[] }) {
  const [main, second] = products;
  return (
    <section aria-labelledby="hero-heading" className="border-border border-b">
      <div className="max-w-page px-margin mx-auto grid items-stretch gap-10 py-12 md:grid-cols-[1.05fr_1fr] md:gap-16 md:py-20">
        <div className="flex flex-col justify-center">
          <p className="eyebrow text-accent">Fine fashion jewelry</p>
          <h1 id="hero-heading" className="type-display mt-5 max-w-xl">
            Quiet luxury,
            <br />
            <em className="italic">made to be worn</em> every day.
          </h1>
          <p className="type-body text-on-surface-secondary mt-6 max-w-md">
            Gold-tone pieces, baroque pearls and polished stones — designed in small edits and
            delivered in signature Ellavoir packaging.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/collections/all" className={primaryCta}>
              Shop the collection
            </Link>
            <Link to="/collections/necklaces" className={outlineCta}>
              Necklaces
            </Link>
          </div>
        </div>

        <div className="relative grid min-h-[420px] grid-cols-5 gap-3 md:min-h-[560px]">
          {main?.featuredImage ? (
            <Link
              to={`/products/${main.handle}`}
              className="bg-surface-secondary relative col-span-3 overflow-hidden"
              aria-label={main.title}
            >
              <img
                src={`${main.featuredImage.url}${main.featuredImage.url.includes("?") ? "&" : "?"}width=900`}
                alt={main.featuredImage.altText ?? main.title}
                className="h-full w-full object-cover"
                loading="eager"
                fetchPriority="high"
              />
            </Link>
          ) : (
            <div className="bg-espresso col-span-3 flex items-center justify-center [--logo-cut:var(--color-espresso)]">
              <DiamondMark className="text-champagne w-1/3" />
            </div>
          )}
          <div className="col-span-2 grid grid-rows-[1fr_auto] gap-3">
            {second?.featuredImage ? (
              <Link
                to={`/products/${second.handle}`}
                className="bg-surface-secondary relative overflow-hidden"
                aria-label={second.title}
              >
                <img
                  src={`${second.featuredImage.url}${second.featuredImage.url.includes("?") ? "&" : "?"}width=600`}
                  alt={second.featuredImage.altText ?? second.title}
                  className="h-full w-full object-cover"
                  loading="eager"
                />
              </Link>
            ) : (
              <div className="bg-surface-secondary" />
            )}
            <div className="bg-espresso text-surface flex flex-col gap-2 p-5 [--logo-cut:var(--color-espresso)]">
              <DiamondMark className="text-champagne h-5 w-auto self-start" />
              <p className="font-heading text-lg leading-snug">Free tracked shipping</p>
              <p className="text-champagne text-xs tracking-[0.18em] uppercase">On orders over $50</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Categories({ categories }: { categories: CategoryTile[] }) {
  return (
    <section aria-labelledby="category-heading" className="max-w-page px-margin mx-auto w-full py-20">
      <div className="mb-10 text-center">
        <p className="eyebrow text-accent">The edit</p>
        <h2 id="category-heading" className="type-heading-xl mt-3">
          Shop by category
        </h2>
      </div>
      <ul role="list" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {categories.map((category) => (
          <li key={category.to}>
            <Link
              to={category.to}
              className="group focus-visible:outline-accent block no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <div className="bg-surface-secondary relative aspect-[4/5] overflow-hidden [--logo-cut:var(--color-surface-secondary)]">
                {category.image ? (
                  <img
                    src={`${category.image.url}${category.image.url.includes("?") ? "&" : "?"}width=600`}
                    alt=""
                    className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.04]"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <DiamondMark className="text-champagne w-1/4" />
                  </div>
                )}
              </div>
              <p className="font-heading text-on-surface mt-4 text-center text-xl">{category.label}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Bestsellers({ products }: { products: readonly ProductCardData[] }) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="bestsellers-heading" className="bg-surface-secondary w-full py-20">
      <div className="max-w-page px-margin mx-auto">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-accent">Most loved</p>
            <h2 id="bestsellers-heading" className="type-heading-xl mt-3">
              Bestsellers
            </h2>
          </div>
          <Link
            to="/collections/all"
            className="eyebrow text-on-surface border-on-surface border-b pb-1 no-underline hover:opacity-60"
          >
            View all
          </Link>
        </div>
        <ul role="list" className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4">
          {products.map((product, index) => (
            <li key={product.handle}>
              <ProductCard product={product} context="collection" priority={index < 4} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const PROMISES = [
  {
    title: "Free tracked shipping",
    body: "Complimentary tracked delivery on every order over $50, worldwide.",
  },
  {
    title: "Signature packaging",
    body: "Each piece arrives in Ellavoir branded packaging, ready to give.",
  },
  {
    title: "Secure checkout",
    body: "Pay safely with all major cards, Apple Pay, Google Pay and Shop Pay.",
  },
] as const;

function Promises() {
  return (
    <section aria-label="Our promise" className="bg-espresso text-surface w-full [--logo-cut:var(--color-espresso)]">
      <ul role="list" className="max-w-page px-margin mx-auto grid gap-10 py-16 md:grid-cols-3">
        {PROMISES.map((promise) => (
          <li key={promise.title} className="flex flex-col items-center gap-3 text-center">
            <DiamondMark className="text-champagne h-5 w-auto" />
            <h3 className="font-heading text-xl">{promise.title}</h3>
            <p className="text-champagne/90 max-w-xs text-sm leading-relaxed">{promise.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Story() {
  return (
    <section aria-labelledby="story-heading" className="max-w-page px-margin mx-auto w-full py-24">
      <div className="mx-auto max-w-2xl text-center">
        <p className="rule-ornament eyebrow">
          <span>The house of Ellavoir</span>
        </p>
        <h2 id="story-heading" className="type-heading-xl mt-8">
          Jewelry with a sense of ease.
        </h2>
        <p className="type-body text-on-surface-secondary mt-6">
          Ellavoir began with a simple idea: the pieces you reach for every morning should feel as
          considered as the ones you save for evenings. We edit our collection carefully — warm
          gold tones, luminous pearls and clean silhouettes that layer beautifully and never shout.
        </p>
        <Link to="/collections/all" className={`${outlineCta} mt-10`}>
          Discover the collection
        </Link>
      </div>
    </section>
  );
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <main className="flex-1" id="main-content" tabIndex={-1}>
      <Hero products={loaderData.heroProducts} />
      <Categories categories={loaderData.categories} />
      <Bestsellers products={loaderData.bestsellers} />
      <Promises />
      <Story />
    </main>
  );
}
