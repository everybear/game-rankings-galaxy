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

export const platformFilters = [
  { value: "pc", label: "PC", pattern: /\bPC\b/i },
  { value: "playstation", label: "PlayStation", pattern: /\b(playstation|ps[345])\b/i },
  { value: "xbox", label: "Xbox", pattern: /\bxbox\b/i },
  { value: "switch", label: "Nintendo Switch", pattern: /\bswitch\b/i },
  { value: "mac", label: "Mac", pattern: /\b(mac|macos)\b/i },
  { value: "linux", label: "Linux", pattern: /\blinux\b/i },
  { value: "mobile", label: "Mobile", pattern: /\b(mobile|iphone|ipad|android|ios)\b/i },
  { value: "browser", label: "Web browser", pattern: /\b(web|browser)\b/i },
] as const;

export const playerFilters = [
  { value: "solo", label: "1 player" },
  { value: "two", label: "2 players" },
  { value: "group", label: "3+ players" },
  { value: "multiplayer", label: "Multiplayer · count varies" },
] as const;

export type TopicFilters = { platform?: string | undefined; genre?: string | undefined; players?: string | undefined };

/** Counts describe the list's editorial focus, not every game's supported maximum. */
export function listPlayers(article: Article): string[] {
  const text = `${article.title} ${article.dek}`;
  const players: string[] = [];
  if (/\b(single[ -]?player|solo|one player|1 player)\b/i.test(text)) players.push("solo");
  if (/\b(two[ -]players?|2[ -]players?|both players|a pair)\b/i.test(text)) players.push("two");
  if (/\b(three|four|five|six|[3-9])[ -]players?\b/i.test(text)) players.push("group");
  if (!players.length && (article.category.toLowerCase().trim() === "co-op" || /\b(co[ -]?op|cooperative|multiplayer)\b/i.test(text))) players.push("multiplayer");
  return players;
}

export function matchesTopicFilters(article: Article, filters: TopicFilters): boolean {
  const platform = platformFilters.find((item) => item.value === filters.platform);
  return (!filters.platform || !!platform && article.entries.some((entry) => platform.pattern.test(entry.platforms)))
    && (!filters.genre || article.category.trim().toLowerCase() === filters.genre.toLowerCase())
    && (!filters.players || listPlayers(article).includes(filters.players));
}

/** Options stay based on the whole hub, so changing a filter never hides the current selection. */
export function topicFilterOptions(lists: readonly Article[]) {
  return {
    platforms: platformFilters.filter((item) => lists.some((article) => matchesTopicFilters(article, { platform: item.value }))),
    genres: [...new Set(lists.map((article) => article.category.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    players: playerFilters.filter((item) => lists.some((article) => listPlayers(article).includes(item.value))),
  };
}