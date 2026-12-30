import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";

import { storefrontClientContext } from "~/lib/storefront";

import type { Route } from "./+types/feeds.pinterest[.]xml";

// Product catalog feed for Pinterest Catalogs (RSS 2.0 with Google product namespace).
// Pinterest fetches this URL on a schedule, so it always reflects the live Shopify catalog.
const FEED_QUERY = gql(`
  query PinterestFeed($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 250, sortKey: BEST_SELLING) {
      nodes {
        id
        handle
        title
        description
        productType
        availableForSale
        images(first: 10) {
          nodes {
            url
          }
        }
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
        }
      }
    }
  }
`);

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const loader = withStorefrontRateLimit(async ({ context, request }: Route.LoaderArgs) => {
  const origin = new URL(request.url).origin;
  const storefrontClient = context.get(storefrontClientContext);
  const { data } = await storefrontClient.graphql(FEED_QUERY);
  const products = data?.products.nodes ?? [];

  const items = products
    .filter((p) => p.images.nodes.length > 0)
    .map((p) => {
      const id = p.id.split("/").pop() ?? p.handle;
      const [main, ...rest] = p.images.nodes.map((i) => i.url);
      const price = p.priceRange.minVariantPrice;
      const description = (p.description || p.title).slice(0, 500);
      return `    <item>
      <g:id>${esc(id)}</g:id>
      <g:item_group_id>${esc(id)}</g:item_group_id>
      <title>${esc(p.title)}</title>
      <description>${esc(description)}</description>
      <link>${esc(`${origin}/products/${p.handle}`)}</link>
      <g:image_link>${esc(main)}</g:image_link>
${rest
  .slice(0, 9)
  .map((u) => `      <g:additional_image_link>${esc(u)}</g:additional_image_link>`)
  .join("\n")}
      <g:price>${Number(price.amount).toFixed(2)} ${price.currencyCode}</g:price>
      <g:availability>${p.availableForSale ? "in stock" : "out of stock"}</g:availability>
      <g:condition>new</g:condition>
      <g:brand>Ellavoir</g:brand>
      <g:google_product_category>188</g:google_product_category>
      <g:product_type>${esc(p.productType || "Jewelry")}</g:product_type>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Ellavoir</title>
    <link>${origin}</link>
    <description>Gold and pearl jewelry, made to be worn every day.</description>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": `public, max-age=${60 * 60}`,
    },
  });
});
