import { Fragment } from "react";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { canonicalArticleSlug } from "@/lib/article-urls";
import { z } from "zod";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { articleBySlugQuery, articleScoresQuery, publishedArticlesQuery, formatDate, type Article } from "@/lib/articles";
import { inEditorsOrder, rankByReaders } from "@/lib/ranking";
import { artFor } from "@/lib/artwork";
import { isStoreLink } from "@/lib/rating-rules";
import { EntryRating } from "@/components/EntryRating";
import { ListRating } from "@/components/ListRating";
import { HeartButton } from "@/components/HeartButton";
import { AddToListButton } from "@/components/AddToList";
import { SteamOwned } from "@/components/SteamConnection";
import { steamAppId } from "@/lib/steam";
import { JumpToGame } from "@/components/JumpToGame";
import { InListAd } from "@/components/InListAd";
import { entryGame, entryGamesQuery } from "@/lib/community";
import { FittedArt } from "@/components/GameArt";
import { entryImage, officialStore, storeLabel, affiliateStore } from "@/lib/stores";
import { ArticleCard } from "@/components/ArticleCard";
import { ArticleGenreStickers } from "@/components/GenreStickers";
import { ReviewAccordion } from "@/components/ReviewAccordion";
import { RichText } from "@/components/RichText";
import { countWords } from "@/lib/rich-text";
import { relatedLists, relatedListSlugs } from "@/lib/related-lists";
import { searchDescription, searchTitle } from "@/lib/search-titles";
import { PlayTags } from "@/components/PlayTags";
import { jsonLd, listData } from "@/lib/structured-data";

export const Route = createFileRoute("/articles/$slug")({
  staticData: { sitemap: true },
  validateSearch: z.object({ order: z.string().optional() }),
  beforeLoad: ({ params, location }) => {
    const slug = canonicalArticleSlug(params.slug);
    if (slug !== params.slug) throw redirect({ to: "/articles/$slug", params: { slug }, search: true, hash: location.hash, statusCode: 301 });
  },
  loader: async ({ params, context }) => {
    const article = await context.queryClient.ensureQueryData(articleBySlugQuery(params.slug));
    if (!article) throw notFound();
    // The entries' game pages are loaded with the page, so every game links to its page in the HTML search engines read.
    const [, , games] = await Promise.all([
      context.queryClient.ensureQueryData(publishedArticlesQuery()),
      context.queryClient.ensureQueryData(articleScoresQuery(article.id)),
      context.queryClient.ensureQueryData(entryGamesQuery(article.id, article.entries)).catch(() => []),
    ]);
    return { article, games };
  },
  head: ({ loaderData }) => {
    const a = loaderData?.article;
    if (!a) return { meta: [{ title: "Article not found — gameode" }, { name: "robots", content: "noindex" }] };
    const description = searchDescription(a.dek, a.entries.map((e) => e.title));
    return {
      links: [{ rel: "canonical", href: `https://gameode.net/articles/${a.slug}` }],
      scripts: [jsonLd(listData(a, a.entries.map((e) => ({ title: e.title, slug: entryGame(loaderData?.games ?? [], e)?.slug ?? null }))))],
      meta: [
        { title: searchTitle(a.title, a.entries.length) },
        { name: "description", content: description },
        { property: "og:title", content: a.title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        ...a.entries
          .map(entryImage)
          .filter((id) => id !== null)
          .slice(0, 1)
          .flatMap((id) => [
            { property: "og:image", content: id },
            { name: "twitter:image", content: id },
          ]),
      ],
    };
  },
  component: ArticlePage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="font-display text-4xl uppercase">List not found</h1>
      <Link to="/editorial" className="mt-6 inline-block text-link underline visited:text-link-visited">Back to all lists</Link>
    </div>
  ),
  errorComponent: () => (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="font-display text-4xl uppercase">Something went wrong</h1>
    </div>
  ),
});

function ArticlePage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(articleBySlugQuery(slug));
  if (!data) return null;
  return <RankedList article={data} />;
}

const orderTab = "rounded-sm border px-3 py-3 sm:py-2 text-xs font-bold uppercase tracking-widest transition";

