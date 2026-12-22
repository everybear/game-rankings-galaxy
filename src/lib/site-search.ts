import type { Article } from "@/lib/articles";
import { matchesList } from "@/lib/topics";

/** Searches published lists by their titles, genres and included games. */
export function searchArticles(articles: readonly Article[], query: string): Article[] {
  const term = query.trim();
  if (!term) return [];
  return articles.filter((article) => matchesList(article, term));
}
