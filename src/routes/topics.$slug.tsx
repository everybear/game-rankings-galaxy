import { createFileRoute, Link, notFound, redirect, useHydrated } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { publishedArticlesQuery } from "@/lib/articles";
import { meta, useViewer } from "@/lib/community";
import { achievements } from "@/lib/achievements";
import { findTopic, canonicalTopicSlug, topics, topicLists, matchesTopicFilters, topicFilterOptions, relatedGenres } from "@/lib/topics";
import { ArticleCard } from "@/components/ArticleCard";
import { PageHeading, Empty } from "@/components/Community";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Crosshair, Snowflake } from "lucide-react";

export const Route = createFileRoute("/topics/$slug")({
  staticData: { sitemap: true },
  validateSearch: z.object({ platform: z.string().optional(), genre: z.string().optional(), players: z.string().optional(), santa: z.string().optional() }),
  // Older genre addresses (spaces kept as %20) move permanently to the hyphenated one.
  beforeLoad: ({ params, location }) => {
    const slug = canonicalTopicSlug(params.slug);
    // An href, not a typed link to this same route, which would make the route's types refer to themselves.
    if (slug !== params.slug) throw redirect({ href: `/topics/${slug}${location.searchStr}`, statusCode: 301 });
  },
  head: ({ params, loaderData }) => {
    const topic = findTopic(params.slug, loaderData);
    if (!topic) return { meta: [{ title: "Genre not found — gameode" }, { name: "robots", content: "noindex" }] };
    return { ...meta(`${topic.title}: lists and recommendations`, topic.description), links: [{ rel: "canonical", href: `https://gameode.net/topics/${encodeURIComponent(topic.slug)}` }] };
  },
  loader: async ({ context, params }) => { const articles = await context.queryClient.ensureQueryData(publishedArticlesQuery()); if (!findTopic(params.slug, articles)) throw notFound(); return articles; },
  component: TopicPage,
  errorComponent: () => <Empty title="Could not load this genre">Try refreshing the page.</Empty>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-6 py-12"><Empty title="Genre not found"><Link to="/topics" className="text-link underline visited:text-link-visited">Explore all genres</Link></Empty></div>,
});

