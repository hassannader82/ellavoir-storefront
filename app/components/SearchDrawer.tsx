import {
  getPredictiveSearchItemUrl,
  getSearchLinkProps,
  getSearchResultUrl,
} from "@shopify/hydrogen";
import type { PredictiveSearchProductItem, PredictiveSearchState } from "@shopify/hydrogen";
import {
  PredictiveSearchProvider,
  usePredictiveSearch,
  usePredictiveSearchActions,
  usePredictiveSearchForm,
  ProductView,
} from "@shopify/hydrogen/react";
import { useRef } from "react";
import { Link, createPath, useLocation, useNavigate, useResolvedPath } from "react-router";
import type { NavigateOptions } from "react-router";

import { SEARCH_DRAWER_ID, closeSearchDrawer } from "~/lib/cart-drawer";
import { formatPrice } from "~/lib/money";
import { describeSuggestions } from "~/lib/predictive-search";
import { NAV_LINKS } from "~/lib/nav";

import { IconClose, IconSearch } from "./Icons";
import { routeTemplates } from "~/lib/route-templates";

const SEARCH_PAGE_PATH = "/search";
const TITLE_ID = "search-drawer-title";
const INPUT_ID = "search-drawer-query";
const RESULTS_ID = "search-drawer-results";

export function SearchDrawer() {
  return (
    <PredictiveSearchProvider searchAction={SEARCH_PAGE_PATH}>
      <SearchDialog />
    </PredictiveSearchProvider>
  );
}

/** Closes the drawer and opens the search page with the router. */
function useOpenSearchPage() {
  const navigate = useNavigate();
  return (url: string, options?: NavigateOptions) => {
    closeSearchDrawer();
    return navigate(url, options);
  };
}

