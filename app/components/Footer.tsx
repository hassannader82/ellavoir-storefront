import { Link } from "react-router";

import { NAV_LINKS } from "~/lib/nav";
import type { StorefrontShop } from "~/lib/storefront-shop";

import { EllavoirLogo } from "./EllavoirLogo";

const soft = "text-champagne";

export function Footer({ shopInfo }: { shopInfo: StorefrontShop }) {
  const year = new Date().getFullYear();
  const payments = shopInfo.paymentMethods.length
    ? shopInfo.paymentMethods.join(", ")
    : "PayPal, Visa, Mastercard";

  return (
    <footer className="site-footer">
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 text-[0.95rem] md:grid-cols-12 md:gap-x-[var(--page-gutter)]">
        <div className="md:col-span-3">
          <p>Ellavoir</p>
          <p className={`${soft} mt-1`}>Gold and pearl jewelry, made to be worn every day.</p>
        </div>
        <nav aria-labelledby="footer-shop" className="md:col-span-3">
          <h2 id="footer-shop">Shop</h2>
          <ul role="list" className={`${soft} mt-1 grid gap-1`}>
            {NAV_LINKS.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-care" className="md:col-span-3">
          <h2 id="footer-care">Client care</h2>
          <ul role="list" className={`${soft} mt-1 grid gap-1`}>
            <li>
              <Link to="/policies/shipping-policy">Shipping</Link>
            </li>
            <li>
              <Link to="/policies/refund-policy">Returns</Link>
            </li>
            <li>
              <Link to="/policies/privacy-policy">Privacy</Link>
            </li>
            <li>
              <Link to="/account">My account</Link>
            </li>
          </ul>
        </nav>
        <div className="md:col-span-3">
          <h2>Write to us</h2>
          <p className={`${soft} mt-1`}>
            <a href="mailto:hello@ellavoir.com">hello@ellavoir.com</a>
          </p>
          <p className={`${soft} mt-4`}>Free tracked shipping over $50.</p>
          <p className={soft}>Pay with {payments}.</p>
        </div>
      </div>

      <div aria-hidden="true" />

      <div>
        <EllavoirLogo className="text-surface block h-auto w-full" title={shopInfo.name} />
        <p className={`${soft} mt-5 text-[0.8125rem]`}>
          © {year} {shopInfo.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
