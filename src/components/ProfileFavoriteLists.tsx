import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";

type FavoriteList = { slug: string; title: string; dek: string; category: string };

/** Keep growing collections contained on both public and private profiles. */
export function ProfileFavoriteLists({ lists }: { lists: FavoriteList[] }) {
  const cards = (
    <ul className="grid gap-4 sm:grid-cols-2">
      {lists.map((list) => (
        <li key={list.slug} className="min-w-0">
          <Link to="/articles/$slug" params={{ slug: list.slug }} className="group block h-full rounded-sm neon-frame p-5">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">{list.category}</p>
            <p className="mt-2 break-words font-display text-xl uppercase leading-tight group-hover:text-primary">{list.title}</p>
            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{list.dek}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
  if (lists.length <= 4) return <div className="mt-5">{cards}</div>;
  return (
    <details className="group mt-5 rounded-sm border border-border p-5 sm:p-6">
      <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm font-bold">
        <span>View {lists.length} favorite lists</span>
        <ChevronDown aria-hidden size={20} className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div tabIndex={0} role="group" aria-label="Favorite Best-of list collection" className="mt-5 max-h-80 overflow-y-auto overscroll-contain p-1">
        {cards}
      </div>
    </details>
  );
}