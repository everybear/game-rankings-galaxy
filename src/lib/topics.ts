import type { Article } from "@/lib/articles";

export const topics = [
  { slug: "cozy-games", title: "Cozy games", kicker: "Take it slow", description: "Find a quieter kind of play: cozy favourites, peaceful exploration and relaxing builders. Start with a broad list, then find your own corner of calm.", category: "cozy", pattern: /\b(cozy|cosy|relaxing|peaceful)\b/i },
  { slug: "puzzle-games", title: "Puzzle games", kicker: "Follow your curiosity", description: "From compact brain teasers to escape rooms and puzzle adventures, these lists help you find your next satisfying solution. Prefer company? Explore puzzles built for two.", category: "puzzle", pattern: /\b(puzzles?|escape rooms?|brain teasers?|logic)\b/i },
  { slug: "co-op-games", title: "Co-op games", kicker: "Better together", description: "Find games to tackle together, from two-player puzzles to shared adventures. Browse the lists, then check each game's player and platform details before planning your next session.", category: "co-op", pattern: /\b(co[\s-]?op|cooperative)\b/i },
] as const;

export type Topic = (typeof topics)[number];
export const findTopic = (slug: string) => topics.find((topic) => topic.slug === slug);

/** Use editorial themes, not incidental game names or blurbs; a list may belong to multiple hubs. */
export function topicLists(topic: Topic, articles: readonly Article[]): Article[] {
  return articles.filter((article) => article.published && (
    article.category.trim().toLowerCase() === topic.category || topic.pattern.test(article.title)
  )).sort((a, b) => a.title.localeCompare(b.title) || a.slug.localeCompare(b.slug));
}