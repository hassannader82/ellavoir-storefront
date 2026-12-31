// Approximate local-currency hint shown next to USD prices for visitors outside the US.
// Prices are always charged in USD; this is a guide only. Rates refresh once a day.

type CurrencyStyle = { code: string; display: "code" | "symbol" | "narrowSymbol"; decimals: number };

const COUNTRY_CURRENCY: Record<string, CurrencyStyle> = {
  AE: { code: "AED", display: "code", decimals: 0 },
  SA: { code: "SAR", display: "code", decimals: 0 },
  QA: { code: "QAR", display: "code", decimals: 0 },
  KW: { code: "KWD", display: "code", decimals: 1 },
  BH: { code: "BHD", display: "code", decimals: 1 },
  OM: { code: "OMR", display: "code", decimals: 1 },
  CA: { code: "CAD", display: "symbol", decimals: 0 },
  AU: { code: "AUD", display: "symbol", decimals: 0 },
  NZ: { code: "NZD", display: "symbol", decimals: 0 },
  GB: { code: "GBP", display: "narrowSymbol", decimals: 0 },
  ...Object.fromEntries(
    ["AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK"].map(
      (c) => [c, { code: "EUR", display: "narrowSymbol", decimals: 0 } as CurrencyStyle],
    ),
  ),
};

export type LocalCurrency = CurrencyStyle & { rate: number };

const RATES_URL = "https://open.er-api.com/v6/latest/USD";
const DAY = 24 * 60 * 60;
let memo: { at: number; rates: Record<string, number> } | null = null;

async function getRates(): Promise<Record<string, number> | null> {
  const now = Date.now();
  if (memo && now - memo.at < DAY * 1000) return memo.rates;
  try {
    let response: Response | undefined;
    const cache = typeof caches !== "undefined" ? await caches.open("ellavoir-fx") : null;
    if (cache) response = await cache.match(RATES_URL);
    if (!response) {
      const fresh = await fetch(RATES_URL, { signal: AbortSignal.timeout(2500) });
      if (!fresh.ok) return memo?.rates ?? null;
      const body = await fresh.text();
      response = new Response(body, {
        headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${DAY}` },
      });
      if (cache) await cache.put(RATES_URL, response.clone());
    }
    const data = (await response.json()) as { result?: string; rates?: Record<string, number> };
    if (data.result !== "success" || !data.rates) return memo?.rates ?? null;
    memo = { at: now, rates: data.rates };
    return data.rates;
  } catch {
    return memo?.rates ?? null;
  }
}

export async function resolveLocalCurrency(request: Request): Promise<LocalCurrency | null> {
  // ?country=AE previews another country's hint (for checking the site from anywhere).
  const override = new URL(request.url).searchParams.get("country") || "";
  const country = (/^[a-zA-Z]{2}$/.test(override) ? override : request.headers.get("oxygen-buyer-country") || "").toUpperCase();
  const style = COUNTRY_CURRENCY[country];
  if (!style) return null;
  const rates = await getRates();
  const rate = rates?.[style.code];
  if (!rate || !Number.isFinite(rate)) return null;
  return { ...style, rate };
}

export function formatLocalApprox(usdAmount: number, local: LocalCurrency): string {
  const value = usdAmount * local.rate;
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: local.code,
    currencyDisplay: local.display,
    minimumFractionDigits: local.decimals,
    maximumFractionDigits: local.decimals,
  })
    .format(value)
    .replace(/\u00a0/g, " ");
  return `≈ ${formatted}`;
}
