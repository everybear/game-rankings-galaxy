import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { communityOpen } from "@/lib/launch";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { accountHome, useViewer } from "@/lib/community";
import { myAccessQuery } from "@/lib/writer";
import { SeasonalSnow } from "@/components/SeasonalSnow";
import { MobileDock } from "@/components/MobileDock";
import { SuggestionNotices } from "@/components/SuggestionNotices";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { CookieConsent, CookieSettingsButton } from "@/components/CookieConsent";
import { adsenseClient } from "@/lib/ads";

const consentDefaults = `window.consentAskEverywhere = false;
window.dataLayer = window.dataLayer || [];
function gtag() {
  dataLayer.push(arguments);
}
var outsideConsentRegions = window.consentAskEverywhere === true ? "denied" : "granted";
gtag("consent", "default", {
  analytics_storage: outsideConsentRegions,
  ad_storage: outsideConsentRegions,
  ad_user_data: outsideConsentRegions,
  ad_personalization: outsideConsentRegions,
});
gtag("consent", "default", {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  wait_for_update: 500,
  region:
    "AT,BE,BG,HR,CY,CZ,DK,EE,FI,FR,DE,GR,HU,IE,IT,LV,LT,LU,MT,NL,PL,PT,RO,SK,SI,ES,SE,IS,LI,NO,GB,CH,RE,GP,MQ,GF,YT,MF,AX,CA-QC".split(
      ",",
    ),
});
(function () {
  var signals = {
    analytics: ["analytics_storage"],
    advertising: ["ad_storage", "ad_user_data", "ad_personalization"],
  };
  for (var purpose in signals) {
    var choice = null;
    try {
      var saved = JSON.parse(localStorage.getItem("cookie_consent_" + purpose) || "null");
      if (
        saved &&
        (saved.choice === "denied" || (saved.choice === "granted" && Date.now() - saved.at < 365 * 86400000))
      ) {
        choice = saved.choice;
      }
    } catch (e) {}
    if (navigator.globalPrivacyControl === true) choice = "denied";
    if (!choice) continue;
    var update = {};
    signals[purpose].forEach(function (signal) {
      update[signal] = choice;
    });
    gtag("consent", "update", update);
  }
})();`;

// Google Tag Manager. It reads the consent defaults above, so it must stay after them.
const tagManager = `(function (w, d, s, l, i) {
  w[l] = w[l] || [];
  w[l].push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
  var f = d.getElementsByTagName(s)[0],
    j = d.createElement(s);
  j.async = true;
  j.src = "https://www.googletagmanager.com/gtm.js?id=" + i;
  f.parentNode.insertBefore(j, f);
})(window, document, "script", "dataLayer", "GTM-KVWFCNP5");`;

function NotFoundComponent() {
  return (
    <div id="site-page" className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
        <div className="mt-5 text-sm"><CookieSettingsButton /></div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div id="site-page" className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
        <div className="mt-5 text-sm"><CookieSettingsButton /></div>
      </div>
    </div>
  );
}

// Google Analytics. The measurement ID comes from the linked Google Analytics connection;
// it uses the gtag() and consent defaults set above, so it must stay after them.
const analyticsId: string | undefined = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY"];
const analyticsScripts = analyticsId && /^G-[A-Z0-9]+$/.test(analyticsId)
  ? [
      { src: `https://www.googletagmanager.com/gtag/js?id=${analyticsId}`, async: true },
      {
        children: `gtag("set", "developer_id.dZjgwMW", true);
gtag("js", new Date());
gtag("config", "${analyticsId}");`,
      },
    ]
  : [];

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    scripts: [{ children: consentDefaults }, { children: tagManager }, ...analyticsScripts],
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "color-scheme", content: "dark" },
      { title: "gameode" },
      { name: "description", content: "Best-of game lists, rankings and recommendations made by gamers." },
      { name: "author", content: "Lovable" },
      { name: "google-site-verification", content: "_-KaotNrkHA7CugP6WShnWeMCiNp_EvE0pdg1vroDt4" },
      // Lets AdSense verify the site on every page without loading its script before consent.
      { name: "google-adsense-account", content: adsenseClient },
      { property: "og:title", content: "gameode" },
      { property: "og:description", content: "Best-of game lists, rankings and recommendations made by gamers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600;700&display=swap" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en-US">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <CookieConsent />
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") { queryClient.setQueryData(["viewer"], null); queryClient.removeQueries({ queryKey: ["community"] }); }
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <div id="site-page" className="min-h-screen bg-background pb-(--dock-h) font-sans text-foreground">
        <SeasonalSnow />
        <a href="#main-content" className="fixed left-4 top-4 z-50 -translate-y-24 rounded-sm bg-link px-4 py-2 text-sm font-bold text-background transition-transform focus:translate-y-0">Skip to content</a>
        <CommunityHeader />
        <SuggestionNotices />
        <main id="main-content" tabIndex={-1}><Outlet /></main>
        <footer className="border-t border-border">
          <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-muted-foreground">
            <p className="mb-5 max-w-3xl text-xs">Game names and images belong to their publishers. Images are shown directly from official stores and publishers, with links to their game pages. gameode is not affiliated with these stores or publishers.</p><div className="flex flex-wrap justify-between gap-5"><p>© 2026 gameode. Lists of games, ranked by gamers.</p><div className="flex flex-wrap gap-5"><Link to="/editorial">Best-of lists</Link><Link to="/community-favorites">Community Favorites</Link><Link to="/trending">Trending Now</Link><Link to="/contact">Contact</Link><Link to="/privacy">Privacy</Link><CookieSettingsButton />{communityOpen && <Link to="/legal">Community safeguards</Link>}</div></div>
          </div>
        </footer>
        <MobileDock />
      </div>
    </QueryClientProvider>
  );
}

function CommunityHeader() {
  const viewer = useViewer();
  const viewerId = viewer.data?.id ?? "";
  const access = useQuery({ ...myAccessQuery(viewerId), enabled: !!viewerId });
  const navLink = "shrink-0 py-2";
  const active = { className: "shrink-0 py-2 text-link underline underline-offset-8" };
  const action = "ml-auto shrink-0 rounded-sm bg-primary px-3 py-2 text-xs font-bold text-primary-foreground visited:text-primary-foreground sm:px-4";
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2 sm:gap-8 sm:px-6 sm:py-4">
        <Link to="/" className="shrink-0 font-display text-2xl lowercase tracking-wide text-foreground visited:text-foreground">
          game<span className="text-primary">ode</span>
          {communityOpen && <span className="ml-2 align-top font-sans text-[9px] uppercase tracking-widest text-muted-foreground">Beta</span>}
        </Link>
        <nav aria-label="Main navigation" className={`${viewerId ? "hidden sm:flex" : "flex"} min-w-0 flex-1 justify-center gap-6 overflow-x-auto text-xs font-bold uppercase tracking-widest text-muted-foreground`}>
          <Link to="/editorial" className={navLink} activeProps={active}>Best-of lists</Link>
          <Link to="/games" className={navLink} activeProps={active}>Games</Link>
          {communityOpen && (
            <>
              <Link to="/community" className={navLink} activeProps={active}>Community</Link>
              <Link to="/lists" className={navLink} activeProps={active}>Member lists</Link>
            </>
          )}
        </nav>
        {viewer.isPending ? null : !viewerId ? (
          <Link to="/auth" className={action}>Join</Link>
        ) : access.data ? (
          <Link to={accountHome(access.data.isWriter)} className={action}>{access.data.isWriter ? "Dashboard" : "Profile"}</Link>
        ) : null}
      </div>
    </header>
  );
}
