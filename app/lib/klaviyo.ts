/**
 * Klaviyo's client API: public, keyed only by the account's public Site ID, so it is safe to
 * call from the storefront server. No private key is ever used here.
 */
export const KLAVIYO_SITE_ID = "SQbR5K";
/** The Klaviyo list that holds The Ellavoir List. Fill in from Lists & segments → list settings. */
export const KLAVIYO_LIST_ID = "VFJNU4";

const REVISION = "2025-01-15";

async function post(path: string, body: unknown) {
  const response = await fetch(`https://a.klaviyo.com/client/${path}/?company_id=${KLAVIYO_SITE_ID}`, {
    method: "POST",
    headers: { "content-type": "application/vnd.api+json", revision: REVISION },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    console.error("Klaviyo", path, response.status, await response.text());
  }
  return response.ok;
}

/** Adds an email to The Ellavoir List with marketing consent. */
export function subscribeToList(email: string, source: string) {
  if (!KLAVIYO_LIST_ID) return Promise.resolve(false);
  return post("subscriptions", {
    data: {
      type: "subscription",
      attributes: {
        custom_source: source,
        profile: { data: { type: "profile", attributes: { email } } },
      },
      relationships: { list: { data: { type: "list", id: KLAVIYO_LIST_ID } } },
    },
  });
}

/** Asks Klaviyo to email this client when the variant is back in stock. */
export function subscribeBackInStock(email: string, variantGid: string) {
  const numericId = variantGid.split("/").pop();
  return post("back-in-stock-subscriptions", {
    data: {
      type: "back-in-stock-subscription",
      attributes: {
        channels: ["EMAIL"],
        profile: { data: { type: "profile", attributes: { email } } },
      },
      relationships: {
        variant: { data: { type: "catalog-variant", id: `$shopify:::$default:::${numericId}` } },
      },
    },
  });
}
