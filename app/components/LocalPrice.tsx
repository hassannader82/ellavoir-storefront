import { useRouteLoaderData } from "react-router";

import { formatLocalApprox, type LocalCurrency } from "~/lib/local-currency";

function useLocalCurrency(): LocalCurrency | null {
  const root = useRouteLoaderData("root") as { localCurrency?: LocalCurrency | null } | undefined;
  return root?.localCurrency ?? null;
}

/** "≈ AED 217" beside a USD price, for visitors outside the US. Renders nothing otherwise. */
export function LocalPrice({ amount, currencyCode, className = "" }: { amount: string | number; currencyCode: string; className?: string }) {
  const local = useLocalCurrency();
  if (!local || currencyCode !== "USD") return null;
  const usd = Number(amount);
  if (!Number.isFinite(usd) || usd <= 0) return null;
  return <span className={`local-price ${className}`}>{formatLocalApprox(usd, local)}</span>;
}

/** Short explanation that the local amount is an estimate and the charge is in USD. */
export function LocalPriceNote({ variant }: { variant: "product" | "bag" }) {
  const local = useLocalCurrency();
  if (!local) return null;
  return (
    <p className="local-price-note">
      {variant === "product"
        ? `${local.code} price is approximate. You pay in USD; the final amount depends on your bank's exchange rate.`
        : `Orders are charged in USD. The ${local.code} amount is an estimate and may change with your bank's exchange rate and fees.`}
    </p>
  );
}
