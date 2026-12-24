import { SuggestDirectoryGame } from "@/components/SuggestDirectoryGame";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { publishedArticlesQuery } from "@/lib/articles";
import { gamesPageQuery, meta } from "@/lib/community";
import { searchArticles } from "@/lib/site-search";
import { ArticleCard } from "@/components/ArticleCard";
import { Empty, GameCard, PageHeading } from "@/components/Community";
import { SiteSearchForm } from "@/components/SiteSearchForm";
import { Recommendations } from "@/components/Recommendations";

const title = "Search games and lists";
const description = "Search gameode's best-of lists and game catalog by title, genre, or mood.";

export const Route = createFileRoute("/search")({
  staticData: { sitemap: false },
  validateSearch: z.object({ q: z.string().optional() }),
  loaderDeps: ({ search }) => ({ q: search.q?.trim() ?? "" }),
  head: () => ({
    meta: [
      ...meta(title, description).meta,
      { name: "robots", content: "noindex,follow" },
    ],
  }),
  loader: ({ context, deps }) => Promise.all([
    context.queryClient.ensureQueryData(publishedArticlesQuery()),
    context.queryClient.ensureQueryData(gamesPageQuery({ q: deps.q, genres: [], all: false, page: 1, sort: "newest" })),
  ]),
  component: SearchPage,
  errorComponent: () => <Empty title="Search is unavailable">Try again, or browse the latest lists and games.</Empty>,
  notFoundComponent: () => <Empty title="Page not found" />,
});

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const term = q.trim();
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const { data } = useSuspenseQuery(gamesPageQuery({ q: term, genres: [], all: false, page: 1, sort: "newest" }));
  const lists = searchArticles(articles, term);
  const games = term ? data.games : [];
  const gameTotal = term ? data.total : 0;
  const resultTotal = lists.length + gameTotal;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 sm:py-12">
      <PageHeading eyebrow="Find your next game" title="Search gameode" description="Search every published list and every game in our catalog." />
      <SiteSearchForm initialQuery={q} />

      {!term ? (
        <div className="mt-10 space-y-10">
          <Recommendations />
          <Empty title="What are you in the mood to play?">
            <p>Try a game title, a genre, or a mood. You can also browse everything yourself.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-4">
              <Link to="/editorial" search={{}} className="font-bold text-link underline visited:text-link-visited">Browse all lists</Link>
              <Link to="/games" search={{}} className="font-bold text-link underline visited:text-link-visited">Browse all games</Link>
            </div>
          </Empty>
        </div>
      ) : (
        <>
          <p role="status" aria-live="polite" className="mt-6 text-sm text-muted-foreground">
            {resultTotal} {resultTotal === 1 ? "result" : "results"} for “{term}”
          </p>
          {resultTotal === 0 ? (
            <div className="mt-8">
              <Empty title={`No matches for “${term}”`}>Try another title, genre, or mood, or browse all lists and games.</Empty>
              <div className="mt-8"><SuggestDirectoryGame name={term} /></div>
            </div>
          ) : (
            <div className="mt-10 space-y-14">
              {lists.length > 0 && (
                <section aria-labelledby="search-list-results">
                  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                    <h2 id="search-list-results" className="font-display text-3xl uppercase">Best-of lists <span className="text-primary">({lists.length})</span></h2>
                    {lists.length > 6 && <Link to="/editorial" search={{ q: term }} className="py-2 text-sm font-bold text-link underline visited:text-link-visited">See all {lists.length} lists</Link>}
                  </div>
                  <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                    {lists.slice(0, 6).map((article) => <ArticleCard key={article.id} article={article} />)}
                  </div>
                </section>
              )}
              {gameTotal > 0 && (
                <section aria-labelledby="search-game-results">
                  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                    <h2 id="search-game-results" className="font-display text-3xl uppercase">Games <span className="text-primary">({gameTotal})</span></h2>
                    {gameTotal > 12 && <Link to="/games" search={{ q: term, sort: "newest" }} className="py-2 text-sm font-bold text-link underline visited:text-link-visited">See all {gameTotal} games</Link>}
                  </div>
                  <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-6">
                    {games.slice(0, 12).map((game, index) => <GameCard key={game.id} game={game} priority={index < 6} />)}
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
