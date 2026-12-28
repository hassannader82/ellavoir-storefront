import { Link } from "react-router";

import { NAV_LINKS } from "~/lib/nav";
import type { StorefrontShop } from "~/lib/storefront-shop";

import { EllavoirLogo } from "./EllavoirLogo";
import { PaymentMarks } from "./PaymentMarks";

export function Footer({ shopInfo }: { shopInfo: StorefrontShop }) {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-crest" data-reveal>
        <EllavoirLogo className="text-surface h-[22px] w-auto md:h-[26px]" title={shopInfo.name} />
        <p className="footer-tagline font-heading">Ella, her. Voir, to see.</p>
      </div>

      <div className="footer-columns">
        <nav aria-labelledby="footer-shop">
          <h2 id="footer-shop" className="footer-head">
            The collection
          </h2>
          <ul role="list">
            {NAV_LINKS.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-care">
          <h2 id="footer-care" className="footer-head">
            Client care
          </h2>
          <ul role="list">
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
              <Link to="/policies/terms-of-service">Terms</Link>
            </li>
          </ul>
        </nav>
        <div>
          <h2 className="footer-head">The house</h2>
          <ul role="list">
            <li>
              <a href="mailto:hello@ellavoir.com">hello@ellavoir.com</a>
            </li>
            <li>
              <Link to="/account">My account</Link>
            </li>
            <li>Free tracked shipping over $50</li>
          </ul>
        </div>
      </div>

      <div className="footer-base">
        <PaymentMarks tone="dark" />
        <p>
          © {year} {shopInfo.name}
        </p>
      </div>
    </footer>
  );
}
