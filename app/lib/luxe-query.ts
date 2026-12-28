import type { LuxePiece } from "~/components/LuxeCard";

/** Shape of a product node as the luxe queries select it. */
export type LuxeNode = {
  handle: string;
  title: string;
  productType: string;
  availableForSale: boolean;
  images: { nodes: { url: string; altText?: string | null }[] };
  priceRange: { minVariantPrice: { amount: string; currencyCode: string } };
  selectedOrFirstAvailableVariant?: { id: string; availableForSale: boolean } | null;
};

export function toLuxePiece(node: LuxeNode): LuxePiece & { productType: string } {
  return {
    handle: node.handle,
    title: node.title,
    productType: node.productType,
    images: node.images.nodes.map((image) => ({ url: image.url, altText: image.altText ?? null })),
    price: {
      amount: node.priceRange.minVariantPrice.amount,
      currencyCode: node.priceRange.minVariantPrice.currencyCode,
    },
    variantId: node.selectedOrFirstAvailableVariant?.id ?? null,
    available: Boolean(node.availableForSale && node.selectedOrFirstAvailableVariant?.availableForSale),
  };
}
