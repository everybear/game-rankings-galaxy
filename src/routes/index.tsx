import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { BookOpen, Star, Users } from "lucide-react";
import { gamesQuery, logsQuery, meta } from "@/lib/community";
import { publishedArticlesQuery } from "@/lib/articles";
import { coverZoomsQuery } from "@/lib/community";
import { christmasRow, homeLists } from "@/lib/home-lists";
import { heroArt, heroLoop } from "@/lib/artwork";
import { communityOpen } from "@/lib/launch";
import { trendingGamesQuery } from "@/lib/game-ratings";
import { isChristmasHatSeason, isWishlistSeason } from "@/lib/seasonal";
import { ChristmasWishlistPrompt } from "@/components/ChristmasWishlistPrompt";
import { HomeBannerCarousel } from "@/components/HomeBannerCarousel";
import { RestingSanta } from "@/components/RestingSanta";
import { RunningSanta } from "@/components/RunningSanta";
import { GameCard, LogCard, Empty, buttonClass } from "@/components/Community";
import { ArticleCard } from "@/components/ArticleCard";
import { TopicLinks } from "@/components/TopicLinks";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => meta("Best-of game lists, ranked by gamers", "Best-of game lists for every mood, ranked by gamers. Rate the picks as you read and find your next favorite."),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(publishedArticlesQuery()),
      context.queryClient.ensureQueryData(gamesQuery()),
      context.queryClient.prefetchQuery(coverZoomsQuery()),
      communityOpen ? context.queryClient.ensureQueryData(logsQuery({ publicOnly: true })) : null,
    ]);
    // The server's best guess, so the Christmas banner is there on first paint; the visitor's own calendar decides once the page is live.
    return { wishlistSeason: isWishlistSeason(), christmasSeason: isChristmasHatSeason() };
  },
  component: Home,
  errorComponent: () => <Empty title="Could not load gameode">Try refreshing the page.</Empty>,
  notFoundComponent: () => <Empty title="Page not found" />,
});

const benefits = [
  { icon: BookOpen, title: "Keep your game diary", text: "From your backlog to the end credits." },
  { icon: Star, title: "Rate it. Review it. Remember it.", text: "The highs, the lows, the one-more-turns." },
  { icon: Users, title: "Find your kind of gamers", text: "Follow their stories. Share your own." },
];

