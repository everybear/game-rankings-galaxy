import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { communityOpen } from "@/lib/launch";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useHydrated,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";
import { useViewer } from "@/lib/community";
import { isChristmasHatSeason } from "@/lib/seasonal";
import { SeasonalSnow } from "@/components/SeasonalSnow";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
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
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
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
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "gameode" },
      { name: "description", content: "Best-of game lists, rankings and recommendations made by gamers." },
      { name: "author", content: "Lovable" },
      { name: "google-site-verification", content: "_-KaotNrkHA7CugP6WShnWeMCiNp_EvE0pdg1vroDt4" },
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
      <div className="min-h-screen bg-background font-sans text-foreground">
        <SeasonalSnow />
        <a href="#main-content" className="fixed left-4 top-4 z-50 -translate-y-24 rounded-sm bg-link px-4 py-2 text-sm font-bold text-background transition-transform focus:translate-y-0">Skip to content</a>
        <CommunityHeader />
        <main id="main-content" tabIndex={-1}><Outlet /></main>
        <footer className="border-t border-border">
          <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-muted-foreground">
            <p className="mb-5 max-w-3xl text-xs">Game names and images belong to their publishers. Images are shown directly from official stores and publishers, with links to their game pages. gameode is not affiliated with these stores or publishers.</p><div className="flex flex-wrap justify-between gap-5"><p>© 2026 gameode. Lists of games, ranked by gamers.</p><div className="flex gap-5"><Link to="/editorial">Best-of lists</Link><Link to="/privacy">Privacy</Link><Link to="/dashboard">Writers</Link>{communityOpen && <Link to="/legal">Community safeguards</Link>}</div></div>
          </div>
        </footer>
      </div>
    </QueryClientProvider>
  );
}

function ChristmasHat() {
  return (
    <svg
      aria-hidden="true"
      data-testid="christmas-hat"
      viewBox="0 0 84 66"
      fill="none"
      className="pointer-events-none absolute -top-[0.16em] -right-[0.42em] h-[0.68em] w-[0.86em] rotate-[14deg] select-none drop-shadow-sm"
    >
      <path d="M10 47 C13 22 33 7 53 10 C64 12 71 21 71 31 C64 25 56 23 48 25 C43 32 45 41 48 47 Z" fill="var(--holiday-red)" />
      <path d="M47 25 C55 22 64 25 71 31 C68 23 63 17 56 14 C57 19 52 22 47 25 Z" fill="var(--holiday-red-deep)" />
      <rect x="6" y="42" width="46" height="14" rx="7" fill="var(--holiday-trim-shade)" />
      <rect x="6" y="40" width="46" height="13" rx="6.5" fill="var(--holiday-trim)" />
      <circle cx="72" cy="34" r="8" fill="var(--holiday-trim-shade)" />
      <circle cx="71" cy="32.5" r="7.5" fill="var(--holiday-trim)" />
    </svg>
  );
}

function CommunityHeader() {
  const viewer = useViewer();
  const hydrated = useHydrated();
  const showChristmasHat = hydrated && isChristmasHatSeason();
  const navLink = "shrink-0 py-2";
  const active = { className: "shrink-0 py-2 text-link underline underline-offset-8" };
  const action = "shrink-0 rounded-sm bg-primary px-3 py-2 text-xs font-bold text-primary-foreground visited:text-primary-foreground sm:px-4";
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2 sm:gap-8 sm:px-6 sm:py-4">
        <Link to="/" className="shrink-0 font-display text-2xl lowercase tracking-wide text-foreground visited:text-foreground">
          <span className="relative inline-block">
            game<span className="text-primary">ode</span>
            {showChristmasHat && <ChristmasHat />}
          </span>
          {communityOpen && <span className="ml-2 align-top font-sans text-[9px] uppercase tracking-widest text-muted-foreground">Beta</span>}
        </Link>
        <nav aria-label="Main navigation" className="flex min-w-0 flex-1 justify-end gap-4 overflow-x-auto text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:justify-center sm:gap-6 sm:text-xs sm:tracking-widest">
          <Link to="/editorial" className={navLink} activeProps={active}>Best-of lists</Link>
          <Link to="/games" className={navLink} activeProps={active}>Games</Link>
          {communityOpen && (
            <>
              <Link to="/community" className={navLink} activeProps={active}>Community</Link>
              <Link to="/lists" className={navLink} activeProps={active}>Member lists</Link>
            </>
          )}
        </nav>
        {communityOpen ? (
          <Link to={viewer.data ? "/diary" : "/auth"} className={action}>{viewer.data ? "My diary" : "Sign in"}</Link>
        ) : viewer.data ? (
          <Link to="/dashboard" className={action}>Dashboard</Link>
        ) : null}
      </div>
    </header>
  );
}
