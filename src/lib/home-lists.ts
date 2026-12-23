import type { Article } from "@/lib/articles";

/**
 * Lists the owner keeps out of the home page spotlight. They stay published,
 * searchable and on /editorial; they are only skipped in "The latest lists".
 */
export const quietOnHome: ReadonlySet<string> = new Set([
  "best-christmas-video-games",
  "best-games-to-play-at-christmas",
  "best-christmas-horror-games",
  "best-christmas-games-on-steam",
  "best-games-with-christmas-events",
]);

export const homeLists = <T extends Pick<Article, "slug">>(articles: readonly T[], count = 6): T[] =>
  articles.filter((article) => !quietOnHome.has(article.slug)).slice(0, count);
