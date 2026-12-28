import {
  AnalyticsEvent,
  buildProductSelectionSearchParams,
  canAddToCart,
  getSelectedProductOptions,
  gql,
  sanitizeQuantity,
  withStorefrontRateLimit,
  type SelectedOption,
} from "@shopify/hydrogen";
import { ProductView } from "@shopify/hydrogen/react";
import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";

import { LuxeCard, type LuxePiece } from "~/components/LuxeCard";
import { openCartDrawer } from "~/lib/cart-drawer";
import { PaymentMarks } from "~/components/PaymentMarks";
import { formatPrice, salePercent } from "~/lib/money";
import { ProductProvider, useProductForm } from "~/lib/product";
import { storefrontClientContext } from "~/lib/storefront";
import { formatPageTitle, getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/products.$handle";

const PRODUCT_VARIANT_FRAGMENT = gql(`
  fragment ProductVariantFields on ProductVariant {
    id
    title
    availableForSale
    quantityAvailable
    selectedOptions {
      name
      value
    }
    price {
      amount
      currencyCode
    }
    compareAtPrice {
      amount
      currencyCode
    }
    image {
      id
      url
      altText
      width
      height
    }
    product {
      title
      handle
    }
    sku
  }
`);

const PRODUCT_QUERY = gql(
  `
    query ProductPage(
      $handle: String!
      $selectedOptions: [SelectedOptionInput!]!
      $country: CountryCode
      $language: LanguageCode
    ) @inContext(country: $country, language: $language) {
      product(handle: $handle) {
        id
        handle
        title
        vendor
        productType
        description
        descriptionHtml
        requiresSellingPlan
        encodedVariantExistence
        encodedVariantAvailability
        featuredImage {
          id
          url
          altText
          width
          height
        }
        images(first: 8) {
          nodes {
            id
            url
            altText
            width
            height
          }
        }
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
          maxVariantPrice {
            amount
            currencyCode
          }
        }
        options {
          name
          optionValues {
            name
            firstSelectableVariant {
              ...ProductVariantFields
            }
            swatch {
              color
              image {
                previewImage {
                  url
                }
              }
            }
          }
        }
        selectedOrFirstAvailableVariant(
          selectedOptions: $selectedOptions
          ignoreUnknownOptions: true
          caseInsensitiveMatch: true
        ) {
          ...ProductVariantFields
        }
        adjacentVariants(
          selectedOptions: $selectedOptions
          ignoreUnknownOptions: true
          caseInsensitiveMatch: true
        ) {
          ...ProductVariantFields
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
  `,
  [PRODUCT_VARIANT_FRAGMENT],
);

export function meta({ matches, loaderData }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  const product = loaderData?.product;
  return [
    { title: formatPageTitle(product?.title ?? "Product", shopName) },
    {
      name: "description",
      content: product?.description
        ? leadSentence(product.description)
        : `Fine fashion jewelry by ${shopName}.`,
    },
  ];
}

/** The first sentence of a description, without the supplier's "Description" heading. */
function leadSentence(text: string) {
  const clean = text.replace(/\s+/g, " ").replace(/^description\s*/i, "").trim();
  const end = clean.search(/[.!?](\s|$)/);
  const first = end > 20 ? clean.slice(0, end + 1) : clean;
  return first.length > 150 ? `${first.slice(0, first.lastIndexOf(" ", 147))}…` : first;
}


/** Plain text from a fragment of supplier HTML. */
function textOf(html: string) {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;|&#8217;/g, "’")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits the supplier's description into what a jeweller would show: the story,
 * the measurements, and the materials with a line about each.
 */
function parseDescription(html: string) {
  const story: string[] = [];
  const details: [string, string][] = [];
  const materials: { name: string; text: string }[] = [];
  const parts = html.split(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);
  // parts: [before, heading1, body1, heading2, body2, …]
  const sections: { heading: string; paragraphs: string[] }[] = [];
  const paragraphsOf = (body: string) =>
    Array.from(body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi), (match) => textOf(match[1] ?? "")).filter(
      Boolean,
    );
  if (parts[0] && textOf(parts[0])) sections.push({ heading: "description", paragraphs: paragraphsOf(parts[0]) });
  for (let index = 1; index < parts.length; index += 2) {
    sections.push({
      heading: textOf(parts[index] ?? "").toLowerCase(),
      paragraphs: paragraphsOf(parts[index + 1] ?? ""),
    });
  }
  for (const section of sections) {
    if (section.heading.startsWith("detail") || section.heading.startsWith("size")) {
      for (const line of section.paragraphs) {
        const [label, ...rest] = line.split(":");
        if (rest.length) details.push([label.trim(), rest.join(":").trim()]);
        else story.push(line);
      }
    } else if (section.heading.startsWith("material")) {
      for (let index = 0; index < section.paragraphs.length; index += 1) {
        const name = section.paragraphs[index] ?? "";
        const next = section.paragraphs[index + 1];
        if (name.length < 70 && !/[.!?]$/.test(name) && next) {
          materials.push({ name, text: next });
          index += 1;
        } else {
          materials.push({ name: "", text: name });
        }
      }
    } else {
      story.push(...section.paragraphs.map((line) => line.replace(/\.(?=[A-Z])/g, ". ")));
    }
  }
  return { story, details, materials };
}

export const loader = withStorefrontRateLimit(
  async ({ context, params, url }: Route.LoaderArgs) => {
    const handle = params.handle;
    if (!handle) throw new Response("Not Found", { status: 404 });

    const storefrontClient = context.get(storefrontClientContext);
    const selectedOptions = getSelectedProductOptions({
      searchParams: url.searchParams,
    });
    const { data } = await storefrontClient.graphql(PRODUCT_QUERY, {
      variables: { handle, selectedOptions },
    });

    if (!data?.product) throw new Response("Not Found", { status: 404 });

    const current = data.product;
    const others = data.products.nodes.filter((item) => item.handle !== current.handle);
    // Complete the look: pieces of other kinds first, so they pair with this one.
    const ordered = [
      ...others.filter((item) => item.productType !== current.productType),
      ...others.filter((item) => item.productType === current.productType),
    ];
    const relatedProducts: LuxePiece[] = ordered.slice(0, 4).map((node) => ({
      handle: node.handle,
      title: node.title,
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

    return {
      product: current,
      story: parseDescription(current.descriptionHtml),
      relatedProducts,
    };
  },
);

type ProductData = Route.ComponentProps["loaderData"]["product"];
type ProductVariant = NonNullable<ProductData["selectedOrFirstAvailableVariant"]>;
type Story = Route.ComponentProps["loaderData"]["story"];

type ProductImage = {
  id?: string | null;
  url: string;
  altText?: string | null;
  width?: number | null;
  height?: number | null;
};

type SwatchValue = {
  color?: string | null;
  imageUrl?: string | null;
};

function toRouterLocation(url: string) {
  return url;
}

function variantUrl(
  product: { handle: string; options: Array<{ name: string }> },
  selectedOptions: SelectedOption[],
  handle = product.handle,
  base: URLSearchParams = new URLSearchParams(),
) {
  const params = buildProductSelectionSearchParams({
    selectedOptions,
    optionNames: product.options.map((option) => option.name),
    base,
  });
  const query = params.toString();
  return `/products/${handle}${query ? `?${query}` : ""}`;
}

function buildSwatchLookup(product: ProductData) {
  const lookup = new Map<string, SwatchValue>();
  for (const option of product.options) {
    for (const value of option.optionValues) {
      const swatch = value.swatch;
      lookup.set(`${option.name}:${value.name}`, {
        color: swatch?.color ?? null,
        imageUrl: swatch?.image?.previewImage?.url ?? null,
      });
    }
  }
  return lookup;
}

function hasSwatchData(product: ProductData, optionName: string) {
  const option = product.options.find((candidate) => candidate.name === optionName);
  return Boolean(
    option?.optionValues.some(
      (value) => value.swatch?.color || value.swatch?.image?.previewImage?.url,
    ),
  );
}

function ProductViewedTracker({ product }: { product: ProductData }) {
  useEffect(() => {
    const selectedVariant = product.selectedOrFirstAvailableVariant;
    window.Shopify?.analytics?.publish(AnalyticsEvent.PRODUCT_VIEWED, {
      products: [
        {
          id: product.id,
          title: product.title,
          price: selectedVariant?.price ?? product.priceRange.minVariantPrice,
          vendor: product.vendor ?? "",
          variantId: selectedVariant?.id ?? product.id,
          variantTitle: selectedVariant?.title ?? product.title,
          quantity: 1,
          sku: selectedVariant?.sku,
        },
      ],
    });
  }, [product]);

  return null;
}

function useGalleryImages(product: ProductData, selectedVariant: ProductVariant | null) {
  return useMemo(() => {
    const images: ProductImage[] = [];
    const seen = new Set<string>();
    const addImage = (image: ProductImage | null | undefined) => {
      if (!image?.url || seen.has(image.url)) return;
      seen.add(image.url);
      images.push(image);
    };

    addImage(selectedVariant?.image ?? product.featuredImage ?? product.images.nodes[0]);
    for (const image of product.images.nodes) addImage(image);
    return images;
  }, [product, selectedVariant]);
}

function galleryDotClass(active: boolean) {
  if (active) return "bg-on-surface size-2 rounded-full";
  return "bg-on-surface/30 size-2 rounded-full";
}

function ProductGallery({
  product,
  selectedVariant,
}: {
  product: ProductData;
  selectedVariant: ProductVariant | null;
}) {
  const images = useGalleryImages(product, selectedVariant);
  const primaryImageUrl = images[0]?.url;
  const [active, setActive] = useState(0);
  useEffect(() => setActive(0), [primaryImageUrl]);
  const current = images[Math.min(active, images.length - 1)];
  if (!current) return <div className="pdp-gallery" />;

  return (
    <div className="pdp-gallery" data-testid="product-gallery">
      <div className="pdp-stage" data-zoom data-cursor="Zoom">
        <img
          key={current.url}
          src={`${current.url}${current.url.includes("?") ? "&" : "?"}width=1600`}
          alt={current.altText ?? product.title}
          width={1600}
          height={2000}
          className="pdp-main"
          loading="eager"
          fetchPriority="high"
          data-testid="product-gallery-image"
        />
        {images.length > 1 ? (
          <div className="pdp-arrows">
            <button
              type="button"
              aria-label="Previous photograph"
              onClick={() => setActive((active - 1 + images.length) % images.length)}
            >
              ←
            </button>
            <span className="caps">
              {active + 1} / {images.length}
            </span>
            <button
              type="button"
              aria-label="Next photograph"
              onClick={() => setActive((active + 1) % images.length)}
            >
              →
            </button>
          </div>
        ) : null}
      </div>
      {images.length > 1 ? (
        <ul role="list" className="pdp-thumbs" aria-label="Photographs">
          {images.map((image, index) => (
            <li key={image.url}>
              <button
                type="button"
                className="pdp-thumb"
                aria-label={`Show photograph ${index + 1}`}
                aria-current={index === active}
                onClick={() => setActive(index)}
              >
                <img
                  src={`${image.url}${image.url.includes("?") ? "&" : "?"}width=240`}
                  alt=""
                  width={240}
                  height={300}
                  loading="lazy"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PriceBlock({
  product,
  selectedVariant,
}: {
  product: ProductData;
  selectedVariant: ProductVariant | null;
}) {
  const price = selectedVariant?.price ?? product.priceRange.minVariantPrice;
  const compareAt = selectedVariant?.compareAtPrice;
  const percent = salePercent(price, compareAt);

  return (
    <div className="mt-4" data-product-price>
      <div className="inline-flex flex-wrap items-baseline gap-2">
        {compareAt && percent ? (
          <>
            <span className="text-sale font-medium">
              <span className="sr-only">Sale price: </span>
              {formatPrice(price)}
            </span>
            <s className="text-compare text-sm">
              <span className="sr-only">Regular price: </span>
              {formatPrice(compareAt)}
            </s>
            <span className="text-sale text-sm font-medium" aria-label={`Save ${percent}%`}>
              (-{percent}%)
            </span>
          </>
        ) : (
          <span className="text-on-surface font-medium">
            <span className="sr-only">Price: </span>
            {formatPrice(price)}
          </span>
        )}
      </div>
    </div>
  );
}

function InventoryHint({ selectedVariant }: { selectedVariant: ProductVariant | null }) {
  if (!selectedVariant) return null;
  if (!selectedVariant.availableForSale) {
    return (
      <div className="mt-3">
        <div className="flex items-center gap-2 text-sm" data-product-inventory>
          <span
            className="bg-critical inline-block h-2 w-2 shrink-0 rounded-full"
            aria-hidden="true"
          />
          <span className="text-critical font-medium">Out of stock</span>
        </div>
      </div>
    );
  }

  const quantity = selectedVariant.quantityAvailable;
  if (quantity == null || quantity > 5) return null;

  return (
    <div className="mt-3">
      <div className="flex items-center gap-2 text-sm" data-product-inventory>
        <span
          className="bg-warning inline-block h-2 w-2 shrink-0 rounded-full"
          aria-hidden="true"
        />
        <span className="text-warning font-medium">Only {quantity} left in stock</span>
      </div>
    </div>
  );
}

// Mirrors React Router's own Link guard: a modified or non-primary click belongs to
// the browser (new tab, new window), so the href must stay in charge of it.
function isPlainActivation(event: MouseEvent<HTMLAnchorElement>) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    (!event.currentTarget.target || event.currentTarget.target === "_self")
  );
}

function VariantOptions({ product }: { product: ProductData }) {
  const { options, register } = useProductForm();
  const swatches = useMemo(() => buildSwatchLookup(product), [product]);
  const location = useLocation();
  const baseParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  // A piece with a single variant has nothing to choose: Shopify names it "Default Title".
  const onlyDefault =
    product.options.length === 1 && product.options[0]?.optionValues.length === 1;
  if (onlyDefault) return null;

  return (
    <div className="swatch-buttons space-y-4">
      {options.map((option) => {
        const selectedValue = option.values.find((value) => value.selected)?.name;
        const renderSwatches = hasSwatchData(product, option.name);
        const isColorOption = option.name.toLowerCase().includes("color");

        return (
          <fieldset key={option.name} className="space-y-2">
            <legend className="text-on-surface text-sm font-medium">
              {option.name}
              {selectedValue ? `: ${selectedValue}` : ""}
            </legend>
            <div className="flex flex-wrap gap-2" role="group" aria-label={option.name}>
              {option.values.map((variantOption) => {
                const valueName = variantOption.name;
                const registered = register("optionValue", {
                  optionName: option.name,
                  value: valueName,
                });
                const isCrossProduct = variantOption.handle !== product.handle;
                const linkTarget = variantUrl(
                  product,
                  variantOption.selectedOptions,
                  variantOption.handle,
                  baseParams,
                );
                const soldOut = !variantOption.available;
                const testId = isColorOption ? "color-swatch" : undefined;
                const swatch = renderSwatches ? swatches.get(`${option.name}:${valueName}`) : null;
                const swatchStyle = swatch?.imageUrl
                  ? { backgroundImage: `url("${swatch.imageUrl}")` }
                  : { backgroundColor: swatch?.color ?? undefined };

                const className = renderSwatches
                  ? `min-h-touch-target min-w-touch-target relative inline-flex cursor-pointer items-center justify-center motion-safe:transition-transform motion-safe:active:scale-[0.93] ${soldOut ? "opacity-50" : ""}`
                  : `option-pill focus-visible:outline-accent motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97] ${variantOption.selected ? "is-selected" : ""} ${soldOut ? "opacity-50" : ""}`;
                const content = renderSwatches ? (
                  <>
                    <span
                      className={`swatch-md border-border relative inline-flex items-center justify-center overflow-hidden rounded-full border-2 ring-offset-2 ${variantOption.selected ? "border-interactive" : ""}`}
                      style={swatchStyle}
                    >
                      {variantOption.selected ? (
                        <span className="swatch-scrim absolute inset-0" />
                      ) : null}
                      {soldOut ? (
                        <svg
                          className="absolute inset-0 h-full w-full"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <line x1="4" y1="4" x2="20" y2="20" />
                        </svg>
                      ) : null}
                    </span>
                    <span className="sr-only">
                      {valueName}
                      {soldOut ? " (Sold out)" : ""}
                    </span>
                  </>
                ) : (
                  `${valueName}${soldOut ? " (Sold out)" : ""}`
                );

                if (!isCrossProduct && !variantOption.exists) {
                  return (
                    <button
                      key={valueName}
                      type="button"
                      disabled
                      className={className}
                      aria-label={renderSwatches ? valueName : undefined}
                      aria-pressed={variantOption.selected}
                      data-testid={testId}
                    >
                      {content}
                    </button>
                  );
                }

                // Every selectable value is an <a> whichever product it belongs to. The
                // activated value flips from cross-product to same-product after the
                // navigation, and a change of element type there would remount the
                // focused control and drop focus to <body>.
                return (
                  <Link
                    key={valueName}
                    to={toRouterLocation(linkTarget)}
                    replace={!isCrossProduct}
                    preventScrollReset
                    className={className}
                    aria-label={renderSwatches ? valueName : undefined}
                    aria-current={variantOption.selected ? "true" : undefined}
                    data-testid={testId}
                    onClick={
                      isCrossProduct
                        ? undefined
                        : (event) => {
                            if (!isPlainActivation(event)) return;
                            registered.onClick();
                            // onSelect has already navigated with the provider's replace
                            // and revalidation settings. Letting Link navigate too would
                            // refetch the loader that a resolved selection just skipped.
                            event.preventDefault();
                          }
                    }
                  >
                    {content}
                  </Link>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

// Storefront API quantities are GraphQL Ints, so a bigger number fails the cart mutation outright.
const MAX_GRAPHQL_INT = 2_147_483_647;

function QuantitySelector({
  quantity,
  setQuantity,
}: {
  quantity: number;
  setQuantity: (quantity: number) => void;
}) {
  const { register } = useProductForm();
  const toQuantity = (value: number) => sanitizeQuantity(value, { max: MAX_GRAPHQL_INT });

  return (
    <div className="shrink-0">
      <label className="text-on-surface mb-2 block text-sm font-medium" htmlFor="quantity">
        Quantity
      </label>
      <div
        className="quantity-selector-outlined rounded-input inline-flex items-center"
        data-testid="quantity-stepper"
      >
        <button
          type="button"
          className="text-on-surface-secondary hover:text-on-surface inline-flex size-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-[color,transform] motion-safe:active:scale-[0.90]"
          aria-label="Decrease quantity"
          onClick={() => setQuantity(toQuantity(quantity - 1))}
          disabled={quantity <= 1}
        >
          <img src="/icons/icon-minus.svg" alt="" className="size-4" aria-hidden="true" />
        </button>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          id="quantity"
          {...register("quantity", { value: quantity })}
          className="text-on-surface h-11 w-12 rounded-none border-0 bg-transparent p-0 text-center text-sm"
          aria-label="Quantity"
          onChange={(event) =>
            setQuantity(toQuantity(Number.parseInt(event.currentTarget.value, 10)))
          }
        />
        <button
          type="button"
          className="text-on-surface-secondary hover:text-on-surface inline-flex size-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-[color,transform] motion-safe:active:scale-[0.90]"
          aria-label="Increase quantity"
          onClick={() => setQuantity(toQuantity(quantity + 1))}
        >
          <img src="/icons/icon-plus.svg" alt="" className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function AddToCart({
  product,
  quantity,
  setQuantity,
  selectedVariant,
}: {
  product: ProductData;
  quantity: number;
  setQuantity: (quantity: number) => void;
  selectedVariant: ProductVariant | null;
}) {
  const { options, register, formProps, errors, pending } = useProductForm();
  const addable = canAddToCart(product, options);
  const buttonText = addable ? "Add to bag" : selectedVariant ? "Sold out" : "Select options";

  return (
    <>
      <form {...formProps({ beforeSubmit: openCartDrawer })}>
        <div className="mt-6 mb-10 flex items-center gap-4">
          <QuantitySelector quantity={quantity} setQuantity={setQuantity} />
        </div>
        <input type="hidden" {...register("merchandiseId", {})} />
        <button
          {...register("addToCart", {})}
          className="btn btn-ink h-14 w-full disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!addable || pending}
          data-testid="add-to-cart"
        >
          {buttonText}
        </button>
      </form>

      {[...errors.userErrors, ...errors.warnings, ...errors.networkErrors].length ? (
        <div className="mt-3 grid gap-1 text-sm" role="alert">
          {errors.userErrors.map((error) => (
            <p key={error.message} className="text-critical">
              {error.message}
            </p>
          ))}
          {errors.warnings.map((warning) => (
            <p key={warning.message} className="text-warning">
              {warning.message}
            </p>
          ))}
          {errors.networkErrors.map((error) => (
            <p key={error.message} className="text-critical">
              {error.message}
            </p>
          ))}
        </div>
      ) : null}
    </>
  );
}

function ProductInfo({
  product,
  story,
  selectedVariant,
}: {
  product: ProductData;
  story: Story;
  selectedVariant: ProductVariant | null;
}) {
  const [quantity, setQuantity] = useState(1);
  const lead = story.story[0] ?? leadSentence(product.description);
  const mainMaterial = story.materials.find((material) => material.name)?.name;

  return (
    <div className="pdp-info">
      <nav aria-label="Breadcrumb" className="pdp-crumbs caps">
        <Link to="/">Ellavoir</Link>
        <span aria-hidden="true">◆</span>
        {product.productType ? (
          <Link to={`/collections/${product.productType.toLowerCase()}`}>{product.productType}</Link>
        ) : (
          <Link to="/collections/all">The collection</Link>
        )}
      </nav>
      <h1 className="pdp-title">{product.title}</h1>
      <PriceBlock product={product} selectedVariant={selectedVariant} />
      <InventoryHint selectedVariant={selectedVariant} />
      <span className="sr-only" aria-live="polite" id="inventory-status" />

      {lead ? <p className="pdp-lead">{lead}</p> : null}
      {mainMaterial ? (
        <p className="pdp-material">
          <span className="caps">Made in</span> {mainMaterial}
        </p>
      ) : null}

      <div data-product-form className="pdp-form">
        <span className="sr-only" aria-live="polite" data-add-to-cart-status />
        <VariantOptions product={product} />
        <AddToCart
          product={product}
          quantity={quantity}
          setQuantity={setQuantity}
          selectedVariant={selectedVariant}
        />
      </div>

      <ul role="list" className="product-promise">
        <li>Free tracked shipping on orders over $50</li>
        <li>Delivered in 5–10 business days</li>
        <li>Packed in the Ellavoir box, ready to give</li>
      </ul>
      <PaymentMarks />

      <div className="pdp-accordions">
        {story.story.length > 1 ? (
          <details name="pdp" open>
            <summary>
              The story <span className="faq-plus" aria-hidden="true" />
            </summary>
            {story.story.slice(1).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </details>
        ) : null}
        {story.details.length ? (
          <details name="pdp">
            <summary>
              Details <span className="faq-plus" aria-hidden="true" />
            </summary>
            <dl className="pdp-specs">
              {story.details.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </details>
        ) : null}
        {story.materials.length ? (
          <details name="pdp">
            <summary>
              Materials <span className="faq-plus" aria-hidden="true" />
            </summary>
            {story.materials.map((material) => (
              <div key={material.name + material.text} className="pdp-material-block">
                {material.name ? <h3 className="pdp-material-name">{material.name}</h3> : null}
                <p>{material.text}</p>
              </div>
            ))}
          </details>
        ) : null}
        <details name="pdp">
          <summary>
            Shipping & returns <span className="faq-plus" aria-hidden="true" />
          </summary>
          <p>
            Every order ships with tracking and arrives in 5–10 business days. Shipping is free on
            orders of $50 or more, and a flat $8.99 below.
          </p>
          <p>
            For returns, see our <Link to="/policies/refund-policy">returns policy</Link> or write
            to <a href="mailto:hello@ellavoir.com">hello@ellavoir.com</a>.
          </p>
        </details>
        <details name="pdp">
          <summary>
            Care <span className="faq-plus" aria-hidden="true" />
          </summary>
          <p>
            Put your jewelry on last and take it off first. Keep it away from perfume, lotion,
            chlorine and the shower, wipe it with a soft dry cloth, and store each piece on its own.
          </p>
        </details>
      </div>
    </div>
  );
}

function ProductPageContent({ product, story }: { product: ProductData; story: Story }) {
  const { selectedVariant } = useProductForm();
  return (
    <section className="pdp">
      <ProductGallery product={product} selectedVariant={selectedVariant} />
      <ProductInfo product={product} story={story} selectedVariant={selectedVariant} />
    </section>
  );
}

function Reviews({ title }: { title: string }) {
  const subject = encodeURIComponent(`My review of the ${title}`);
  const body = encodeURIComponent(
    `Order number:\nRating (1 to 5):\nHow I wear it:\n\n(You are welcome to attach a photograph.)`,
  );
  return (
    <section aria-labelledby="reviews-title" className="pdp-reviews" data-reveal>
      <div className="pdp-reviews-head">
        <p className="caps text-accent">In her words</p>
        <h2 id="reviews-title">Reviews</h2>
      </div>
      <div className="pdp-reviews-empty">
        <p className="pdp-reviews-lead">
          This piece is new to the house and has no reviews yet.
        </p>
        <p>
          If it is yours, tell us how you wear it. Reviews come only from clients who ordered, and
          appear here once read by our team.
        </p>
        <a className="btn btn-tone" href={`mailto:hello@ellavoir.com?subject=${subject}&body=${body}`}>
          Write a review
        </a>
      </div>
    </section>
  );
}

function CompleteTheLook({ products }: { products: LuxePiece[] }) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="look-title" className="pdp-look">
      <div className="section-head">
        <p className="caps text-accent">Wear it with</p>
        <h2 id="look-title">Complete the look</h2>
      </div>
      <div className="luxe-grid">
        {products.map((piece, index) => (
          <LuxeCard key={piece.handle} piece={piece} index={index} />
        ))}
      </div>
    </section>
  );
}

export default function ProductRoute({ loaderData }: Route.ComponentProps) {
  const { product, story, relatedProducts } = loaderData;
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <ProductProvider
      product={product}
      onSelect={(result) => {
        const url = toRouterLocation(
          variantUrl(
            product,
            result.selectedOptions,
            result.selectedVariant?.product?.handle,
            new URLSearchParams(location.search),
          ),
        );
        void navigate(url, {
          replace: true,
          preventScrollReset: true,
          ...(result.status === "resolved" ? { defaultShouldRevalidate: false } : {}),
        });
      }}
    >
      <ProductViewedTracker product={product} />
      <main className="flex-1" id="main-content" tabIndex={-1}>
        <ProductView product={product} context="page" className="block">
          <ProductPageContent product={product} story={story} />
        </ProductView>
        <Reviews title={product.title} />
        <CompleteTheLook products={relatedProducts} />
      </main>
    </ProductProvider>
  );
}
