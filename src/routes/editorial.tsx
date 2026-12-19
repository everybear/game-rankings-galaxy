import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { publishedArticlesQuery } from "@/lib/articles";
import { meta } from "@/lib/community";
import { PageHeading, Empty, inputClass } from "@/components/Community";
import { ArticleCard } from "@/components/ArticleCard";
import { TopicLinks } from "@/components/TopicLinks";

export const Route = createFileRoute("/editorial")({
  staticData: { sitemap: true },
  validateSearch: z.object({ q: z.string().optional(), page: z.number().optional().catch(undefined) }),
  head: () => meta("Best-of game lists", "Best-of game lists and rankings by the gameode team. Rate every pick as you read."),
  loader: ({ context }) => context.queryClient.ensureQueryData(publishedArticlesQuery()),
  component: Editorial,
  errorComponent: () => <Empty title="Could not load the lists" />,
  notFoundComponent: () => <Empty title="Page not found" />,
});

const LISTS_PER_PAGE = 24;
const pageLink = "rounded-sm border border-border px-4 py-3 text-sm font-bold";

function Editorial() {
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const { q = "", page = 1 } = Route.useSearch();
  const navigate = Route.useNavigate();
  const term = q.trim().toLowerCase();
  const matches = term
    ? articles.filter((a) => `${a.title} ${a.category} ${a.entries.map((e) => e.title).join(" ")}`.toLowerCase().includes(term))
    : articles;
  const pages = Math.max(1, Math.ceil(matches.length / LISTS_PER_PAGE));
  const current = Math.min(pages, Math.max(1, Math.floor(page)));
  const shown = matches.slice((current - 1) * LISTS_PER_PAGE, current * LISTS_PER_PAGE);
  return (
    <div className="mx-auto max-w-6xl px-6 py-8 sm:py-12">
      <PageHeading eyebrow="From our team" title="Best-of lists" description="Lists of games. Ranked by gamers. Find one for whatever you're in the mood for." />
      <section aria-label="Browse lists by theme" className="mb-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-2xl uppercase">Explore by theme</h2><Link to="/topics" className="py-2 text-sm font-bold text-link underline visited:text-link-visited">All themes ↗</Link></div>
        <TopicLinks articles={articles} />
      </section>
      <label className="mb-3 block max-w-md text-xs font-bold uppercase tracking-widest">
        Search lists
        <input
          type="search"
          className={inputClass}
          value={q}
          placeholder="Try cozy, co-op, or a game you love…"
          aria-describedby="list-results"
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.repeat || e.nativeEvent.isComposing) return;
            const submittedTerm = e.currentTarget.value.trim().toLowerCase();
            if (!submittedTerm) return;
            const properties = { search_area: "lists", query_length: submittedTerm.length, has_genre_filter: false };
            window.__lovableEvents?.track?.("project.search_submitted", properties);
            const resultCount = articles.filter((a) => `${a.title} ${a.category} ${a.entries.map((entry) => entry.title).join(" ")}`.toLowerCase().includes(submittedTerm)).length;
            if (resultCount === 0) {
              window.__lovableEvents?.track?.("project.search_no_results", { ...properties, result_count: 0 });
            }
          }}
          onChange={(e) => navigate({ to: ".", search: e.target.value ? { q: e.target.value } : {}, replace: true })}
        />
      </label>
      <div className="mb-8 flex min-h-6 items-center justify-between gap-4">
        <p id="list-results" role="status" aria-live="polite" className="text-xs text-muted-foreground">
          {matches.length} {matches.length === 1 ? "list" : "lists"}{term ? ` matching “${q.trim()}”` : ""}
        </p>
        {q && (
          <button type="button" onClick={() => navigate({ to: ".", search: {}, replace: true })} className="shrink-0 text-xs font-bold text-link underline underline-offset-4">
            Clear search
          </button>
        )}
      </div>
      {matches.length ? (
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((article) => <ArticleCard key={article.id} article={article} />)}
        </div>
      ) : (
        <Empty title="No lists found">Try another mood, genre or game.</Empty>
      )}
      {pages > 1 && (
        <nav aria-label="List pages" className="mt-10 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          {current > 1 ? <Link from={Route.fullPath} to="." search={(prev) => ({ ...prev, page: current - 1 === 1 ? undefined : current - 1 })} className={`${pageLink} justify-self-start`}>← Previous</Link> : <span />}
          <span className="text-xs text-muted-foreground">Page {current} of {pages}</span>
          {current < pages ? <Link from={Route.fullPath} to="." search={(prev) => ({ ...prev, page: current + 1 })} className={`${pageLink} justify-self-end`}>Next →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
