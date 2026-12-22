import { useEffect, useId, useState, type FormEvent } from "react";
import { useHydrated, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { publishedArticlesQuery } from "@/lib/articles";
import { gamesPageQuery } from "@/lib/community";
import { searchArticles } from "@/lib/site-search";

export function SiteSearchForm({ initialQuery = "" }: { initialQuery?: string }) {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const [text, setText] = useState(initialQuery);
  const [pending, setPending] = useState(false);
  const inputId = useId();

  useEffect(() => setText(initialQuery), [initialQuery]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const term = text.trim();
    if (!term) {
      await navigate({ to: "/search", search: {} });
      return;
    }

    setPending(true);
    const properties = { search_area: "all", query_length: term.length, has_genre_filter: false };
    window.__lovableEvents?.track?.("project.search_submitted", properties);
    try {
      const result = await queryClient.ensureQueryData(gamesPageQuery({ q: term, genres: [], all: false, page: 1 }));
      if (result.total + searchArticles(articles, term).length === 0) {
        window.__lovableEvents?.track?.("project.search_no_results", { ...properties, result_count: 0 });
      }
    } catch {
      // A failed request is not a no-results search; the results route handles the error.
    }
    await navigate({ to: "/search", search: { q: term } });
    setPending(false);
  }

  return (
    <form role="search" aria-label="Search gameode" className="flex w-full max-w-xl gap-2" onSubmit={(event) => void submit(event)}>
      <label htmlFor={inputId} className="sr-only">Search games and lists</label>
      <input
        id={inputId}
        type="search"
        value={text}
        disabled={!hydrated || pending}
        onChange={(event) => setText(event.target.value)}
        placeholder="Search games, genres, or moods…"
        autoComplete="off"
        className="min-h-12 min-w-0 flex-1 rounded-sm border border-foreground/35 bg-background/90 px-4 text-base text-foreground outline-hidden placeholder:text-muted-foreground focus:border-primary disabled:opacity-60"
      />
      <button
        type="submit"
        disabled={!hydrated || pending}
        className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-sm bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-60 sm:px-5"
      >
        <Search aria-hidden="true" className="size-4" />
        {pending ? "Searching…" : "Search"}
      </button>
    </form>
  );
}
