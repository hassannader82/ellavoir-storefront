import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";

import { storefrontClientContext } from "~/lib/storefront";
import { formatPageTitle, getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/policies.$handle";

const POLICIES_QUERY = gql(`
  query Policies($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    shop {
      privacyPolicy { title handle body }
      refundPolicy { title handle body }
      shippingPolicy { title handle body }
      termsOfService { title handle body }
      subscriptionPolicy { title handle body }
    }
  }
`);

export const loader = withStorefrontRateLimit(async ({ context, params }: Route.LoaderArgs) => {
  const storefrontClient = context.get(storefrontClientContext);
  const { data } = await storefrontClient.graphql(POLICIES_QUERY);
  const shop = data?.shop;
  const policies = shop
    ? [
        shop.privacyPolicy,
        shop.refundPolicy,
        shop.shippingPolicy,
        shop.termsOfService,
        shop.subscriptionPolicy,
      ]
    : [];
  const policy = policies.find((item) => item?.handle === params.handle);
  if (!policy) throw new Response("Not Found", { status: 404 });
  return { policy };
});

export function meta({ matches, loaderData }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  return [{ title: formatPageTitle(loaderData?.policy.title ?? "Policy", shopName) }];
}

export default function Policy({ loaderData }: Route.ComponentProps) {
  const { policy } = loaderData;
  return (
    <main id="main-content" tabIndex={-1} className="max-w-page px-margin mx-auto w-full flex-1 py-16">
      <article className="mx-auto max-w-2xl">
        <p className="eyebrow text-accent">Client care</p>
        <h1 className="type-heading-xl mt-3">{policy.title}</h1>
        <div
          className="policy-body text-on-surface-secondary mt-10"
          dangerouslySetInnerHTML={{ __html: policy.body }}
        />
      </article>
    </main>
  );
}
