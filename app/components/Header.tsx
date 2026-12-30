import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";

import { useCart } from "~/lib/cart";
import { CART_DRAWER_ID, SEARCH_DRAWER_ID, openDialogFromLinkClick } from "~/lib/cart-drawer";
import { NAV_LINKS } from "~/lib/nav";
import type { StorefrontShop } from "~/lib/storefront-shop";

import { EllavoirLogo } from "./EllavoirLogo";
import { IconBag, IconSearch } from "./Icons";

import { MobileNav, MobileNavTrigger } from "./MobileNav";



function cartCountLabel(count: number) {
  return count === 1 ? "Bag (1 piece)" : `Bag (${count} pieces)`;
}

function liveCartCountLabel(count: number) {
  return count === 1 ? "1 item in cart" : `${count} items in cart`;
}

function displayCount(count: number) {
  return count > 99 ? "99+" : String(count);
}

// Outside /cart the count fills in after the first browser load, so the live region stays silent
// until the shopper changes the count, instead of announcing the loaded count on every page. A
// change made during the load counts: the first loaded count already includes it.
function useCartCountAnnouncement(totalQuantity: number, loading: boolean): string {
  const mountedQuantity = useRef(totalQuantity);
  const loadedQuantity = useRef<number | null>(null);
  const changedDuringLoad = useRef(false);
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    if (loading) {
      if (totalQuantity !== mountedQuantity.current) changedDuringLoad.current = true;
      return;
    }
    if (loadedQuantity.current === null) {
      loadedQuantity.current = totalQuantity;
      if (changedDuringLoad.current) setChanged(true);
    } else if (totalQuantity !== loadedQuantity.current) {
      setChanged(true);
    }
  }, [loading, totalQuantity]);
  return changed ? liveCartCountLabel(totalQuantity) : "";
}

/** Hides the bar slowly while the reader scrolls down and brings it back on the way up. */
function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      if (y < 160) setHidden(false);
      else if (y > last + 6) setHidden(true);
      else if (y < last - 6) setHidden(false);
      last = y;
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return { hidden, scrolled };
}


export function Header({ shopInfo }: { shopInfo: StorefrontShop }) {
  const totalQuantity = useCart((state) => state.data.totalQuantity);
  // During the first load the count covers only changes made so far, so show none.
  const loading = useCart((state) => state.loading);
  const cartCountAnnouncement = useCartCountAnnouncement(totalQuantity, loading);
  const { hidden, scrolled } = useHideOnScroll();
  // Over the home page's photographs the bar is clear, with ivory type, until the reader scrolls.
  const over = useLocation().pathname === "/" && !scrolled;

  return (
    <header
      className={`site-header ${hidden ? "is-hidden" : ""} ${scrolled ? "is-scrolled" : ""} ${over ? "is-over" : ""}`}
      data-header
    >
      <div className="site-header-inner" data-header-nav-group>
        <div className="flex min-w-0 items-center">
          <div className="-ms-2 xl:hidden" data-hamburger-wrapper>
            <MobileNavTrigger />
          </div>
          <span className="ms-1 sm:hidden">
            <Link
              to="/search"
              className="header-icon-link"
              aria-label="Search"
              aria-controls={SEARCH_DRAWER_ID}
              aria-haspopup="dialog"
              onClick={(event) => openDialogFromLinkClick(event, SEARCH_DRAWER_ID)}
            >
              <IconSearch className="size-[21px]" />
            </Link>
          </span>
          <nav aria-label="Main navigation" className="hidden items-center gap-9 xl:flex" data-desktop-nav>
            {[...NAV_LINKS.slice(0, 4), ...NAV_LINKS.slice(5)].map((item) => (
              <Link key={item.to} to={item.to} className="nav-link">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <Link
          to="/"
          aria-label={`${shopInfo.name} home`}
          className="site-header-logo focus-visible:outline-accent focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4"
        >
          <EllavoirLogo className="h-[15px] w-auto md:h-[19px]" title={shopInfo.name} />
        </Link>

        <div className="flex items-center justify-end gap-5 md:gap-7">
          <span className="hidden sm:inline">
            <Link
              to="/search"
              className="nav-link"
              aria-controls={SEARCH_DRAWER_ID}
              aria-haspopup="dialog"
              data-testid="search-trigger"
              onClick={(event) => openDialogFromLinkClick(event, SEARCH_DRAWER_ID)}
            >
              Search
            </Link>
          </span>
          <span className="hidden sm:inline">
            <Link to="/account" className="nav-link">
              Account
            </Link>
          </span>
          <Link
            to="/cart"
            className="nav-link"
            aria-label={loading ? "Bag" : cartCountLabel(totalQuantity)}
            aria-controls={CART_DRAWER_ID}
            aria-haspopup="dialog"
            data-testid="cart-trigger"
            onClick={(event) => openDialogFromLinkClick(event, CART_DRAWER_ID)}
          >
            <span className="hidden sm:inline">Bag</span>
            <span className="bag-count-text hidden sm:inline-block" key={totalQuantity}>
              {!loading && totalQuantity > 0 ? `(${displayCount(totalQuantity)})` : ""}
            </span>
            <span className="header-bag-icon sm:hidden" aria-hidden="true">
              <IconBag className="size-[21px]" />
              {!loading && totalQuantity > 0 ? (
                <span className="header-bag-badge" key={totalQuantity}>
                  {displayCount(totalQuantity)}
                </span>
              ) : null}
            </span>
          </Link>
          <span aria-live="polite" aria-atomic="true" className="sr-only">
            {cartCountAnnouncement}
          </span>
        </div>
      </div>
      <MobileNav />
    </header>
  );
}
