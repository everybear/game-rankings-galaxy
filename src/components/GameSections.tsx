import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import type { RankedGame } from "@/lib/articles";
import { entryGame, entryGamesQuery } from "@/lib/community";
import { listNotes, similarEntries } from "@/lib/game-sections";

type Props = { game: { id: string; title: string; steam_app_id: number | null }; lists: readonly { slug: string; title: string; article: { entries: RankedGame[] } | null }[] };

/** "Is it worth playing?": the editors' own notes on this game from the best-of lists it is on. Hidden when no list wrote about it. */
export function WorthPlaying({ game, lists }: Props) {
  const notes = listNotes(game, lists);
  if (!notes.length) return null;
  return (
    <section data-testid="worth-playing" className="mt-12 border-t border-border pt-8">
      <h2 className="font-display text-2xl uppercase">Is {game.title} worth playing?</h2>
      <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
        gameode's editors picked {game.title} for {lists.length === 1 ? "one best-of list" : `${lists.length} best-of lists`}. Here is what they wrote about it.
      </p>
      <ul className="mt-5 grid max-w-4xl gap-4 sm:grid-cols-2">
        {notes.map((n) => (
          <li key={n.slug} className="rounded-sm border border-border bg-card/60 p-5">
            <p className="leading-relaxed">{n.note}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              From <Link to="/articles/$slug" params={{ slug: n.slug }} className="font-bold text-link underline visited:text-link-visited">{n.list}</Link>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "Games like this": games that share best-of lists with this one, each linked to its own page. */
export function GamesLike({ game, lists }: Props) {
  const similar = similarEntries(game, lists);
  const games = useQuery({ ...entryGamesQuery(`similar:${game.id}`, similar), enabled: similar.length > 0 });
  const shown = similar.flatMap((entry) => {
    const match = entryGame(games.data ?? [], entry);
    return match && match.id !== game.id ? [{ ...entry, slug: match.slug }] : [];
  });
  if (!shown.length) return null;
  return (
    <section data-testid="games-like" className="mt-12 border-t border-border pt-8">
      <h2 className="font-display text-2xl uppercase">Games like {game.title}</h2>
      <p className="mt-3 max-w-2xl text-sm text-muted-foreground">These games appear on the same best-of lists as {game.title}.</p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((s) => (
          <li key={s.slug}>
            <Link to="/games/$slug" params={{ slug: s.slug }} className="group block h-full rounded-sm neon-frame p-5">
              <p className="font-display text-xl uppercase leading-tight group-hover:text-primary">{s.title}</p>
              <p className="mt-2 text-sm text-muted-foreground">{s.shared > 1 ? `Shares ${s.shared} lists with ${game.title}` : `Also on ${s.list}`}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
