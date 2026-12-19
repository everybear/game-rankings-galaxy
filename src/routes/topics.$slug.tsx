import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { publishedArticlesQuery } from "@/lib/articles";
import { meta } from "@/lib/community";
import { findTopic, topics, topicLists } from "@/lib/topics";
import { ArticleCard } from "@/components/ArticleCard";
import { PageHeading, Empty } from "@/components/Community";

export const Route = createFileRoute("/topics/$slug")({
  staticData: { sitemap: true },
  beforeLoad: ({ params }) => { if (!findTopic(params.slug)) throw notFound(); },
  head: ({ params }) => {
    const topic = findTopic(params.slug);
    if (!topic) return { meta: [{ title: "Topic not found — gameode" }, { name: "robots", content: "noindex" }] };
    return { ...meta(`${topic.title}: lists and recommendations`, topic.description), links: [{ rel: "canonical", href: `https://gameode.net/topics/${topic.slug}` }] };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(publishedArticlesQuery()),
  component: TopicPage,
  errorComponent: () => <Empty title="Could not load this topic">Try refreshing the page.</Empty>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-6 py-12"><Empty title="Topic not found"><Link to="/topics" className="text-link underline visited:text-link-visited">Explore all themes</Link></Empty></div>,
});

function TopicPage() {
  const { slug } = Route.useParams();
  const topic = findTopic(slug);
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  if (!topic) return null;
  const lists = topicLists(topic, articles);
  return <div className="mx-auto max-w-6xl px-6 py-8 sm:py-12">
    <Link to="/topics" className="mb-6 inline-block py-2 text-sm font-bold text-link underline visited:text-link-visited">← All themes</Link>
    <PageHeading eyebrow={topic.kicker} title={topic.title} description={topic.description} />
    <nav aria-label="Explore themes" className="mb-8 flex flex-wrap gap-3">{topics.map((item) => <Link key={item.slug} to="/topics/$slug" params={{ slug: item.slug }} aria-current={item.slug === slug ? "page" : undefined} className="rounded-sm border border-border px-4 py-3 text-sm font-bold text-link visited:text-link-visited aria-[current=page]:border-primary aria-[current=page]:bg-primary/10">{item.title}</Link>)}</nav>
    <p className="mb-6 text-sm text-muted-foreground">{lists.length} {lists.length === 1 ? "list" : "lists"} to explore · A list can belong to more than one theme.</p>
    {lists.length ? <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">{lists.map((article) => <ArticleCard key={article.id} article={article} />)}</div> : <Empty title="More recommendations are on their way"><Link to="/editorial" className="text-link underline">See all lists</Link></Empty>}
    <Link to="/editorial" className="mt-10 inline-block py-3 text-sm font-bold text-link underline visited:text-link-visited">Browse all best-of lists ↗</Link>
  </div>;
}