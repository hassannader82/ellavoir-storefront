import { useEffect, useMemo, useRef, useState, type SubmitEvent } from "react";
import { Link } from "react-router";

import { useCart, useCartForm } from "~/lib/cart";
import { closeCartDrawer, configureOpenCartAction, CART_DRAWER_ID } from "~/lib/cart-drawer";
import { formatPrice } from "~/lib/money";

import { publishCartViewed } from "./AnalyticsTrackers";
import { IconCheck, IconClose, IconLock } from "./Icons";
import { PaymentMarks } from "./PaymentMarks";

function CartErrorBanner() {
  const errors = useCart((state) => state.errors);
  const [dismissedAt, setDismissedAt] = useState(0);
  const messages = useMemo(() => {
    const lines = [...errors.lines.values()].flatMap((group) => group.userErrors);
    return [...errors.network, ...errors.cart.userErrors, ...lines].map((error) => error.message);
  }, [errors]);

  if (messages.length === 0 || errors.lastUpdatedAt <= dismissedAt) return null;

  return (
    <div className="border-border bg-surface-secondary mx-4 mb-2 rounded p-3 text-sm" role="alert">
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-1">
          {messages.map((message) => (
            <p key={message} className="text-critical">
              {message}
            </p>
          ))}
        </div>
        <button
          type="button"
          className="button-ghost focus-visible:outline-accent rounded px-2 py-1 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          onClick={() => setDismissedAt(errors.lastUpdatedAt)}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

function hasPendingCost(pending: {
  cost?: boolean;
  discountCodes: Set<string>;
  lines: Set<string>;
}): boolean {
  return pending.cost ?? (pending.lines.size > 0 || pending.discountCodes.size > 0);
}

function useCartStatusMessage(): string {
  const pending = useCart((state) => state.pending);
  const revalidating = useCart((state) => "revalidating" in state && state.revalidating === true);
  const networkErrors = useCart((state) => state.errors.network);
  const isPending = hasPendingCost(pending) || revalidating;
  const [sawPending, setSawPending] = useState(false);

  useEffect(() => {
    if (isPending) setSawPending(true);
  }, [isPending]);

  if (isPending) return "Updating cart totals";
  if (sawPending && networkErrors.length === 0) return "Cart totals updated";
  return "";
}

type CartLineView = {
  id: string;
  quantity: number;
  cost: { totalAmount: { amount: string; currencyCode: string } };
  attributes?: Array<{ key: string; value: string | null }>;
  merchandise?: {
    title?: string | null;
    selectedOptions?: Array<{ name: string; value: string }> | null;
    image?: { url: string; altText?: string | null } | null;
    product?: { title?: string | null; handle?: string | null } | null;
  } | null;
};

export function CartLineItem({
  line,
  emptyCartFocusId,
}: {
  line: CartLineView;
  emptyCartFocusId: string;
}) {
  const { formProps, register } = useCartForm();
  const pendingLines = useCart((state) => state.pending.lines);
  const lineError = useCart((state) => state.errors.lines.get(line.id));
  const merchandise = line.merchandise;
  const product = merchandise?.product;
  const pending = pendingLines.has(line.id);
  // A line the store shows before the server creates it has no server ID to change yet.
  const unconfirmed = line.id.startsWith("optimistic:");
  const optionText = merchandise?.selectedOptions
    ?.map((option: { name: string; value: string }) => option.value)
    .join(" / ");
  const errorId = `cart-line-error-${line.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

  // Removing a line unmounts the control that holds focus. Move focus to the same
  // control on a neighbouring line (or `emptyCartFocusId`) while the line still exists.
  const moveFocusBeforeRemoval = (event: SubmitEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    if (!form.contains(document.activeElement)) return;
    const intent = event.nativeEvent.submitter?.getAttribute("value");
    const quantity = new FormData(form).get("quantity");
    const removesLine =
      intent === "remove" ||
      (intent === "decrease" && line.quantity <= 1) ||
      (intent === "set" && Number(quantity) <= 0);
    if (!removesLine) return;

    const item = form.closest("li");
    const neighbour = item?.nextElementSibling ?? item?.previousElementSibling;
    const selector = intent === "set" ? 'input[name="quantity"]' : `button[value="${intent}"]`;
    const target =
      neighbour?.querySelector<HTMLElement>(selector) ?? document.getElementById(emptyCartFocusId);
    target?.focus();
  };

  return (
    <li
      className={`flex gap-3 py-4 transition-opacity ${pending ? "opacity-60" : ""}`}
      data-testid="cart-line"
      {...(pending ? { "aria-busy": "true" } : {})}
    >
      <div className="bg-surface-secondary h-24 w-20 shrink-0 overflow-hidden">
        {merchandise?.image ? (
          <img
            src={merchandise.image.url}
            alt={merchandise.image.altText ?? product?.title ?? merchandise.title ?? ""}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-heading text-on-surface text-[1.2rem] leading-tight">
          {product?.handle ? (
            <Link to={`/products/${product.handle}`} className="text-on-surface no-underline">
              {product.title ?? merchandise?.title ?? "Product"}
            </Link>
          ) : (
            (product?.title ?? merchandise?.title ?? "Product")
          )}
        </p>
        {optionText ? <p className="text-on-surface-secondary mt-1 text-xs">{optionText}</p> : null}
        {line.attributes
          ?.filter((attr) => !attr.key.startsWith("_") && attr.value != null)
          .map((attr) => (
            <p key={attr.key} className="text-on-surface-secondary mt-1 text-xs italic">
              {attr.key}: {attr.value}
            </p>
          ))}
        <p className={`text-on-surface mt-2 text-sm ${pending ? "opacity-50" : ""}`}>
          {formatPrice(line.cost.totalAmount)}
        </p>
        <form
          {...formProps({ beforeSubmit: moveFocusBeforeRemoval })}
          className="mt-3 flex items-center gap-2"
        >
          <button {...register("set")} />
          <input type="hidden" {...register("lineId", { value: line.id })} />
          <div className="quantity-selector-outlined rounded-input inline-flex items-center">
            <button
              type="submit"
              {...register("decrease")}
              disabled={unconfirmed}
              className="text-on-surface-secondary hover:text-on-surface inline-flex size-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-[color,transform] motion-safe:active:scale-[0.90]"
              aria-label={`Decrease quantity for ${product?.title ?? merchandise?.title ?? "item"}`}
            >
              <img src="/icons/icon-minus.svg" alt="" className="size-4" aria-hidden="true" />
            </button>
            <input
              {...register("quantity", { value: line.quantity, interactive: true })}
              disabled={unconfirmed}
              className={`number-reset text-on-surface h-11 w-12 rounded-none border-0 bg-transparent p-0 text-center text-sm ${pending ? "opacity-50" : ""}`}
              aria-label="Quantity"
              aria-describedby={lineError?.userErrors.length ? errorId : undefined}
              aria-invalid={lineError?.userErrors.length ? true : undefined}
            />
            <button
              type="submit"
              {...register("increase")}
              disabled={unconfirmed}
              className="text-on-surface-secondary hover:text-on-surface inline-flex size-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-[color,transform] motion-safe:active:scale-[0.90]"
              aria-label={`Increase quantity for ${product?.title ?? merchandise?.title ?? "item"}`}
            >
              <img src="/icons/icon-plus.svg" alt="" className="size-4" aria-hidden="true" />
            </button>
          </div>
          <button
            type="submit"
            {...register("remove")}
            disabled={unconfirmed}
            className="text-on-surface-secondary hover:text-on-surface ms-auto inline-flex h-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={`Remove ${product?.title ?? merchandise?.title ?? "item"}`}
          >
            <span className="text-sm underline underline-offset-4">Remove</span>
          </button>
        </form>
        {lineError?.userErrors.length ? (
          <p id={errorId} className="text-critical mt-2 text-sm" role="alert">
            {lineError.userErrors[0]?.message}
          </p>
        ) : null}
      </div>
    </li>
  );
}

const FREE_SHIPPING = 50;

function FreeShippingMeter({ amount, currencyCode }: { amount: number; currencyCode: string }) {
  const left = Math.max(0, FREE_SHIPPING - amount);
  const ratio = Math.min(1, amount / FREE_SHIPPING);
  return (
    <div className="bag-meter">
      <p>
        {left > 0 ? (
          <>
            You are {formatPrice({ amount: left.toFixed(2), currencyCode })} away from free tracked
            shipping.
          </>
        ) : (
          <>Your order ships free, with tracking.</>
        )}
      </p>
      <div
        className="bag-meter-track"
        role="progressbar"
        aria-label="Progress to free shipping"
        aria-valuemin={0}
        aria-valuemax={FREE_SHIPPING}
        aria-valuenow={Math.min(amount, FREE_SHIPPING)}
      >
        <span style={{ transform: `scaleX(${ratio})` }} />
      </div>
    </div>
  );
}

type LineLike = CartLineView & { merchandise?: CartLineView["merchandise"] & { id?: string } };

/** The piece just added is shown large at the top of the bag. */
function useFeaturedLine(lines: LineLike[]) {
  const seen = useRef<Map<string, number> | null>(null);
  const [featured, setFeatured] = useState<string | null>(null);
  useEffect(() => {
    const now = new Map<string, number>();
    for (const line of lines) {
      const key = line.merchandise?.id ?? line.id;
      now.set(key, (now.get(key) ?? 0) + line.quantity);
    }
    if (seen.current) {
      for (const [key, qty] of now) {
        if (qty > (seen.current.get(key) ?? 0)) setFeatured(key);
      }
    }
    seen.current = now;
  }, [lines]);
  const key = featured ?? null;
  return lines.find((line) => (line.merchandise?.id ?? line.id) === key) ?? null;
}

function FeaturedPiece({ line }: { line: LineLike }) {
  const merchandise = line.merchandise;
  const product = merchandise?.product;
  const title = product?.title ?? merchandise?.title ?? "Your piece";
  return (
    <div className="bag-featured" key={line.merchandise?.id ?? line.id}>
      <p className="bag-added">
        <IconCheck /> Added to your bag
      </p>
      <div className="bag-featured-frame">
        {merchandise?.image ? (
          <img src={`${merchandise.image.url}${merchandise.image.url.includes("?") ? "&" : "?"}width=900`} alt={merchandise.image.altText ?? title} />
        ) : null}
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <p className="font-heading text-[1.6rem] leading-tight">
          {product?.handle ? <Link to={`/products/${product.handle}`}>{title}</Link> : title}
        </p>
        <p className="shrink-0">{formatPrice(line.cost.totalAmount)}</p>
      </div>
    </div>
  );
}

function CartLines() {
  const loading = useCart((state) => state.loading);
  const lines = useCart((state) => state.data.lines.nodes) as LineLike[];
  const featured = useFeaturedLine(lines);

  if (lines.length === 0) {
    if (loading) {
      return <p className="text-on-surface-secondary type-body-sm">Opening your bag…</p>;
    }
    return (
      <div className="bag-empty">
        <p className="font-heading text-[2rem] leading-tight">Your bag is waiting.</p>
        <p className="text-on-surface-secondary mt-3">
          Start with a piece you would wear every day.
        </p>
        <Link
          to="/collections/all"
          className="btn btn-ink mt-8"
          onClick={() => closeCartDrawer()}
        >
          Discover the collection
        </Link>
      </div>
    );
  }

  // A change made during the first load shows before the rest of the cart arrives.
  return (
    <>
      {featured ? <FeaturedPiece line={featured} /> : null}
      {featured ? <h3 className="bag-subhead">In your bag</h3> : null}
      <ul role="list" className="grid gap-2">
        {lines.map((line) => (
          <CartLineItem key={line.id} line={line} emptyCartFocusId="cart-drawer-title" />
        ))}
      </ul>
      {loading ? (
        <p className="text-on-surface-secondary type-body-sm mt-4">Loading the rest of your bag…</p>
      ) : null}
    </>
  );
}

function CartFooter() {
  const cart = useCart((state) => state.data);
  const pending = useCart((state) => state.pending);
  const revalidating = useCart((state) => "revalidating" in state && state.revalidating === true);
  const hasLines = cart.lines.nodes.length > 0;
  const isPending = hasPendingCost(pending) || revalidating;

  if (!hasLines) return null;
  const total = cart.cost.totalAmount;

  return (
    <div className="bag-footer">
      <FreeShippingMeter amount={Number(total.amount)} currencyCode={total.currencyCode} />
      <div className="mt-5 flex items-baseline justify-between" aria-busy={isPending}>
        <span>
          Subtotal
          {isPending ? <span aria-hidden="true"> (updating)</span> : null}
        </span>
        <span className={`font-heading text-[1.6rem] ${isPending ? "opacity-60" : ""}`}>
          {formatPrice(total)}
        </span>
      </div>
      {cart.checkoutUrl ? (
        <a href={cart.checkoutUrl} className="btn btn-ink mt-4 w-full">
          <IconLock /> Checkout securely
        </a>
      ) : null}
      <button
        type="button"
        className="text-link mx-auto mt-3 flex min-h-11"
        onClick={() => closeCartDrawer()}
      >
        Continue shopping
      </button>
      <PaymentMarks className="mt-3 justify-center" />
    </div>
  );
}

export function CartDrawer() {
  const totalQuantity = useCart((state) => state.data.totalQuantity);
  const loading = useCart((state) => state.loading);
  const cart = useCart((state) => state.data);
  const statusMessage = useCartStatusMessage();

  useEffect(() => {
    configureOpenCartAction();
    const dialog = document.getElementById(CART_DRAWER_ID);
    if (!(dialog instanceof HTMLDialogElement)) return;
    const handleToggle = () => {
      if (dialog.open) publishCartViewed(cart);
    };
    dialog.addEventListener("toggle", handleToggle);
    return () => dialog.removeEventListener("toggle", handleToggle);
  }, [cart]);

  return (
    <>
      <span
        role="status"
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
        data-cart-status
      >
        {statusMessage}
      </span>
      <dialog
        id={CART_DRAWER_ID}
        className="drawer-right bg-surface text-on-surface"
        aria-labelledby="cart-drawer-title"
        data-testid="cart-drawer"
        closedby="any"
      >
        <div className="flex h-full flex-col">
          <div className="flex shrink-0 items-center px-6 pt-5 pb-3">
            <div className="flex flex-1 items-center gap-2">
              <h2
                id="cart-drawer-title"
                tabIndex={-1}
                className="font-heading text-on-surface text-[1.75rem]"
              >
                Your bag
              </h2>
              {loading ? null : (
                <span className="text-on-surface-secondary text-sm">
                  {totalQuantity} {totalQuantity === 1 ? "piece" : "pieces"}
                </span>
              )}
            </div>
            <button
              type="button"
              commandfor={CART_DRAWER_ID}
              command="close"
              className="button-icon focus-visible:outline-accent inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
              aria-label="Close"
              onClick={() => closeCartDrawer()}
            >
              <IconClose />
            </button>
          </div>
          <CartErrorBanner />
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            <CartLines />
          </div>
          <CartFooter />
        </div>
      </dialog>
    </>
  );
}
