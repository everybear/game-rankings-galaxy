import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { publishedArticlesQuery } from "@/lib/articles";
import { meta } from "@/lib/community";
import { PageHeading, Empty } from "@/components/Community";
import { TopicLinks } from "@/components/TopicLinks";

export const Route = createFileRoute("/topics/")({
  staticData: { sitemap: true },
  head: () => meta("Game list topic hubs", "Discover cozy games, puzzle games and co-op recommendations through themed collections of gameode's best-of lists."),
  loader: ({ context }) => context.queryClient.ensureQueryData(publishedArticlesQuery()),
  component: Topics,
  errorComponent: () => <Empty title="Could not load topics">Try refreshing the page.</Empty>,
  notFoundComponent: () => <Empty title="Topic not found" />,
});

function Topics() {
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  return <div className="mx-auto max-w-6xl px-6 py-8 sm:py-12">
    <PageHeading eyebrow="Find your next mood" title="Explore by theme" description="Less scrolling, more playing. Pick a theme to discover related game lists, from broad starting points to specific recommendations." />
    <TopicLinks articles={articles} />
    <Link to="/editorial" className="mt-8 inline-block py-3 text-sm font-bold text-link underline visited:text-link-visited">Browse all best-of lists ↗</Link>
  </div>;
}