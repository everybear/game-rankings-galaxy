import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
import { useViewer } from "@/lib/community";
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
      { title: "shouldiplay" },
      { name: "description", content: "A home for your gaming life. Track, review and discover games with other gamers." },
      { name: "author", content: "Lovable" },
      { name: "google-site-verification", content: "_-KaotNrkHA7CugP6WShnWeMCiNp_EvE0pdg1vroDt4" },
      { property: "og:title", content: "shouldiplay" },
      { property: "og:description", content: "A home for your gaming life. Track, review and discover games with other gamers." },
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
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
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
        <CommunityHeader />
        <main><Outlet /></main>
        <footer className="border-t border-border">
          <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-muted-foreground">
            <div className="flex flex-wrap justify-between gap-5"><p>© 2026 shouldiplay. Your gaming life, collected.</p><div className="flex gap-5"><Link to="/editorial">Editorial</Link><Link to="/dashboard">Writers</Link><Link to="/legal">Community safeguards</Link></div></div>
          </div>
        </footer>
      </div>
    </QueryClientProvider>
  );
}

function CommunityHeader() {
  const viewer = useViewer();
  return <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur"><div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-5 px-6 py-4 sm:flex sm:justify-between"><Link to="/" className="font-display text-2xl lowercase tracking-wide">shouldi<span className="text-primary">play</span><span className="ml-2 align-top font-sans text-[9px] uppercase tracking-widest text-muted-foreground">Beta</span></Link><Link to={viewer.data ? "/diary" : "/auth"} className="order-2 rounded-sm bg-primary px-4 py-2 text-xs font-bold text-primary-foreground sm:order-3">{viewer.data ? "My diary" : "Sign in"}</Link><nav aria-label="Main navigation" className="order-3 col-span-2 flex gap-6 overflow-x-auto text-xs font-bold uppercase tracking-widest text-muted-foreground sm:order-2"><Link to="/games" activeProps={{className:"text-primary"}}>Games</Link><Link to="/lists" activeProps={{className:"text-primary"}}>Lists</Link><Link to="/community" activeProps={{className:"text-primary"}}>Community</Link><Link to="/editorial" activeProps={{className:"text-primary"}}>Editorial</Link></nav></div></header>;
}
