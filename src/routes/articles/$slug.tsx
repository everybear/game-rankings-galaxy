import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { articleBySlugQuery, publishedArticlesQuery, formatDate } from "@/lib/articles";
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
    if (!a) return { meta: [{ title: "Article not found — shouldiplay" }, { name: "robots", content: "noindex" }] };
    return {
      meta: [
        { title: `${a.title} — shouldiplay` },
        { name: "description", content: a.dek },
        { property: "og:title", content: a.title },
        { property: "og:description", content: a.dek },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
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
  if (!data) return null;
  const article = data;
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
        <div className="flex items-center justify-between rounded-sm border border-border bg-card p-8"><span className="font-display text-4xl uppercase text-primary">{article.category}</span><span className="text-sm text-muted-foreground">{article.entries.length} games · Ranked by gamers</span></div>
      </div>
      <ol className="mx-auto max-w-3xl space-y-10 px-6 py-16">
        {article.entries.map((g, i) => (
          <li key={`${i}-${g.title}`} className="grid grid-cols-[auto_minmax(0,1fr)] gap-6 border-b border-border pb-10">
            <span className="font-display text-6xl leading-none text-primary">{String(i + 1).padStart(2, "0")}</span>
            <div className="min-w-0">
              <h2 className="font-display text-3xl uppercase">{g.title}</h2>
              <p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">{g.platforms}</p>
              <p className="mt-3 text-foreground/90">{g.blurb}</p>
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
