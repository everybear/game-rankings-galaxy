import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { publishedArticlesQuery } from "@/lib/articles";
import { meta } from "@/lib/community";
import { PageHeading, Empty } from "@/components/Community";
import { TopicLinks } from "@/components/TopicLinks";
import { genreTopics, topicLists } from "@/lib/topics";

export const Route = createFileRoute("/topics/")({
  staticData: { sitemap: true },
  head: () => meta("Game themes and genre directory", "Explore gameode's curated game themes and every genre: RPG, horror, strategy, cozy, puzzles, co-op and more."),
  loader: ({ context }) => context.queryClient.ensureQueryData(publishedArticlesQuery()),
  component: Topics,
  errorComponent: () => <Empty title="Could not load topics">Try refreshing the page.</Empty>,
  notFoundComponent: () => <Empty title="Topic not found" />,
});

function Topics() {
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  return <div className="mx-auto max-w-6xl px-6 py-8 sm:py-12">
    <PageHeading eyebrow="Find your next mood" title="Explore by theme" description="Less scrolling, more playing. Pick a theme to discover related game lists, from broad starting points to specific recommendations." />
    <section aria-labelledby="curated-themes"><h2 id="curated-themes" className="mb-4 font-display text-2xl uppercase">Featured themes</h2><TopicLinks articles={articles} expanded /></section>
    <section aria-labelledby="genre-directory" className="mt-8">
      <h2 id="genre-directory" className="font-display text-2xl uppercase">All genres & categories</h2>
      <p className="mt-2 mb-4 text-sm text-muted-foreground">Every category from our published lists, including platforms and play styles.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{genreTopics(articles).map((topic) => <Link key={topic.slug} to="/topics/$slug" params={{ slug: topic.slug }} className="grid min-h-14 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-sm border border-border bg-card px-3 py-2 text-link visited:text-link-visited focus-visible:outline-primary">
        <span className="min-w-0 text-sm font-bold">{topic.title}</span><span className="shrink-0 text-xs text-muted-foreground">{topicLists(topic, articles).length} lists</span>
      </Link>)}</div>
    </section>
    <Link to="/editorial" className="mt-8 inline-block py-3 text-sm font-bold text-link underline visited:text-link-visited">Browse all best-of lists</Link>
  </div>;
}