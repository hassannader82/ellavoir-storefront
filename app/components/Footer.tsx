import { Link } from "react-router";

import { NAV_LINKS } from "~/lib/nav";
import type { StorefrontShop } from "~/lib/storefront-shop";

import { EllavoirLogo } from "./EllavoirLogo";
import { PaymentMethodIcon } from "./PaymentMethodIcon";

const linkClass =
  "min-h-touch-target text-champagne/80 hover:text-surface focus-visible:outline-accent inline-flex items-center text-sm font-normal no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors md:min-h-0";

const headingClass = "text-surface mb-4 text-[0.68rem] font-medium tracking-[0.24em] uppercase";

export function Footer({ shopInfo }: { shopInfo: StorefrontShop }) {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-on-surface text-surface w-full [--logo-cut:var(--color-on-surface)]">
      <div className="max-w-page px-margin mx-auto grid grid-cols-1 gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="min-w-0">
          <EllavoirLogo className="text-surface h-5 w-auto" title={shopInfo.name} />
          <p className="text-champagne/80 mt-6 max-w-xs text-sm leading-relaxed">
            Fine fashion jewelry in warm gold tones and luminous pearls, made to be worn every day.
          </p>
        </div>
        <nav aria-labelledby="footer-shop-heading">
          <h2 id="footer-shop-heading" className={headingClass}>
            Shop
          </h2>
          <ul role="list" className="flex flex-col gap-1 md:gap-3">
            {NAV_LINKS.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className={linkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-care-heading">
          <h2 id="footer-care-heading" className={headingClass}>
            Client care
          </h2>
          <ul role="list" className="flex flex-col gap-1 md:gap-3">
            <li>
              <Link to="/policies/shipping-policy" className={linkClass}>
                Shipping
              </Link>
            </li>
            <li>
              <Link to="/policies/refund-policy" className={linkClass}>
                Returns
              </Link>
            </li>
            <li>
              <Link to="/account" className={linkClass}>
                My account
              </Link>
            </li>
            <li>
              <a href="mailto:hello@ellavoir.com" className={linkClass}>
                hello@ellavoir.com
              </a>
            </li>
          </ul>
        </nav>
        <div>
          <h2 className={headingClass}>Shipping</h2>
          <p className="text-champagne/80 text-sm leading-relaxed">
            Tracked delivery in 5–10 business days. Free on orders over $50.
          </p>
        </div>
      </div>
      <div className="border-surface/15 border-t">
        <div className="max-w-page px-margin mx-auto flex flex-col items-start justify-between gap-4 py-6 md:flex-row md:items-center">
          <p className="text-champagne/60 text-xs tracking-[0.12em]">
            © {year} {shopInfo.name}. All rights reserved.
          </p>
          {shopInfo.paymentMethods.length > 0 ? (
            <ul role="list" aria-label="Payment methods" className="flex flex-wrap items-center gap-2">
              {shopInfo.paymentMethods.map((method) => (
                <li key={method} className="max-w-full">
                  <PaymentMethodIcon method={method} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
