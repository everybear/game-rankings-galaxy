import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { BookOpen, Star, Users } from "lucide-react";
import { gamesQuery, logsQuery, meta } from "@/lib/community";
import { publishedArticlesQuery } from "@/lib/articles";
import { heroArt, heroLoop } from "@/lib/artwork";
import { communityOpen } from "@/lib/launch";
import { isChristmasHatSeason } from "@/lib/seasonal";
import { ChristmasHat } from "@/components/ChristmasHat";
import { RunningSanta } from "@/components/RunningSanta";
import { GameCard, LogCard, Empty, buttonClass } from "@/components/Community";
import { ArticleCard } from "@/components/ArticleCard";
import { TopicLinks } from "@/components/TopicLinks";
import { SiteSearchForm } from "@/components/SiteSearchForm";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => meta("Best-of game lists, ranked by gamers", "Best-of game lists for every mood, ranked by gamers. Rate the picks as you read and find your next favorite."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(publishedArticlesQuery()),
      context.queryClient.ensureQueryData(gamesQuery()),
      communityOpen ? context.queryClient.ensureQueryData(logsQuery({ publicOnly: true })) : null,
    ]),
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
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const { data: games } = useSuspenseQuery(gamesQuery());
  const { data: activity = [] } = useQuery({ ...logsQuery({ publicOnly: true }), enabled: communityOpen });
  return (
    <div>
      <RunningSanta />
      <section className="relative isolate z-10 overflow-x-clip border-b border-border">
        <img src={heroArt} alt="" fetchPriority="high" width={1920} height={1080} className="absolute inset-0 -z-20 size-full object-cover" />
        <video autoPlay muted loop playsInline poster={heroArt} aria-hidden="true" className="absolute inset-0 -z-20 size-full object-cover motion-reduce:hidden">
          <source src={heroLoop} type="video/mp4" />
        </video>
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-background via-background/85 to-background/20" />
        <div className="mx-auto max-w-6xl px-6 py-12 sm:py-20 md:py-28">
          <p className="text-xs font-bold uppercase tracking-[.25em] text-primary">Lists of games. Ranked by gamers.</p>
          <h1 className="mt-5 max-w-2xl font-display text-4xl uppercase leading-[1.08] sm:text-5xl md:text-7xl">
            Whatever the{" "}
            <span className="whitespace-nowrap">
              moo
              <span className="relative inline-block">
                d
                {showChristmasHat && (
                  <ChristmasHat testId="banner-christmas-hat" className="bottom-[0.66em] left-[-0.12em] h-[0.84em] w-[1.1em] rotate-[24deg] drop-shadow-md" />
                )}
              </span>
              ,
            </span>{" "}
            <span className="text-primary">there's a game for it.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-foreground/85">
            A cozy night in, something tense, a game to share with a partner. Best-of lists from gamers who play too much. Join free to rate the picks as you read.
          </p>
          <div className="mt-8">
            <SiteSearchForm editorial />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
            <Link to="/editorial" className="inline-flex min-h-11 items-center text-foreground underline decoration-primary/60 underline-offset-4 transition-colors hover:text-primary">Read the lists</Link>
            <Link to="/games" className="inline-flex min-h-11 items-center text-foreground/75 underline decoration-foreground/30 underline-offset-4 transition-colors hover:text-primary">Browse games</Link>
          </div>
        </div>
      </section>
      <div aria-hidden="true" className="overflow-hidden border-b border-border bg-card/60 py-3 font-display text-lg uppercase tracking-widest text-primary">
        <div className="ticker-track">
          <div className="flex shrink-0 gap-8 pr-8"><span className="flex items-center gap-8">Cozy nights<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Co-op chaos<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Jump scares<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">One more run<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Big open worlds<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Brain teasers<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Couch rivalry<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Story first<span className="text-secondary">✦</span></span></div>
          <div className="flex shrink-0 gap-8 pr-8"><span className="flex items-center gap-8">Cozy nights<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Co-op chaos<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Jump scares<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">One more run<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Big open worlds<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Brain teasers<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Couch rivalry<span className="text-secondary">✦</span></span><span className="flex items-center gap-8">Story first<span className="text-secondary">✦</span></span></div>
        </div>
      </div>

      <section aria-label="Browse lists by genre" className="mx-auto max-w-6xl px-6 pt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-3xl uppercase">Explore by genre</h2><Link to="/topics" className="py-2 text-sm font-bold text-link underline visited:text-link-visited">All genres</Link></div>
        <TopicLinks articles={articles} />
      </section>
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-secondary">Fresh rankings</p>
            <h2 className="mt-2 font-display text-3xl uppercase">The latest lists</h2>
          </div>
          <Link to="/editorial" className="shrink-0 text-xs font-bold text-link underline visited:text-link-visited">All lists</Link>
        </div>
        {articles.length ? (
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-2">
            {articles.slice(0, 6).map((article) => <ArticleCard key={article.id} article={article} large />)}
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
