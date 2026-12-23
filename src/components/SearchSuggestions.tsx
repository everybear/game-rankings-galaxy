import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { Article } from "@/lib/articles";
import { gamesPageQuery } from "@/lib/community";
import { searchArticles } from "@/lib/site-search";
import { HeartButton } from "@/components/HeartButton";

const row = "block min-h-11 content-center truncate px-4 py-2 text-sm text-foreground visited:text-foreground hover:bg-primary/10 focus-visible:bg-primary/10";
const heading = "px-4 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[.18em] text-muted-foreground";

/** Matches shown while typing, newest releases first. Typing is never recorded; only a submitted search is counted. */
export function SearchSuggestions({ term, articles, onPick }: { term: string; articles: readonly Article[]; onPick: () => void }) {
  const games = useQuery(gamesPageQuery({ q: term, genres: [], all: false, page: 1, sort: "newest" }));
  const lists = searchArticles(articles, term).slice(0, 4);
  const found = games.data?.games.slice(0, 5) ?? [];
  return (
    <div data-testid="search-suggestions" className="absolute inset-x-0 top-full z-30 mt-2 max-h-[60vh] overflow-y-auto rounded-sm border border-border bg-popover pb-2 text-left text-popover-foreground shadow-xl">
      {found.length > 0 && (
        <>
          <p className={heading}>Games</p>
          <ul>{found.map((g) => <li key={g.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center pr-1"><Link to="/games/$slug" params={{ slug: g.slug }} onClick={onPick} className={row}>{g.title}{g.release_year ? <span className="text-muted-foreground"> · {g.release_year}</span> : null}</Link><HeartButton kind="game" id={g.id} title={g.title} compact /></li>)}</ul>
        </>
      )}
      {lists.length > 0 && (
        <>
          <p className={heading}>Best-of lists</p>
          <ul>{lists.map((a) => <li key={a.slug}><Link to="/articles/$slug" params={{ slug: a.slug }} onClick={onPick} className={row}>{a.title}</Link></li>)}</ul>
        </>
      )}
      {found.length === 0 && lists.length === 0 && <p role="status" className="px-4 pt-3 text-sm text-muted-foreground">{games.isPending ? "Searching…" : games.error ? "Suggestions are unavailable. Press Enter to search." : "Nothing matches yet. Press Enter to search everything."}</p>}
    </div>
  );
}
