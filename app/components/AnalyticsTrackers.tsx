import { AnalyticsEvent, type AnalyticsCart } from "@shopify/hydrogen";
import { useCartAnalytics } from "@shopify/hydrogen/react";
import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

import { useCart, type CartData } from "~/lib/cart";
import { catalogContentId, trackMeta } from "~/lib/meta-pixel";

export function PageViewedTracker() {
  const location = useLocation();
  const pageKey = `${location.pathname}${location.search}`;

  useEffect(() => {
    window.Shopify?.analytics?.publish(AnalyticsEvent.PAGE_VIEWED);
    trackMeta("PageView");
  }, [pageKey]);

  return null;
}

function toAnalyticsCart(cart: CartData): AnalyticsCart | null {
  if (!cart.id || !cart.updatedAt) return null;

  return {
    id: cart.id,
    updatedAt: cart.updatedAt,
    lines: {
      nodes: cart.lines.nodes.flatMap((line) => {
        const merchandise = line.merchandise;
        const product = merchandise?.product;
        // Optimistic lines may not have product details yet.
        if (!merchandise?.id || !product?.id || !product.title || !product.vendor) {
          return [];
        }
        return [
          {
            id: line.id,
            quantity: line.quantity,
            merchandise: {
              id: merchandise.id,
              title: merchandise.title ?? product.title,
              sku: merchandise.sku,
              price: line.cost.amountPerQuantity,
              product: {
                id: product.id,
                title: product.title,
                vendor: product.vendor,
                productType: product.productType,
                handle: product.handle,
              },
            },
          },
        ];
      }),
    },
  };
}

export function CartAnalyticsTracker() {
  useCartAnalytics();
  return null;
}

export function publishCartViewed(cart: CartData) {
  window.Shopify?.analytics?.publish(AnalyticsEvent.CART_VIEWED, {
    cart: toAnalyticsCart(cart),
  });
}

type MetaLine = {
  quantity: number;
  merchandise?: {
    id?: string | null;
    product?: { id?: string | null } | null;
  } | null;
  cost?: { amountPerQuantity?: { amount: string; currencyCode: string } | null } | null;
};

// Sends AddToCart to Meta when a line's quantity goes up after the cart has loaded.
export function MetaCartTracker() {
  const loading = useCart((state) => state.loading);
  const lines = useCart((state) => state.data.lines.nodes) as unknown as MetaLine[];
  const previous = useRef<Map<string, number> | null>(null);

  useEffect(() => {
    if (loading) return;
    // Optimistic lines arrive without product details or price; wait for the
    // confirmed line so the quantity change is counted once it can be sent.
    if (lines.some((line) => !line.merchandise?.product?.id || !line.cost?.amountPerQuantity)) {
      return;
    }
    const current = new Map<string, number>();
    for (const line of lines) {
      const id = line.merchandise?.id;
      if (id) current.set(id, (current.get(id) ?? 0) + line.quantity);
    }

    const before = previous.current;
    previous.current = current;
    if (!before) return;

    for (const line of lines) {
      const variantId = line.merchandise?.id;
      const productId = line.merchandise?.product?.id;
      const price = line.cost?.amountPerQuantity;
      if (!variantId || !productId || !price) continue;
      const added = (current.get(variantId) ?? 0) - (before.get(variantId) ?? 0);
      if (added <= 0) continue;
      trackMeta("AddToCart", {
        content_ids: [catalogContentId(productId, variantId)],
        content_type: "product",
        contents: [{ id: catalogContentId(productId, variantId), quantity: added }],
        value: Number(price.amount) * added,
        currency: price.currencyCode,
      });
    }
  }, [lines, loading]);

  return null;
}
