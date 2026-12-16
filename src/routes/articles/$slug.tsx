import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { articleBySlugQuery, articleScoresQuery, publishedArticlesQuery, formatDate } from "@/lib/articles";
import { artFor } from "@/lib/artwork";
import { isStoreLink } from "@/lib/rating-rules";
import { EntryRating } from "@/components/EntryRating";
import { GameArt } from "@/components/GameArt";
import { steamAppId, steamWide } from "@/lib/steam";
import { ArticleCard } from "@/components/ArticleCard";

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
          .map((g) => steamAppId(g.store_url))
          .filter((id) => id !== null)
          .slice(0, 1)
          .flatMap((id) => [
            { property: "og:image", content: steamWide(id) },
            { name: "twitter:image", content: steamWide(id) },
          ]),
      ],
    };
  },
  component: ArticlePage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="font-display text-4xl uppercase">List not found</h1>
      <Link to="/" className="mt-6 inline-block text-primary underline">Back to all lists</Link>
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
  const hasAffiliateLinks = article.entries.some((g) => isStoreLink(g.store_url) && steamAppId(g.store_url) === null);
  const coverId = article.entries.map((g) => steamAppId(g.store_url)).find((id) => id !== null) ?? null;
  const more = articles.filter((a) => a.slug !== article.slug).slice(0, 3);
  return (
    <article>
      <header className="mx-auto max-w-3xl px-6 pt-16">
        <p className="text-xs font-bold uppercase tracking-widest text-secondary">{article.category}</p>
        <h1 className="mt-3 font-display text-5xl uppercase leading-none md:text-6xl">{article.title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{article.dek}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          By <span className="text-foreground">{article.byline}</span> · {formatDate(article.published_at)}
        </p>
      </header>
      <div className="mx-auto mt-10 max-w-5xl px-6">
        <div className="relative aspect-[21/9] overflow-hidden rounded-sm border border-border">
          <GameArt src={coverId ? steamWide(coverId) : artFor(article.category)} fallback={artFor(article.category)} priority width={920} height={430} className="absolute inset-0 size-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-background via-transparent to-transparent" />
          <span className="absolute bottom-5 left-5 rounded-sm bg-background/80 px-3 py-2 text-sm text-foreground">{article.entries.length} games · Ranked by gamers</span>
        </div>
        {hasAffiliateLinks && (
          <p className="mt-4 text-xs text-muted-foreground">Some links on this page are affiliate links: gameode may earn a commission if you buy through them, at no extra cost to you.</p>
        )}
      </div>
      <ol className="mx-auto max-w-3xl space-y-10 px-6 py-16">
        {article.entries.map((g, i) => (
          <li key={`${i}-${g.title}`} className="grid grid-cols-[auto_minmax(0,1fr)] gap-6 border-b border-border pb-10">
            <span className="font-display text-6xl leading-none text-primary">{String(i + 1).padStart(2, "0")}</span>
            <div className="min-w-0">
              {steamAppId(g.store_url) !== null && (
                <a href={g.store_url} target="_blank" rel="noopener" aria-label={`${g.title} on Steam`} className="mb-4 block overflow-hidden rounded-sm border border-border hover:border-primary">
                  <GameArt src={steamWide(steamAppId(g.store_url) ?? 0)} fallback={artFor(article.category)} priority={i === 0} width={460} height={215} className="aspect-[460/215] w-full object-cover" />
                </a>
              )}
              <h2 className="font-display text-3xl uppercase">{g.title}</h2>
              <p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">{g.platforms}</p>
              <p className="mt-3 text-foreground/90">{g.blurb}</p>
              {isStoreLink(g.store_url) && (
                <a href={g.store_url} target="_blank" rel={steamAppId(g.store_url) !== null ? "noopener" : "sponsored nofollow noopener"} className="mt-4 inline-flex items-center rounded-sm border border-primary px-4 py-2 text-sm font-bold text-primary">{steamAppId(g.store_url) !== null ? "Get it on Steam ↗" : "Check the price ↗"}</a>
              )}
              <EntryRating articleId={article.id} title={g.title} score={scores.data?.find((s) => s.title === g.title)} />
            </div>
          </li>
        ))}
      </ol>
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
