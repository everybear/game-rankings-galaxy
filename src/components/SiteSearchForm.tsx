import { useEffect, useId, useState, type FormEvent } from "react";
import { useHydrated, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { publishedArticlesQuery } from "@/lib/articles";
import { gamesPageQuery } from "@/lib/community";
import { searchArticles } from "@/lib/site-search";
import { SearchSuggestions } from "@/components/SearchSuggestions";

export function SiteSearchForm({ initialQuery = "", editorial = false }: { initialQuery?: string; editorial?: boolean }) {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: articles } = useSuspenseQuery(publishedArticlesQuery());
  const [text, setText] = useState(initialQuery);
  const [pending, setPending] = useState(false);
  const inputId = useId();
  // Suggestions follow what was typed after a short pause, and only once the reader has typed here.
  const [hint, setHint] = useState("");
  const [suggesting, setSuggesting] = useState(false);

  useEffect(() => setText(initialQuery), [initialQuery]);
  useEffect(() => { const timer = setTimeout(() => setHint(text.trim()), 200); return () => clearTimeout(timer); }, [text]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const term = text.trim();
    if (!term) {
      await navigate({ to: "/search", search: {} });
      return;
    }

    setPending(true);
    setSuggesting(false);
    const properties = { search_area: "all", query_length: term.length, has_genre_filter: false };
    window.__lovableEvents?.track?.("project.search_submitted", properties);
    try {
      const result = await queryClient.ensureQueryData(gamesPageQuery({ q: term, genres: [], all: false, page: 1, sort: "newest" }));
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
    <div
      className={`relative w-full ${editorial ? "max-w-lg" : "max-w-xl"}`}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setSuggesting(false); }}
      onKeyDown={(event) => { if (event.key === "Escape") setSuggesting(false); }}
    >
    <form role="search" aria-label="Search gameode" className={editorial
      ? "flex w-full items-center gap-3 border-b border-foreground/35 transition-colors focus-within:border-primary/70"
      : "flex w-full items-center rounded-full border border-foreground/25 bg-background/70 pl-5 pr-1.5 backdrop-blur-sm transition-colors focus-within:border-primary/70"} onSubmit={(event) => void submit(event)}>
      <label htmlFor={inputId} className="sr-only">Search games and lists</label>
      <input
        id={inputId}
        type="search"
        value={text}
        disabled={!hydrated || pending}
        onChange={(event) => { setText(event.target.value); setSuggesting(true); }}
        placeholder="Find a game or list…"
        autoComplete="off"
        className={`min-h-14 min-w-0 flex-1 bg-transparent pr-2 text-base text-foreground outline-hidden placeholder:text-foreground/60 disabled:opacity-60${editorial ? "" : " rounded-full"}`}
      />
      <button
        type="submit"
        disabled={!hydrated || pending}
        className={editorial
          ? "inline-flex min-h-11 shrink-0 items-center gap-2 px-1 text-foreground/70 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
          : "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"}
      >
        <Search aria-hidden="true" className={`${editorial ? "size-4" : "size-5"}${pending ? " motion-safe:animate-pulse" : ""}`} />
        <span className={editorial ? "text-[10px] font-semibold uppercase tracking-[.16em]" : "sr-only"}>{pending ? "Searching…" : "Search"}</span>
      </button>
    </form>
    {suggesting && !pending && hint.length >= 2 && <SearchSuggestions term={hint} articles={articles} onPick={() => setSuggesting(false)} />}
    </div>
  );
}
