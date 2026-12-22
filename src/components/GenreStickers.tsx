import { useQuery } from "@tanstack/react-query";
import type { Article } from "@/lib/articles";
import { entryGame, entryGamesQuery } from "@/lib/community";
import { listGenreStickers } from "@/lib/list-genre-stickers";
import { shortGenreLabel } from "@/lib/genre-label";

const colors = [
  "genre-sticker-lime",
  "genre-sticker-pink",
  "genre-sticker-blue",
  "genre-sticker-purple",
  "genre-sticker-paper",
] as const;

export function GenreStickers({ genres, overlay = false, compact = false, small = false }: { genres: readonly string[]; overlay?: boolean; compact?: boolean; small?: boolean }) {
  if (!genres.length) return null;
  return (
    <ul aria-label={compact ? "Game genres" : "List genres"} className={`genre-stickers ${compact ? "genre-stickers-compact" : ""} ${small ? "genre-stickers-small" : ""} flex flex-wrap items-center gap-x-2 gap-y-3 ${overlay ? "absolute inset-x-3 bottom-4 z-10 sm:inset-x-4 sm:bottom-5" : "py-2"}`}>
      {genres.slice(0, compact ? 3 : 4).map((genre, index) => (
        <li key={genre.toLowerCase()} title={genre} aria-label={genre} className={`genre-sticker ${colors[index]}`}>
          <span>{shortGenreLabel(genre)}</span>
        </li>
      ))}
    </ul>
  );
}

export function ArticleGenreStickers({ article, overlay = false, small = false }: { article: Article; overlay?: boolean; small?: boolean }) {
  const { data: games } = useQuery(entryGamesQuery(article.id, article.entries));
  const represented = article.entries.flatMap((entry) => {
    const game = entryGame(games ?? [], entry);
    return game ? [game] : [];
  });
  return <GenreStickers genres={listGenreStickers(article.category, article.genres ?? [], represented)} overlay={overlay} small={small} />;
}