// Meta (Facebook & Instagram) Pixel for the Ellavoir portfolio.
// The Shopify Facebook & Instagram channel only sees checkout on a headless
// storefront, so browsing and cart events are sent from here.

export const META_PIXEL_ID = "1507013298307994";

// Product ids in the Meta catalog synced by the Shopify channel look like
// shopify_US_<productId>_<variantId>, so events match catalog items.
const CATALOG_COUNTRY = "US";

type Fbq = (...args: unknown[]) => void;

declare global {
  interface Window {
    fbq?: Fbq;
  }
}

// Base loader, run once in <head>. Queues calls until fbevents.js arrives.
export const META_PIXEL_SCRIPT = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');`;

function numericId(gid: string | null | undefined): string {
  if (!gid) return "";
  const parts = gid.split("/");
  return parts[parts.length - 1] ?? "";
}

export function catalogContentId(productGid: string, variantGid?: string | null): string {
  const product = numericId(productGid);
  const variant = numericId(variantGid);
  return variant
    ? `shopify_${CATALOG_COUNTRY}_${product}_${variant}`
    : `shopify_${CATALOG_COUNTRY}_${product}`;
}

function marketingAllowed(): boolean {
  try {
    const privacy = (window as unknown as {
      Shopify?: { customerPrivacy?: { marketingAllowed?: () => boolean } };
    }).Shopify?.customerPrivacy;
    if (privacy?.marketingAllowed) return privacy.marketingAllowed();
  } catch {
    // Privacy API not ready yet: fall through.
  }
  return true;
}

export function trackMeta(event: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined" || !window.fbq) return;
  if (!marketingAllowed()) return;
  if (params) window.fbq("track", event, params);
  else window.fbq("track", event);
}