function TopicPage() {
  const { slug } = Route.useParams();
  const filters = Route.useSearch();
  const hydrated = useHydrated();
  const navigate = Route.useNavigate();
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const topic = findTopic(slug, articles);
  if (!topic) return null;
  const lists = topicLists(topic, articles);
  const related = slug.startsWith("genre-") ? relatedGenres(topic, articles) : [];
  const options = topicFilterOptions(lists);
  const shown = lists.filter((article) => matchesTopicFilters(article, filters));
  const filtered = !!(filters.platform || filters.genre || filters.players);
  const santaArrival = slug === "winter-games" && (filters.santa === "hit" || filters.santa === "again" || filters.santa === "third");
  const shot = achievements[filters.santa === "third" ? "santa_third" : filters.santa === "again" ? "santa_again" : "santa_hit"];
  const viewer = useViewer();
  const updateFilter = (key: "platform" | "genre" | "players", value: string) => {
    void navigate({ to: ".", search: (previous) => ({ ...previous, [key]: value === "all" ? undefined : value }), resetScroll: false });
  };
  return <div className="mx-auto max-w-6xl px-6 py-8 sm:py-12">
    <Link to="/topics" className="mb-6 inline-block py-2 text-sm font-bold text-link underline visited:text-link-visited">All genres</Link>
    {santaArrival && <section role="status" aria-live="polite" data-testid="santa-arrival" className="santa-arrival relative mb-8 overflow-hidden rounded-sm border border-primary bg-primary/10 p-5 sm:p-6">
      <div className="relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
        <span className="santa-arrival-target flex size-14 items-center justify-center rounded-full border border-primary bg-background text-primary sm:size-16" aria-hidden="true"><Crosshair size={34} strokeWidth={1.7} /></span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">{shot.kicker} · Santa’s winter picks</p>
          <h2 className="mt-1 font-display text-3xl uppercase leading-none sm:text-4xl">{shot.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{shot.message}</p>
          <p className="mt-2 text-sm">View <Link to="/me" className="inline-block min-h-11 py-3 text-link underline visited:text-link-visited">your achievements</Link>.</p>
          {viewer.isSuccess && !viewer.data && <p className="text-sm"><Link to="/auth" search={{ mode: "signup" }} className="text-link underline visited:text-link-visited">Join</Link> to save future shots to your profile.</p>}
        </div>
      </div>
      <Snowflake aria-hidden="true" className="absolute -bottom-5 -right-4 size-24 rotate-12 text-primary/10" strokeWidth={1} />
    </section>}
    <PageHeading eyebrow={topic.kicker} title={topic.title} description={topic.description} />
    <nav aria-label="Explore genres" className="mb-8 flex flex-wrap gap-3">{topics.map((item) => <Link key={item.slug} to="/topics/$slug" params={{ slug: item.slug }} aria-current={item.slug === slug ? "page" : undefined} className="rounded-sm border border-border px-4 py-3 text-sm font-bold text-link visited:text-link-visited aria-[current=page]:border-primary aria-[current=page]:bg-primary/10">{item.title}</Link>)}</nav>
    <section aria-label="Filter game lists" className="mb-6 rounded-sm border border-border bg-card p-3 sm:p-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {([
          { key: "platform", label: "Platform", all: "All platforms", items: options.platforms },
          { key: "genre", label: "Genre", all: "All genres", items: options.genres.map((genre) => ({ value: genre, label: genre })) },
          { key: "players", label: "Player count", all: "Any player count", items: options.players },
        ] as const).map(({ key, label, all, items }) => <div key={key} className={`min-w-0 ${key === "players" ? "col-span-2 sm:col-span-1" : ""}`}>
          <span id={`topic-${key}-label`} className="mb-2 block text-xs font-bold uppercase tracking-wider">{label}</span>
          <Select disabled={!hydrated} value={filters[key] || "all"} onValueChange={(value) => updateFilter(key, value)}>
            <SelectTrigger aria-labelledby={`topic-${key}-label`} aria-describedby="topic-filter-help" className="h-11 rounded-sm bg-background"><SelectValue>{filters[key] ? items.find((item) => item.value === filters[key])?.label ?? "Unavailable selection" : all}</SelectValue></SelectTrigger>
            <SelectContent><SelectItem value="all" className="min-h-11">{all}</SelectItem>{items.map((item) => <SelectItem key={item.value} value={item.value} className="min-h-11">{item.label}</SelectItem>)}
              {filters[key] && !items.some((item) => item.value === filters[key]) && <SelectItem value={filters[key]} className="min-h-11">Unavailable selection</SelectItem>}
            </SelectContent>
          </Select>
        </div>)}
      </div>
      <p id="topic-filter-help" className="mt-3 text-xs leading-relaxed text-muted-foreground">Platform matches at least one listed game. Genre uses the list category; player count uses its stated focus, not every game's supported modes. Check store pages before playing together.</p>
    </section>
    <div className="mb-6 flex items-center justify-between gap-3">
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{shown.length} of {lists.length} lists{filtered ? " match your filters" : " to explore"}</p>
      {filtered && <button type="button" disabled={!hydrated} onClick={() => navigate({ to: ".", search: {}, resetScroll: false })} className="min-h-11 shrink-0 text-sm font-bold text-link underline disabled:opacity-50">Clear filters</button>}
    </div>
    {shown.length ? <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">{shown.map((article) => <ArticleCard key={article.id} article={article} />)}</div> : filtered ? <Empty title="No lists match these filters">Try a different combination or <button type="button" disabled={!hydrated} onClick={() => navigate({ to: ".", search: {}, resetScroll: false })} className="min-h-11 text-link underline disabled:opacity-50">Show all lists in this genre</button>.</Empty> : <Empty title="More recommendations are on their way"><Link to="/editorial" className="text-link underline">See all lists</Link></Empty>}
    {slug.startsWith("genre-") && <section aria-labelledby="related-genres-heading" className="mt-10 border-t border-border pt-6">
      <h2 id="related-genres-heading" className="font-display text-2xl uppercase">Related genres & categories</h2>
      <p className="mt-2 text-sm text-muted-foreground">Keep exploring genres with similar games or categories in common.</p>
      {related.length > 0 && <nav aria-label="Related genres" className="mt-4 flex flex-wrap gap-2">
        {related.map((item) => <Link key={item.slug} to="/topics/$slug" params={{ slug: item.slug }} search={{}} className="inline-flex min-h-11 max-w-full flex-wrap items-center gap-x-2 rounded-sm border border-border bg-card px-3 py-2 text-sm font-bold text-link visited:text-link-visited focus-visible:outline-2 focus-visible:outline-ring">
          <span>{item.title}</span><span className="text-xs font-normal text-muted-foreground">{item.count} {item.count === 1 ? "list" : "lists"}</span>
        </Link>)}
      </nav>}
      <Link to="/topics" className="mt-3 inline-block min-h-11 py-3 text-sm font-bold text-link underline visited:text-link-visited">Explore all genres & categories</Link>
    </section>}
    <Link to="/editorial" className="mt-10 inline-block py-3 text-sm font-bold text-link underline visited:text-link-visited">Browse all best-of lists</Link>
  </div>;
}