function SearchDialog() {
  const openSearchPage = useOpenSearchPage();
  const { clear } = usePredictiveSearchActions();
  const { formProps, register } = usePredictiveSearchForm();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <dialog
      id={SEARCH_DRAWER_ID}
      className="drawer-right bg-surface text-on-surface"
      aria-labelledby={TITLE_ID}
      data-testid="search-drawer"
      closedby="any"
      onClose={() => {
        // Assigning through the element keeps React's input value tracker in
        // sync. form.reset() bypasses it, so a later paste of the same term
        // would land on the stale tracked value and never fire onChange.
        if (inputRef.current) inputRef.current.value = "";
        clear();
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex shrink-0 items-center gap-3 px-6 pt-8 pb-4">
          <h2 id={TITLE_ID} className="sr-only">
            Search
          </h2>
          <form
            {...formProps({
              className: "relative flex-1",
              "aria-labelledby": TITLE_ID,
              onNavigate: openSearchPage,
            })}
          >
            <label htmlFor={INPUT_ID} className="sr-only">
              Search products
            </label>
            <span
              className="text-on-surface pointer-events-none absolute start-0 top-1/2 inline-flex size-6 -translate-y-1/2"
              aria-hidden="true"
            >
              <IconSearch className="size-6" />
            </span>
            <input
              ref={inputRef}
              {...register("query", {
                id: INPUT_ID,
                placeholder: "Search pearls, gold, rings…",
                "aria-controls": RESULTS_ID,
                className: "search-input",
                onKeyDown: (event) => {
                  // Chromium spends the first Escape on clearing a type=search
                  // input, which would stop the dialog's own Escape handling.
                  if (event.key !== "Escape") return;
                  event.preventDefault();
                  closeSearchDrawer();
                },
              })}
            />
          </form>
          <button
            type="button"
            commandfor={SEARCH_DRAWER_ID}
            command="close"
            className="button-icon focus-visible:outline-accent inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
            aria-label="Close"
            onClick={() => closeSearchDrawer()}
          >
            <IconClose />
          </button>
        </div>
        <SearchSuggestions />
      </div>
    </dialog>
  );
}

function SearchSuggestions() {
  const openSearchPage = useOpenSearchPage();
  const state = usePredictiveSearch();
  const { status, result, term } = state;
  const location = useLocation();
  const resultsUrl = getSearchResultUrl({ baseUrl: SEARCH_PAGE_PATH, term });
  const resultsPath = useResolvedPath(resultsUrl);
  // As a router Link does, replace the history entry for a link to the current URL, so Back
  // does not show the same results again.
  const replace = createPath(location) === createPath(resultsPath);

  return (
    <div id={RESULTS_ID} className="flex-1 overflow-y-auto px-6 pb-8" aria-busy={status === "loading"}>
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {describeSuggestions(state)}
      </p>
      <SuggestionsBody status={status} result={result} />
      {term.length > 0 ? (
        <a
          {...getSearchLinkProps(resultsUrl, {
            onNavigate: (url) => openSearchPage(url, { replace }),
          })}
          className="text-on-surface focus-visible:outline-accent mt-4 inline-flex min-h-11 items-center text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          View all results for “{term}”
        </a>
      ) : null}
    </div>
  );
}

type SuggestionsBodyProps = Pick<PredictiveSearchState, "status" | "result">;

function SuggestionsBody({ status, result }: SuggestionsBodyProps) {
  switch (status) {
    case "idle":
      return <SearchStart />;
    case "error":
      return (
        <p role="alert" className="text-critical text-sm">
          Suggestions are unavailable right now. Use the full search page instead.
        </p>
      );
    case "loading":
      if (result.items.products.length === 0) {
        return <p className="text-on-surface-secondary text-sm">Searching…</p>;
      }
      return <SuggestionList products={result.items.products} term={result.term} stale />;
    case "success":
      if (result.items.products.length === 0) {
        return <p className="text-on-surface-secondary text-sm">No results for “{result.term}”</p>;
      }
      return <SuggestionList products={result.items.products} term={result.term} />;
  }
}

type SuggestionListProps = {
  products: readonly PredictiveSearchProductItem[];
  term: string;
  stale?: boolean;
};

function SuggestionList({ products, term, stale = false }: SuggestionListProps) {
  return (
    <ul role="list" className={stale ? "grid gap-1 opacity-60" : "grid gap-1"}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductView product={product} context="search" className="block">
            <SuggestionLink product={product} term={term} />
          </ProductView>
        </li>
      ))}
    </ul>
  );
}

function SuggestionLink({ product, term }: { product: PredictiveSearchProductItem; term: string }) {
  const variant = product.selectedOrFirstAvailableVariant;
  const image = variant?.image ?? null;

  return (
    <Link
      to={getPredictiveSearchItemUrl(product, { routes: routeTemplates, term })}
      className="search-hit hover:bg-surface-secondary focus-visible:outline-accent flex items-center gap-4 p-2 no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
      onClick={() => closeSearchDrawer()}
    >
      {image !== null ? (
        <img
          src={image.url}
          alt={image.altText ?? ""}
          width={48}
          height={48}
          className="bg-surface-secondary h-20 w-16 shrink-0 object-cover"
          loading="lazy"
        />
      ) : (
        <span className="bg-surface-secondary h-20 w-16 shrink-0" aria-hidden="true" />
      )}
      <span className="flex min-w-0 flex-col">
        <span className="font-heading text-on-surface line-clamp-2 text-[1.25rem] leading-tight">
          {product.title}
        </span>
        {variant !== null ? (
          <span className="text-on-surface-secondary text-sm">{formatPrice(variant.price)}</span>
        ) : null}
      </span>
    </Link>
  );
}

function SearchStart() {
  return (
    <div className="search-start">
      <p className="text-on-surface-secondary">Browse by piece</p>
      <ul role="list" className="mt-4 grid gap-1">
        {NAV_LINKS.map((item) => (
          <li key={item.to}>
            <Link to={item.to} className="search-suggestion" onClick={() => closeSearchDrawer()}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
