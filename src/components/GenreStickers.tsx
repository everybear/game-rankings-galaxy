import { useQuery } from "@tanstack/react-query";
import type { Article } from "@/lib/articles";
import { entryGame, entryGamesQuery } from "@/lib/community";
import { listGenreStickers } from "@/lib/list-genre-stickers";

const colors = [
  "bg-primary text-primary-foreground -rotate-2",
  "bg-secondary text-secondary-foreground rotate-2",
  "bg-accent text-accent-foreground -rotate-1",
  "bg-foreground text-background rotate-1",
  "bg-muted text-foreground -rotate-2",
] as const;

export function GenreStickers({ genres }: { genres: readonly string[] }) {
  if (!genres.length) return null;
  return (
    <ul aria-label="List genres" className="flex flex-wrap items-center gap-x-2 gap-y-3 py-1">
      {genres.slice(0, 5).map((genre, index) => (
        <li key={genre.toLowerCase()} className={`rounded-md border-2 border-background px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider shadow-[2px_3px_0_var(--border)] ${colors[index]}`}>
          {genre}
        </li>
      ))}
    </ul>
  );
}

export function ArticleGenreStickers({ article }: { article: Article }) {
  const { data: games } = useQuery(entryGamesQuery(article.id, article.entries));
  const represented = article.entries.flatMap((entry) => {
    const game = entryGame(games ?? [], entry);
    return game ? [game] : [];
  });
  return <GenreStickers genres={listGenreStickers(article.category, article.genres ?? [], represented)} />;
}