function Home() {
  const hydrated = useHydrated();
  const showChristmasHat = hydrated && isChristmasHatSeason();
  const { wishlistSeason: guess, christmasSeason: christmasGuess } = Route.useLoaderData();
  const wishlistSeason = hydrated ? isWishlistSeason() : guess;
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const { data: games } = useSuspenseQuery(gamesQuery());
  // The pinned Christmas row runs all of December, by the visitor's own calendar once the page is live.
  const christmas = (hydrated ? isChristmasHatSeason() : christmasGuess) ? christmasRow(articles) : [];
  const { data: activity = [] } = useQuery({ ...logsQuery({ publicOnly: true }), enabled: communityOpen });
  return (
    <div>
      <RunningSanta />
      <RestingSanta />
      <section className="relative isolate z-10 overflow-x-clip border-b border-border">
        <img src={heroArt} alt="" fetchPriority="high" width={1920} height={1080} className="absolute inset-0 -z-20 size-full object-cover" />
        <video autoPlay muted loop playsInline poster={heroArt} aria-hidden="true" className="absolute inset-0 -z-20 size-full object-cover motion-reduce:hidden">
          <source src={heroLoop} type="video/mp4" />
        </video>
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-background via-background/85 to-background/20" />
        <div className="mx-auto max-w-6xl px-6 py-12 sm:py-20 md:py-28">
          <HomeBannerCarousel showChristmasHat={showChristmasHat} showWishlist={wishlistSeason} />
        </div>
      </section>
      <div aria-hidden="true" className="overflow-hidden border-b border-border bg-card/60 py-3 font-display text-lg uppercase tracking-widest text-primary">
        <div className="ticker-track">
          <div className="flex shrink-0 gap-8 pr-8"><span className="flex items-center gap-8">Cozy nights<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Co-op chaos<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Jump scares<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">One more run<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Big open worlds<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Brain teasers<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Couch rivalry<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Story first<span className="text-secondary">✦</span></span></div>
          <div className="flex shrink-0 gap-8 pr-8"><span className="flex items-center gap-8">Cozy nights<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Co-op chaos<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Jump scares<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">One more run<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Big open worlds<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Brain teasers<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Couch rivalry<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Story first<span className="text-secondary">✦</span></span></div>
        </div>
      </div>

      <section aria-label="Browse lists by genre" className="mx-auto max-w-6xl px-6 pt-10">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-2xl uppercase">Explore by genre</h2><Link to="/topics" className="py-2 text-sm font-bold text-link underline visited:text-link-visited">All genres</Link></div>
        <TopicLinks articles={articles} />
      </section>
      {christmas.length > 0 && (
        <section aria-labelledby="home-christmas" data-testid="christmas-row" className="mx-auto max-w-6xl px-6 pt-12">
          <div className="mb-7">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-wishlist-red">Pinned for the season</p>
            <h2 id="home-christmas" className="mt-2 font-display text-3xl uppercase">Christmas, the weird way</h2>
          </div>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {christmas.map((article) => <ArticleCard key={article.id} article={article} />)}
          </div>
        </section>
      )}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-secondary">Fresh rankings</p>
            <h2 className="mt-2 font-display text-3xl uppercase">Latest Lists</h2>
          </div>
          <Link to="/editorial" className="shrink-0 text-xs font-bold text-link underline visited:text-link-visited">All lists</Link>
        </div>
        {articles.length ? (
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-2">
            {homeLists(articles, 6, christmas.length > 0).map((article) => <ArticleCard key={article.id} article={article} large />)}
          </div>
        ) : (
          <Empty title="The first list is on its way">Our team is ranking right now.</Empty>
        )}
      </section>

      <section className="border-y border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary">The starter collection</p>
              <h2 className="mt-2 font-display text-3xl uppercase">Worth getting lost in</h2>
            </div>
            <Link to="/games" className="shrink-0 text-xs font-bold text-link underline visited:text-link-visited">All games</Link>
          </div>
          <div className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-6">
            {games.slice(0, 6).map((game) => <div key={game.id} className="w-36 shrink-0 snap-start sm:w-auto"><GameCard game={game} showGenres={false} /></div>)}
          </div>
          <p className="mt-6 text-xs text-muted-foreground">A curated starting point, not a complete catalog.</p>
        </div>
      </section>

      <TrendingRow />

      {wishlistSeason && (
        <section aria-label="Christmas game wishlist" className="mx-auto max-w-6xl px-6 pt-12">
          <ChristmasWishlistPrompt />
        </section>
      )}

      <section aria-label="Your gameode profile" className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-6 rounded-sm border border-primary/30 bg-card p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-secondary">Your games. Your taste. Your space.</p>
            <h2 className="mt-3 font-display text-3xl uppercase sm:text-4xl">Your favorite games. <span className="text-primary">Your own lists.</span></h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">Create a free profile, save your favorites, and make as many game lists as you like. Keep them private or share them on your profile.</p>
          </div>
          <Link to="/auth" search={{ mode: "signup" }} className={buttonClass}>Create a free profile</Link>
        </div>
      </section>

      {communityOpen && (
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.2em] text-secondary">Beta</p>
                <h2 className="mt-2 font-display text-3xl uppercase">From the community</h2>
              </div>
              <Link to="/community" className="text-xs font-bold text-link underline visited:text-link-visited">Explore</Link>
            </div>
            {activity.length ? (
              <div className="space-y-4">{activity.slice(0, 3).map((log) => <LogCard key={log.id} log={log} />)}</div>
            ) : (
              <Empty title="The next great recommendation could be yours">
                This community is just getting started. Share a diary entry and help shape it.
                <Link to="/diary" className="mt-4 block text-link underline visited:text-link-visited">Make your first entry</Link>
              </Empty>
            )}
          </div>
          <aside className="rounded-sm border border-border bg-card p-7">
            <p className="text-[10px] font-bold uppercase tracking-widest text-secondary">More than a backlog</p>
            <h2 className="mt-4 font-display text-3xl uppercase">Good games.<br />Better company.</h2>
            <ul className="mt-5 space-y-4">
              {benefits.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <item.icon size={18} className="mt-0.5 shrink-0 text-primary" />
                  <div>
                    <p className="text-sm font-bold">{item.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Link to="/diary" className={buttonClass + " mt-6 w-full"}>Start your game diary</Link>
          </aside>
        </div>
      </section>
      )}
    </div>
  );
}

/** Up to six games from Trending Now: member activity alternating with this year's releases. */
function TrendingRow() {
  const trending = useQuery(trendingGamesQuery(6));
  if (!trending.data?.length) return null;
  return (
    <section aria-labelledby="home-trending" className="mx-auto max-w-6xl px-6 pt-12">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-secondary">New and popular</p>
          <h2 id="home-trending" className="mt-2 font-display text-3xl uppercase">Trending now</h2>
        </div>
        <div className="flex gap-5 text-xs font-bold">
          <Link to="/trending" className="py-2 text-link underline visited:text-link-visited">All trending</Link>
          <Link to="/community-favorites" className="py-2 text-link underline visited:text-link-visited">Community Favorites</Link>
        </div>
      </div>
      <div className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-6">
        {trending.data.map((game) => <div key={game.id} className="w-36 shrink-0 snap-start sm:w-auto"><GameCard game={game} showGenres={false} /></div>)}
      </div>
    </section>
  );
}
