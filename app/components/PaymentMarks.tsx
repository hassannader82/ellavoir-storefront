import { useRouteLoaderData } from "react-router";

import { getPaymentMethodIconUrl } from "~/lib/payment-icons";
import type { loader as rootLoader } from "~/root";

import { IconLock } from "./Icons";

const CARDS = ["Visa", "Mastercard", "American Express", "Discover"] as const;

/**
 * The ways to pay, shown as Shopify's official payment marks set on quiet tiles:
 * the brands the shop reports, plus PayPal and the cards PayPal takes.
 */
export function PaymentMarks({
  className = "",
  tone = "light",
  note = true,
}: {
  className?: string;
  tone?: "light" | "dark";
  note?: boolean;
}) {
  const root = useRouteLoaderData<typeof rootLoader>("root");
  const reported = root?.shopInfo.paymentMethods ?? [];
  const methods = Array.from(new Set([...reported, ...CARDS]));
  return (
    <div className={`pay-marks pay-marks-${tone} ${className}`}>
      <span className="pay-secure">
        <IconLock className="size-[15px]" /> Secure checkout
      </span>
      <ul role="list" aria-label="Accepted payment methods" className="flex flex-wrap items-center gap-1.5">
        <li className="pay-tile pay-paypal" aria-label="PayPal">
          <span aria-hidden="true">PayPal</span>
        </li>
        {methods.map((method) => {
          const src = getPaymentMethodIconUrl(method);
          return src ? (
            <li key={method} className="pay-tile">
              <img src={src} alt={method} width={38} height={24} loading="lazy" />
            </li>
          ) : null;
        })}
      </ul>
      {note ? <span className="pay-note">Cards accepted through PayPal</span> : null}
    </div>
  );
}
