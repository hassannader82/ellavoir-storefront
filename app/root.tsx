import {
  getHtmlLang,
  handleShopifyRedirects,
  handleShopifyRoutes,
  withStorefrontRateLimit,
} from "@shopify/hydrogen";
import { LocaleProvider, ShopifyScripts } from "@shopify/hydrogen/react";
import type { ReactNode } from "react";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useNavigate,
  useRouteLoaderData,
} from "react-router";

import {
  CartAnalyticsTracker,
  MetaCartTracker,
  PageViewedTracker,
} from "~/components/AnalyticsTrackers";
import { AnnouncementBar } from "~/components/AnnouncementBar";
import { CartDrawer } from "~/components/CartDrawer";
import { Footer } from "~/components/Footer";
import { Header } from "~/components/Header";
import { Intro, INTRO_SCRIPT } from "~/components/Intro";
import { ListInvite } from "~/components/EllavoirList";
import { Signature } from "~/components/Signature";
import { SearchDrawer } from "~/components/SearchDrawer";
import { CartProvider } from "~/lib/cart";
import { cartHandlers } from "~/lib/cart-handlers";
import { useNonce } from "~/lib/csp";
import { META_PIXEL_SCRIPT } from "~/lib/meta-pixel";
import { createRequestCustomerAccount, customerAccountContext } from "~/lib/customer-account";
import { envContext } from "~/lib/env";
import { predictiveSearchHandlers } from "~/lib/predictive-search-handlers";
import { loadRootLayout } from "~/lib/root-layout";
import { useReveal } from "~/lib/reveal";
import { routeTemplates } from "~/lib/route-templates";
import { resolveLocalCurrency } from "~/lib/local-currency";
import { toRoutedRequest } from "~/lib/routed-request";
import { createEphemeralSessionManager } from "~/lib/session";
import { analyticsConsent, resolveShopIdentity } from "~/lib/shop";
import { createRequestStorefrontClient, storefrontClientContext } from "~/lib/storefront";
import { cacheContext, waitUntilContext } from "~/lib/worker-context";

import type { Route } from "./+types/root";
import type { loader as cartLoader } from "./routes/cart";

