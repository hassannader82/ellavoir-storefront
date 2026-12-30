import { Link } from "react-router";

import { NAV_LINKS } from "~/lib/nav";
import { SOCIAL_LINKS } from "~/lib/social";
import type { StorefrontShop } from "~/lib/storefront-shop";

import { EllavoirLogo } from "./EllavoirLogo";
import { IconFacebook, IconInstagram, IconPinterest, IconTikTok } from "./Icons";
import { ListForm } from "./EllavoirList";
import { PaymentMarks } from "./PaymentMarks";

const SOCIAL_ICONS = {
  instagram: IconInstagram,
  facebook: IconFacebook,
  pinterest: IconPinterest,
  tiktok: IconTikTok,
};

export function Footer({ shopInfo }: { shopInfo: StorefrontShop }) {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-crest" data-reveal>
        <EllavoirLogo className="text-surface h-[22px] w-auto md:h-[26px]" title={shopInfo.name} />
        <p className="footer-tagline font-heading">Ella, her. Voir, to see.</p>
      </div>

      <section className="footer-list" aria-labelledby="footer-list-title" data-reveal>
        <p className="caps text-accent">The Ellavoir List</p>
        <h2 id="footer-list-title" className="footer-list-title">
          New pieces, first.
        </h2>
        <p className="footer-list-text">
          Early access to each new piece, and your first order ships free.
        </p>
        <ListForm />
      </section>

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
              <Link to="/policies/refund-policy">Returns & guarantee</Link>
            </li>
            <li>
              <Link to="/policies/privacy-policy">Privacy</Link>
            </li>
            <li>
              <Link to="/policies/terms-of-service">Terms</Link>
            </li>
            <li>
              <Link to="/policies/contact-information">Contact</Link>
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
            <li>
              <Link to="/gifts">The gift edit</Link>
            </li>
            <li>
              <address className="footer-address">
                <span className="footer-address-label">Mailing address</span>
                <span>800 N King Street</span>
                <span>Suite 304-1626</span>
                <span>Wilmington, DE 19801</span>
                <span>United States</span>
              </address>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-base">
        <PaymentMarks tone="dark" />
        <ul className="footer-social" role="list" aria-label="Ellavoir on social media">
          {SOCIAL_LINKS.filter((s) => s.url).map((s) => {
            const Icon = SOCIAL_ICONS[s.id];
            return (
              <li key={s.id}>
                <a href={s.url!} target="_blank" rel="noopener noreferrer" aria-label={`Ellavoir on ${s.label}`}>
                  <Icon />
                </a>
              </li>
            );
          })}
        </ul>
        <p>
          © {year} {shopInfo.name}
        </p>
      </div>
    </footer>
  );
}
