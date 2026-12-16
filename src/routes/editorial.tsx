import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { publishedArticlesQuery } from "@/lib/articles";
import { meta } from "@/lib/community";
import { PageHeading, Empty, inputClass } from "@/components/Community";
import { ArticleCard } from "@/components/ArticleCard";

export const Route = createFileRoute("/editorial")({
  staticData: { sitemap: true },
  validateSearch: z.object({ q: z.string().optional() }),
  head: () => meta("Best-of game lists", "Best-of game lists and rankings by the gameode team. Rate every pick as you read."),
  loader: ({ context }) => context.queryClient.ensureQueryData(publishedArticlesQuery()),
  component: Editorial,
  errorComponent: () => <Empty title="Could not load the lists" />,
  notFoundComponent: () => <Empty title="Page not found" />,
});

function Editorial() {
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const term = q.trim().toLowerCase();
  const matches = term
    ? articles.filter((a) => `${a.title} ${a.category} ${a.entries.map((e) => e.title).join(" ")}`.toLowerCase().includes(term))
    : articles;
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <PageHeading eyebrow="From our team" title="Best-of lists" description="Lists of games. Ranked by gamers. Find one for whatever you're in the mood for." />
      <label className="mb-3 block max-w-md text-xs font-bold uppercase tracking-widest">
        Search lists
        <input
          type="search"
          className={inputClass}
          value={q}
          placeholder="Try cozy, co-op, or a game you love…"
          onChange={(e) => navigate({ to: ".", search: e.target.value ? { q: e.target.value } : {}, replace: true })}
        />
      </label>
      <p className="mb-8 text-xs text-muted-foreground">{matches.length} {matches.length === 1 ? "list" : "lists"}</p>
      {matches.length ? (
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {matches.map((article) => <ArticleCard key={article.id} article={article} />)}
        </div>
      ) : (
        <Empty title="No lists found">Try another mood, genre or game.</Empty>
      )}
    </div>
  );
}
