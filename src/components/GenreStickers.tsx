import { useQuery } from "@tanstack/react-query";
import type { Article } from "@/lib/articles";
import { entryGame, entryGamesQuery } from "@/lib/community";
import { listGenreStickers } from "@/lib/list-genre-stickers";

const colors = [
  "genre-sticker-lime",
  "genre-sticker-pink",
  "genre-sticker-blue",
  "genre-sticker-purple",
  "genre-sticker-paper",
] as const;

export function GenreStickers({ genres, overlay = false }: { genres: readonly string[]; overlay?: boolean }) {
  if (!genres.length) return null;
  return (
    <ul aria-label="List genres" className={`genre-stickers flex flex-wrap items-center gap-x-1 gap-y-2 ${overlay ? "absolute inset-x-3 bottom-3 z-10 sm:inset-x-4 sm:bottom-4" : "py-2"}`}>
      {genres.slice(0, 5).map((genre, index) => (
        <li key={genre.toLowerCase()} className={`genre-sticker ${colors[index]}`}>
          <span>{genre}</span>
        </li>
      ))}
    </ul>
  );
}

export function ArticleGenreStickers({ article, overlay = false }: { article: Article; overlay?: boolean }) {
  const { data: games } = useQuery(entryGamesQuery(article.id, article.entries));
  const represented = article.entries.flatMap((entry) => {
    const game = entryGame(games ?? [], entry);
    return game ? [game] : [];
  });
  return <GenreStickers genres={listGenreStickers(article.category, article.genres ?? [], represented)} overlay={overlay} />;
}