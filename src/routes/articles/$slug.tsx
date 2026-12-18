import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { articleBySlugQuery, articleScoresQuery, publishedArticlesQuery, formatDate } from "@/lib/articles";
import { artFor } from "@/lib/artwork";
import { isStoreLink } from "@/lib/rating-rules";
import { EntryRating } from "@/components/EntryRating";
import { GameArt } from "@/components/GameArt";
import { entryImage, officialStore, storeLabel, affiliateStore } from "@/lib/stores";
import { ArticleCard } from "@/components/ArticleCard";
import { ReviewAccordion } from "@/components/ReviewAccordion";

export const Route = createFileRoute("/articles/$slug")({
  staticData: { sitemap: true },
  loader: async ({ params, context }) => {
    const article = await context.queryClient.ensureQueryData(articleBySlugQuery(params.slug));
    if (!article) throw notFound();
    await context.queryClient.ensureQueryData(publishedArticlesQuery());
    return { article };
  },
  head: ({ loaderData }) => {
    const a = loaderData?.article;
    if (!a) return { meta: [{ title: "Article not found — gameode" }, { name: "robots", content: "noindex" }] };
    return {
      meta: [
        { title: `${a.title} — gameode` },
        { name: "description", content: a.dek },
        { property: "og:title", content: a.title },
        { property: "og:description", content: a.dek },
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
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const scores = useQuery({ ...articleScoresQuery(data?.id ?? ""), enabled: !!data });
  if (!data) return null;
  const article = data;
  const hasAffiliateLinks = article.entries.some((g) => affiliateStore(g.store_url));
  const more = articles.filter((a) => a.slug !== article.slug).slice(0, 3);
  const wordCount = article.entries.reduce((total, game) => total + `${game.blurb} ${game.review ?? ""}`.trim().split(/\s+/).length, 0);
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));
  return (
    <article id="top" className="scroll-mt-24">
      <header className="mx-auto max-w-3xl px-6 pt-10 md:pt-16">
        <Link to="/editorial" className="text-sm font-bold text-link underline visited:text-link-visited">← All best-of lists</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-widest text-secondary">{article.category}</p>
        <h1 className="mt-3 break-words font-display text-4xl uppercase leading-tight sm:text-5xl md:text-6xl md:leading-none">{article.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{article.dek}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          By <span className="text-foreground">{article.byline}</span> · {formatDate(article.published_at)}
        </p>
      </header>
      <div className="mx-auto mt-10 max-w-5xl px-6">
        <p className="mx-auto max-w-3xl border-y border-border py-3 text-xs uppercase tracking-widest text-muted-foreground">
          {article.entries.length} games · {readingMinutes} min read · Ranked by gamers
        </p>
        <nav aria-label="Games in this list" className="mx-auto mt-8 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Jump to a game</p>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2">
            {article.entries.map((game, index) => (
              <li key={game.title}>
                <a href={`#game-${index + 1}`} className="flex items-baseline gap-3 rounded-sm border border-border bg-card/40 px-4 py-3 text-sm font-semibold text-link transition hover:border-link visited:text-link-visited">
                  <span className="shrink-0 font-display text-lg text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                  <span className="min-w-0">{game.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        {hasAffiliateLinks && (
          <p className="mx-auto mt-6 max-w-3xl text-xs leading-relaxed text-muted-foreground">Some links on this page are affiliate links: gameode may earn a commission if you buy through them, at no extra cost to you.</p>
        )}
      </div>
      <ol className="mx-auto max-w-3xl space-y-10 px-6 py-12 md:py-16">
        {article.entries.map((g, i) => (
          <li id={`game-${i + 1}`} key={`${i}-${g.title}`} className="scroll-mt-32 border-b border-border pb-10 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-6">
            <span className="mb-4 block font-display text-4xl leading-none text-primary neon-text sm:mb-0 sm:text-6xl">{String(i + 1).padStart(2, "0")}</span>
            <div className="min-w-0">
              {entryImage(g) && isStoreLink(g.store_url) && (
                <a href={g.store_url} target="_blank" rel="noopener" aria-label={`${g.title} on ${officialStore(g.store_url) ?? "the store"}`} className="mb-4 block overflow-hidden rounded-sm neon-frame">
                  <GameArt src={entryImage(g)!} fallback={artFor(article.category)} priority={i === 0} width={460} height={215} className="aspect-[460/215] w-full object-cover" />
                </a>
              )}
              <h2 className="break-words font-display text-3xl uppercase">{g.title}</h2>
              <p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">{g.platforms}</p>
              {g.review ? <ReviewAccordion review={g.review} /> : <p className="mt-4 leading-relaxed text-foreground/90">{g.blurb}</p>}
              {isStoreLink(g.store_url) && (
                <a href={g.store_url} target="_blank" rel={affiliateStore(g.store_url) ? "sponsored nofollow noopener" : "noopener"} className="mt-5 inline-flex items-center rounded-sm border border-primary px-4 py-2 text-sm font-bold text-link transition hover:bg-primary hover:text-primary-foreground hover:shadow-[0_0_24px_-4px_var(--primary)] visited:text-link-visited">{storeLabel(g.store_url)}</a>
              )}
              <EntryRating articleId={article.id} title={g.title} score={scores.data?.find((s) => s.title === g.title)} />
            </div>
          </li>
        ))}
      </ol>
      <div className="mx-auto flex max-w-3xl flex-wrap justify-between gap-4 px-6 pb-12 text-sm font-bold">
        <Link to="/editorial" className="text-link underline visited:text-link-visited">← More best-of lists</Link>
        <a href="#top" className="text-link underline visited:text-link-visited">Back to top ↑</a>
      </div>
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="mb-8 font-display text-3xl uppercase">More lists</h2>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((a) => <ArticleCard key={a.slug} article={a} />)}
          </div>
        </div>
      </section>
    </article>
  );
}
