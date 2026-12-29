import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";
import { Link } from "react-router";

import { NotifyForm } from "~/components/EllavoirList";
import { LuxeCard } from "~/components/LuxeCard";
import { PaymentMarks } from "~/components/PaymentMarks";
import { useCartForm } from "~/lib/cart";
import { openCartDrawer } from "~/lib/cart-drawer";
import { toLuxePiece } from "~/lib/luxe-query";
import { formatPrice } from "~/lib/money";
import { parseDescription } from "~/lib/product-story";
import { storefrontClientContext } from "~/lib/storefront";
import { formatPageTitle, getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/discover.$handle";

/**
 * One landing template for every piece. An advertisement for any product links to
 * /discover/<product-handle>; the page builds itself from that product.
 */
const DISCOVER_QUERY = gql(`
  query Discover($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      handle
      title
      productType
      description
      descriptionHtml
      availableForSale
      images(first: 10) {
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
        compareAtPrice {
          amount
          currencyCode
        }
      }
    }
    products(first: 24, sortKey: BEST_SELLING) {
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

export const loader = withStorefrontRateLimit(async ({ context, params }: Route.LoaderArgs) => {
  const storefrontClient = context.get(storefrontClientContext);
  const { data } = await storefrontClient.graphql(DISCOVER_QUERY, {
    variables: { handle: params.handle ?? "" },
  });
  const product = data?.product;
  if (!product) throw new Response("Not Found", { status: 404 });
  const others = (data?.products.nodes ?? []).filter((node) => node.handle !== product.handle);
  const pairs = [
    ...others.filter((node) => node.productType !== product.productType),
    ...others.filter((node) => node.productType === product.productType),
  ]
    .slice(0, 3)
    .map(toLuxePiece);
  return { product, story: parseDescription(product.descriptionHtml), pairs };
});

export function meta({ matches, loaderData }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  const product = loaderData?.product;
  return [
    { title: formatPageTitle(product?.title ?? "Discover", shopName) },
    { name: "description", content: loaderData?.story.story[0] ?? product?.description ?? "" },
    // Ad traffic only: the product page stays the page search engines index.
    { name: "robots", content: "noindex" },
    { tagName: "link", rel: "canonical", href: `/products/${product?.handle ?? ""}` },
  ];
}

const sized = (url: string, width: number) => `${url}${url.includes("?") ? "&" : "?"}width=${width}`;

function BuyButton({ variantId, title, label }: { variantId: string; title: string; label: string }) {
  const { formProps, register } = useCartForm();
  return (
    <form {...formProps({ beforeSubmit: openCartDrawer })} className="disc-buy-form">
      <input type="hidden" {...register("merchandiseId", { value: variantId })} />
      <input type="hidden" name="quantity" value="1" />
      <button {...register("add")} className="btn btn-ink disc-buy" aria-label={`Add ${title} to bag`}>
        {label}
      </button>
    </form>
  );
}

export default function Discover({ loaderData }: Route.ComponentProps) {
  const { product, story, pairs } = loaderData;
  const images = product.images.nodes;
  const worn = images.length > 1 ? images[images.length - 1] : images[0];
  const still = images[0];
  const details = images.slice(1, -1);
  const variant = product.selectedOrFirstAvailableVariant;
  const available = Boolean(product.availableForSale && variant?.availableForSale);
  const price = formatPrice(product.priceRange.minVariantPrice);
  const material = story.materials.find((item) => item.name)?.name;
  const freeShipping = Number(product.priceRange.minVariantPrice.amount) >= 50;

  return (
    <main id="main-content" tabIndex={-1} className="disc flex-1">
      <section className="disc-hero" aria-labelledby="disc-title">
        <div className="disc-hero-media">
          {worn ? <img src={sized(worn.url, 1600)} alt={worn.altText ?? product.title} fetchPriority="high" /> : null}
        </div>
        <div className="disc-hero-copy">
          <p className="caps text-accent">{product.productType || "Ellavoir"}</p>
          <h1 id="disc-title" className="disc-title">
            {product.title}
          </h1>
          {story.story[0] ? <p className="disc-lead">{story.story[0]}</p> : null}
          <p className="disc-price">
            {price}
            <span>{freeShipping ? "Free tracked shipping" : "Free shipping over $50"}</span>
          </p>
          {available && variant ? (
            <BuyButton variantId={variant.id} title={product.title} label="Add to bag" />
          ) : variant ? (
            <NotifyForm title={product.title} variantId={variant.id} />
          ) : null}
          <ul role="list" className="disc-assure">
            <li>Delivered worldwide, duties included</li>
            <li>30-day returns</li>
            <li>6-month guarantee</li>
          </ul>
          <PaymentMarks />
        </div>
      </section>

      <section className="disc-close" aria-labelledby="disc-close-title">
        <h2 id="disc-close-title" className="sr-only">
          Up close
        </h2>
        {still ? (
          <figure className="disc-still" data-reveal-self>
            <img src={sized(still.url, 1200)} alt={still.altText ?? product.title} loading="lazy" />
          </figure>
        ) : null}
        <div className="disc-facts" data-reveal>
          {material ? (
            <div>
              <p className="caps text-accent">Material</p>
              <p className="disc-fact">{material}</p>
            </div>
          ) : null}
          {story.details.slice(0, 3).map(([label, value]) => (
            <div key={label}>
              <p className="caps text-accent">{label}</p>
              <p className="disc-fact">{value}</p>
            </div>
          ))}
          {story.story[1] ? <p className="disc-story">{story.story[1]}</p> : null}
        </div>
      </section>

      {details.length ? (
        <section
          className="disc-strip"
          aria-label="More photographs"
          style={{ ["--n" as string]: Math.min(details.length, 4) }}
        >
          {details.slice(0, 4).map((image) => (
            <figure key={image.url} data-reveal-self>
              <img src={sized(image.url, 800)} alt={image.altText ?? ""} loading="lazy" />
            </figure>
          ))}
        </section>
      ) : null}

      <section className="disc-promise" aria-labelledby="disc-promise-title">
        <h2 id="disc-promise-title" className="disc-promise-title">
          Bought with confidence
        </h2>
        <dl className="disc-promise-grid">
          <div>
            <dt>Tracked delivery</dt>
            <dd>Delivered in 3–12 business days depending on destination, with tracking all the way and duties included.</dd>
          </div>
          <div>
            <dt>30-day returns</dt>
            <dd>
              Not right for you? Return it unworn within 30 days. <Link to="/policies/refund-policy">Read more</Link>
            </dd>
          </div>
          <div>
            <dt>6-month guarantee</dt>
            <dd>Every piece is guaranteed against manufacturing defects.</dd>
          </div>
          <div>
            <dt>Secure payment</dt>
            <dd>Pay with PayPal or any major card through PayPal. We never see your card number.</dd>
          </div>
        </dl>
      </section>

      {pairs.length ? (
        <section className="disc-pairs" aria-labelledby="disc-pairs-title">
          <div className="section-head">
            <p className="caps text-accent">Wear it with</p>
            <h2 id="disc-pairs-title">Complete the look</h2>
          </div>
          <div className="luxe-grid disc-pairs-grid">
            {pairs.map((piece, index) => (
              <LuxeCard key={piece.handle} piece={piece} index={index} />
            ))}
          </div>
        </section>
      ) : null}

      {available && variant ? (
        <div className="disc-bar">
          <div>
            <p className="disc-bar-title">{product.title}</p>
            <p className="disc-bar-price">{price}</p>
          </div>
          <BuyButton variantId={variant.id} title={product.title} label="Add to bag" />
        </div>
      ) : null}
    </main>
  );
}
