import { Link } from "react-router";

import { useCartForm } from "~/lib/cart";
import { openCartDrawer } from "~/lib/cart-drawer";
import { formatPrice } from "~/lib/money";

export type LuxePiece = {
  handle: string;
  title: string;
  type?: string;
  price: { amount: string; currencyCode: string };
  images: { url: string; altText: string | null }[];
  variantId: string | null;
  available: boolean;
};

function sized(url: string, width: number) {
  return `${url}${url.includes("?") ? "&" : "?"}width=${width}`;
}

function QuickAdd({ piece }: { piece: LuxePiece }) {
  const { formProps, register } = useCartForm();
  if (!piece.variantId || !piece.available) {
    return (
      <Link to={`/products/${piece.handle}`} className="luxe-quick is-disabled">
        Back soon · Notify me
      </Link>
    );
  }
  return (
    <form {...formProps({ beforeSubmit: openCartDrawer })} className="luxe-quick-form">
      <input type="hidden" {...register("merchandiseId", { value: piece.variantId })} />
      <input type="hidden" name="quantity" value="1" />
      <button {...register("add")} className="luxe-quick" aria-label={`Add ${piece.title} to bag`}>
        Add to bag
      </button>
    </form>
  );
}

/**
 * A product shown as a jeweller would: the piece on its own, then worn on hover,
 * with its name, its price and a quiet way to add it.
 */
export function LuxeCard({
  piece,
  priority = false,
  index = 0,
}: {
  piece: LuxePiece;
  priority?: boolean;
  index?: number;
}) {
  const still = piece.images[0];
  const worn = piece.images.length > 1 ? piece.images[piece.images.length - 1] : null;

  return (
    <article className="luxe-card" style={{ ["--i" as string]: index }}>
      <div className="luxe-media" data-cursor="View">
        <Link to={`/products/${piece.handle}`} className="luxe-media-link" tabIndex={-1} aria-hidden="true">
          {still ? (
            <img
              src={sized(still.url, 800)}
              alt=""
              width={800}
              height={1000}
              className="luxe-still"
              loading={priority ? "eager" : "lazy"}
            />
          ) : null}
          {worn ? (
            <img
              src={sized(worn.url, 800)}
              alt=""
              width={800}
              height={1000}
              className="luxe-worn"
              loading="lazy"
            />
          ) : null}
        </Link>
        <QuickAdd piece={piece} />
      </div>
      <div className="luxe-meta">
        <h3 className="luxe-title">
          <Link to={`/products/${piece.handle}`}>{piece.title}</Link>
        </h3>
        <p className="luxe-price">
          {formatPrice(piece.price)}
          {piece.available ? null : <span className="luxe-soon"> · Back soon</span>}
        </p>
      </div>
    </article>
  );
}
