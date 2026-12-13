import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { publishedArticlesQuery, writersQuery, heroImage, fallbackImage } from "@/lib/articles";
import { ArticleCard } from "@/components/ArticleCard";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "shouldiplay — The best games, ranked" },
      { name: "description", content: "Best-of game lists, rankings and recommendations, made by gamers for gamers." },
      { property: "og:title", content: "shouldiplay — The best games, ranked" },
      { property: "og:description", content: "Best-of game lists, rankings and recommendations, made by gamers for gamers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(publishedArticlesQuery()),
      context.queryClient.ensureQueryData(writersQuery()),
    ]),
  component: Index,
  errorComponent: () => <p className="p-12 text-center">Couldn't load the lists. Try refreshing.</p>,
  notFoundComponent: () => <p className="p-12 text-center">Not found.</p>,
});

function Index() {
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const { data: authors } = useSuspenseQuery(writersQuery());
  const [featured, ...rest] = articles;
  return (
    <div>
      <section className="relative overflow-hidden border-b border-border">
        <img src={heroImage} alt="" fetchPriority="high" width={1920} height={1080} className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/70 to-transparent" />
        <div className="relative mx-auto max-w-6xl px-6 py-24 md:py-32">
          <p className="text-sm font-bold uppercase tracking-widest text-primary">Lists of games. Ranked by gamers.</p>
          <h1 className="mt-4 max-w-3xl font-display text-6xl uppercase leading-none md:text-8xl">
            Every game,<br /><span className="text-primary">ranked.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Best-of game lists, put together by gamers. Discover your next adventure through our rankings, recommendations and hot takes.
          </p>
        </div>
      </section>

      {featured && (
        <section className="mx-auto max-w-6xl px-6 py-16">
          <Link to="/articles/$slug" params={{ slug: featured.slug }} className="group grid gap-8 md:grid-cols-2 md:items-center">
            <div className="aspect-video overflow-hidden rounded-sm border border-border">
              <img src={featured.image_url || fallbackImage} alt="" width={1280} height={720} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-secondary">Featured · {featured.category}</p>
              <h2 className="mt-2 font-display text-5xl uppercase leading-none group-hover:text-primary">{featured.title}</h2>
              <p className="mt-4 text-muted-foreground">{featured.dek}</p>
              <p className="mt-4 text-sm text-muted-foreground">By {featured.byline}</p>
            </div>
          </Link>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-6 pb-16">
        <h2 className="mb-8 border-b border-border pb-3 font-display text-3xl uppercase">Latest lists</h2>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((a) => <ArticleCard key={a.slug} article={a} />)}
        </div>
      </section>

      {authors.length > 0 && <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="font-display text-3xl uppercase">The gamers</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Gamers sharing their picks, one list at a time. You'll know us by our usernames.
          </p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {authors.map((au) => (
              <div key={au.id} className="rounded-sm border border-border p-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary font-display text-xl text-primary-foreground">
                  {au.display_name.charAt(0).toUpperCase()}
                </div>
                <p className="mt-4 font-bold">{au.display_name}</p>
                <p className="text-xs uppercase tracking-widest text-secondary">{au.role_title}</p>
                <p className="mt-2 text-sm text-muted-foreground">{au.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>}
    </div>
  );
}