import appStylesHref from "./app.css?url";

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: appStylesHref },
  { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
  { rel: "icon", href: "/favicon-512.png", type: "image/png" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/manifest.webmanifest" },
];

export const middleware: Route.MiddlewareFunction[] = [
  async ({ context, request: rawRequest, url }, next) => {
    const request = toRoutedRequest(rawRequest, url);
    const env = context.get(envContext);
    const storefrontClient = createRequestStorefrontClient(
      request,
      env,
      context.get(cacheContext),
      context.get(waitUntilContext),
    );
    const requestContext = storefrontClient.requestContext;
    const customerAccount = await createRequestCustomerAccount(request, env, requestContext);
    const sessionManager =
      customerAccount?.customerAccount.sessionManager ?? createEphemeralSessionManager(request);

    const shopifyRoute = handleShopifyRoutes({
      request,
      requestContext,
      sessionManager,
      storefrontClient,
      routeTemplates,
      rateLimitHandling: "response",
      handlers: customerAccount
        ? [cartHandlers, predictiveSearchHandlers, customerAccount.handlers]
        : [cartHandlers, predictiveSearchHandlers],
    });

    if (shopifyRoute) return shopifyRoute;

    context.set(storefrontClientContext, storefrontClient);
    context.set(customerAccountContext, customerAccount?.customerAccount ?? null);

    const response = await next();
    const sessionHeaders = new Headers((await sessionManager.commit?.()) ?? undefined);
    for (const [name, value] of sessionHeaders) response.headers.append(name, value);
    if (response.status === 404) {
      const redirect = await handleShopifyRedirects({
        request,
        storefrontClient,
        routeTemplates,
      });

      if (redirect) return redirect;
    }

    requestContext.applyResponseHeaders(response.headers, response.status);
    return response;
  },
];

export const loader = withStorefrontRateLimit(async ({ context, request }: Route.LoaderArgs) => {
  const env = context.get(envContext);
  const storefrontClient = context.get(storefrontClientContext);
  const [layout, localCurrency] = await Promise.all([
    loadRootLayout(storefrontClient),
    resolveLocalCurrency(request),
  ]);

  return {
    shopInfo: layout.shopInfo,
    shopIdentity: resolveShopIdentity(env, layout.shopId),
    currency: layout.currency,
    locale: storefrontClient.locale,
    localCurrency,
  };
});

export function Layout({ children }: { children: ReactNode }) {
  const nonce = useNonce();
  const navigate = useNavigate();
  // Absent when the root loader failed (error page only).
  const rootData = useRouteLoaderData<typeof loader>("root");

  return (
    <html lang={rootData ? getHtmlLang(rootData.locale.language) : "en"} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#FAF8F4" />
        <meta name="apple-mobile-web-app-title" content="Ellavoir" />
        <meta name="p:domain_verify" content="bad2c3dc6698ef033229d170245a890d" />
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: META_PIXEL_SCRIPT }} />
        {rootData ? (
          <ShopifyScripts
            nonce={nonce}
            i18n={{ ...rootData.locale, currency: rootData.currency }}
            shop={rootData.shopIdentity.scriptShop}
            analytics={{ channel: rootData.shopIdentity.analyticsShop.channel }}
            shopifyAnalytics={rootData.shopIdentity.shopifyAnalytics}
            consent={analyticsConsent}
            navigate={navigate}
            routes={routeTemplates}
          />
        ) : null}
        <Meta />
        <Links />
      </head>
      <body className="bg-surface text-on-surface font-body flex min-h-svh flex-col antialiased">
        <a
          href="#main-content"
          className="focus-visible:bg-interactive focus-visible:text-interactive-text sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:start-4 focus-visible:top-4 focus-visible:z-50 focus-visible:rounded focus-visible:px-4 focus-visible:py-2"
        >
          Skip to content
        </a>
        {children}
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  // Only /cart reads the cart on the server, so other routes don't mark their responses as
  // personalized. Everywhere else the provider loads the cart in the browser.
  const cartRoute = useRouteLoaderData<typeof cartLoader>("routes/cart");
  const location = useLocation();
  useReveal();

  return (
    // Keeps cart and predictive search requests under the locale's path prefix once the i18n
    // definition in `lib/shop.ts` serves more than one locale.
    <LocaleProvider locale={loaderData.locale}>
      <CartProvider initialData={cartRoute?.cartData}>
        <PageViewedTracker />
        <CartAnalyticsTracker />
        <MetaCartTracker />
        <Intro />
        <AnnouncementBar />
        <Header shopInfo={loaderData.shopInfo} />
        <div key={location.pathname} className="page-enter flex flex-1 flex-col">
          <Outlet />
        </div>
        <Signature />
        <ListInvite />
        <Footer shopInfo={loaderData.shopInfo} />
        <CartDrawer />
        <SearchDrawer />
      </CartProvider>
    </LocaleProvider>
  );
}

const STATUS_COPY: Partial<Record<number, { message: string; details: string }>> = {
  404: { message: "404", details: "The requested page could not be found." },
  429: { message: "Too many requests", details: "Please try again later." },
};

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    const copy = STATUS_COPY[error.status];
    message = copy?.message ?? "Error";
    details = copy?.details ?? (error.statusText || details);
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="max-w-page px-margin mx-auto w-full flex-1 py-12"
    >
      <h1 className="type-display text-on-surface">{message}</h1>
      <p className="text-on-surface-secondary mt-4">{details}</p>
      {stack ? (
        <pre className="border-border mt-6 w-full overflow-x-auto rounded border p-4 text-sm">
          <code>{stack}</code>
        </pre>
      ) : null}
    </main>
  );
}