function RankedList({ article }: { article: Article }) {
  const { order } = Route.useSearch();
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const { data: scores } = useSuspenseQuery(articleScoresQuery(article.id));
  // Each entry's catalog game, looked up in the browser so readers can add it to their own lists.
  const entryGames = useQuery(entryGamesQuery(article.id, article.entries));
  const editorsOrder = order === "editors";
  const ranked = editorsOrder ? inEditorsOrder(article.entries, scores) : rankByReaders(article.entries, scores);
  const totalVotes = scores.reduce((sum, s) => sum + s.votes, 0);
  const hasAffiliateLinks = article.entries.some((g) => affiliateStore(g.store_url));
  const showRelated = relatedListSlugs.has(article.slug);
  const more = showRelated ? relatedLists(article, articles) : articles.filter((a) => a.slug !== article.slug).slice(0, 3);
  const wordCount = article.entries.reduce((total, game) => total + countWords(`${game.blurb}\n\n${game.review ?? ""}`), 0);
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));
  return (
    <article id="top" className="scroll-mt-24">
      <header className="mx-auto max-w-3xl px-6 pt-6 sm:pt-10 md:pt-16">
        <Link to="/editorial" className="text-sm font-bold text-link underline visited:text-link-visited">All best-of lists</Link>
        <div className="mt-5 sm:mt-8"><ArticleGenreStickers article={article} /></div>
        <h1 className="mt-3 break-words font-display text-4xl uppercase leading-tight sm:text-5xl md:text-6xl md:leading-none">{article.title}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{article.dek}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          By <span className="text-foreground">{article.byline}</span> · {formatDate(article.published_at)}
        </p>
        <HeartButton kind="list" id={article.id} className="mt-4 block" />
        <ListRating articleId={article.id} className="mt-5" />
      </header>
      <div className="mx-auto mt-6 max-w-5xl px-6 sm:mt-10">
        <p className="mx-auto max-w-3xl border-y border-border py-3 text-xs uppercase tracking-widest text-muted-foreground">
          {article.entries.length} games · {readingMinutes} min read · {totalVotes} reader {totalVotes === 1 ? "vote" : "votes"}
        </p>
        <div className="mx-auto mt-6 max-w-3xl rounded-sm border border-border bg-card/40 p-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <p data-testid="order-note" className="min-w-0 text-sm text-muted-foreground">
              {editorsOrder
                ? "Showing the order our editors picked."
                : totalVotes > 0
                  ? "Ranked by reader votes. Rate the games below to help shape the order."
                  : "No votes yet, so this is our editors' order. Rate the games below and the ranking will follow readers."}
            </p>
            <div role="group" aria-label="List order" className="grid shrink-0 grid-cols-2 gap-2 text-center sm:flex">
              <Link from={Route.fullPath} to="." search={{}} replace resetScroll={false} aria-current={editorsOrder ? undefined : "true"} className={`${orderTab} ${editorsOrder ? "border-border text-muted-foreground visited:text-muted-foreground" : "border-primary bg-primary text-primary-foreground visited:text-primary-foreground"}`}>Readers' ranking</Link>
              <Link from={Route.fullPath} to="." search={{ order: "editors" }} replace resetScroll={false} aria-current={editorsOrder ? "true" : undefined} className={`${orderTab} ${editorsOrder ? "border-primary bg-primary text-primary-foreground visited:text-primary-foreground" : "border-border text-muted-foreground visited:text-muted-foreground"}`}>Editors' order</Link>
            </div>
          </div>
        </div>
        <nav id="jump-index" aria-label="Games in this list" className="mx-auto mt-8 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Jump to a game</p>
          <ol className="-mx-6 mt-3 flex snap-x scroll-px-6 gap-2 overflow-x-auto px-6 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
            {ranked.map(({ game, rank, editorRank }) => (
              <li key={`${editorRank}-${game.title}`} className="max-w-[75%] shrink-0 snap-start sm:max-w-none">
                <a href={`#game-${rank}`} className="flex items-baseline gap-3 rounded-sm border border-border bg-card/40 px-4 py-3 text-sm font-semibold text-link transition hover:border-link visited:text-link-visited">
                  <span className="shrink-0 font-display text-lg text-muted-foreground">{String(rank).padStart(2, "0")}</span>
                  <span className="min-w-0 truncate sm:whitespace-normal">{game.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        {hasAffiliateLinks && (
          <p className="mx-auto mt-6 max-w-3xl text-xs leading-relaxed text-muted-foreground">Some links on this page are affiliate links: gameode may earn a commission if you buy through them, at no extra cost to you.</p>
        )}
      </div>
      <ol data-testid="ranked-games" className="mx-auto max-w-3xl space-y-10 px-6 py-8 sm:py-12 md:py-16">
        {ranked.map(({ game: g, rank, editorRank, score, counted }) => {
          const moved = counted ? editorRank - rank : 0;
          const catalogGame = entryGame(entryGames.data ?? [], g);
          return (
          <Fragment key={`${editorRank}-${g.title}`}>
          <li id={`game-${rank}`} data-testid="ranked-game" className="scroll-mt-20 border-b border-border pb-10 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-6">
            <span className="mb-4 block font-display text-4xl leading-none text-primary neon-text sm:mb-0 sm:text-6xl">{String(rank).padStart(2, "0")}</span>
            <div className="min-w-0">
              {entryImage(g) && isStoreLink(g.store_url) && (
                <a href={g.store_url} target="_blank" rel="noopener" aria-label={`${g.title} on ${officialStore(g.store_url) ?? "the store"}`} className="mb-4 block overflow-hidden rounded-sm neon-frame">
                  <FittedArt src={entryImage(g)!} fallback={artFor(article.category)} priority={rank === 1} width={460} height={215} className="aspect-[460/215] w-full" />
                </a>
              )}
              <h2 className="break-words font-display text-2xl uppercase sm:text-3xl">
                {catalogGame ? <Link to="/games/$slug" params={{ slug: catalogGame.slug }} className="text-foreground transition hover:text-primary visited:text-foreground">{g.title}</Link> : g.title}
              </h2>
              <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs uppercase tracking-widest text-muted-foreground">
                {g.platforms && <span>{g.platforms}</span>}
                {moved !== 0 && <span className={moved > 0 ? "text-primary" : "text-secondary"}>{moved > 0 ? "▲" : "▼"} Readers moved it {moved > 0 ? "up" : "down"} {Math.abs(moved)} {Math.abs(moved) === 1 ? "place" : "places"}</span>}
                {g.suggested_by && <span className="text-link">Reader pick · suggested by {g.suggested_by}</span>}
              </p>
              <PlayTags tags={catalogGame?.play_tags} className="mt-3" />
              <SteamOwned appId={steamAppId(g.store_url) ?? catalogGame?.steam_app_id} className="mt-2" />
              {g.review ? <ReviewAccordion review={g.review} /> : <RichText text={g.blurb} className="mt-4 leading-relaxed text-foreground/90" />}
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              {isStoreLink(g.store_url) && (
                <a href={g.store_url} target="_blank" rel={affiliateStore(g.store_url) ? "sponsored nofollow noopener" : "noopener"} className="flex items-center justify-center rounded-sm border border-primary px-4 py-3 text-sm sm:inline-flex sm:py-2 font-bold text-link transition hover:bg-primary hover:text-primary-foreground hover:shadow-[0_0_24px_-4px_var(--primary)] visited:text-link-visited">{storeLabel(g.store_url)}</a>
              )}
              {catalogGame && <Link to="/games/$slug" params={{ slug: catalogGame.slug }} className="flex items-center justify-center rounded-sm border border-border px-4 py-3 text-sm font-bold text-link transition hover:border-link visited:text-link-visited sm:inline-flex sm:py-2">Game page and more lists</Link>}
              {catalogGame && <><HeartButton kind="game" id={catalogGame.id} title={catalogGame.title} /><AddToListButton gameId={catalogGame.id} gameTitle={catalogGame.title} /></>}
              </div>
              <EntryRating articleId={article.id} title={g.title} score={score} />
            </div>
          </li>
          {rank === 4 && ranked.length > 4 && (
            <li role="presentation">
              <InListAd key={article.id} />
            </li>
          )}
          </Fragment>
          );
        })}
      </ol>
      <JumpToGame indexId="jump-index" items={ranked.map(({ game, rank }) => ({ rank, title: game.title }))} />
      <section aria-labelledby="suggest-heading" className="mx-auto max-w-3xl px-6 pb-12">
        <div className="grid gap-5 rounded-sm border border-border bg-card/60 p-6 neon-frame sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-secondary">Your turn</p>
            <h2 id="suggest-heading" className="mt-2 font-display text-3xl uppercase">Missing a game?</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Tell our editors which game belongs here. All it takes is a free account.</p>
          </div>
          <Link to="/articles/$slug/suggest" params={{ slug: article.slug }} className="inline-flex shrink-0 items-center justify-center rounded-sm bg-primary px-5 py-3 text-sm font-bold text-primary-foreground visited:text-primary-foreground">Suggest a new game</Link>
        </div>
      </section>
      <div className="mx-auto flex max-w-3xl flex-wrap justify-between gap-4 px-6 pb-12 text-sm font-bold">
        <Link to="/editorial" className="text-link underline visited:text-link-visited">More best-of lists</Link>
        <a href="#top" className="text-link underline visited:text-link-visited">Back to top</a>
      </div>
      <section aria-labelledby="more-lists-heading" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 id="more-lists-heading" className="mb-8 font-display text-3xl uppercase">{showRelated ? "Related game lists" : "More lists"}</h2>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((a) => <ArticleCard key={a.slug} article={a} />)}
          </div>
        </div>
      </section>
    </article>
  );
}
