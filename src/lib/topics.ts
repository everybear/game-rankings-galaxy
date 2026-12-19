import type { Article } from "@/lib/articles";

export const topics = [
  { slug: "cozy-games", title: "Cozy games", kicker: "Take it slow", description: "Find a quieter kind of play: cozy favourites, peaceful exploration and relaxing builders. Start with a broad list, then find your own corner of calm.", category: "cozy", pattern: /\b(cozy|cosy|relaxing|peaceful)\b/i },
  { slug: "puzzle-games", title: "Puzzle games", kicker: "Follow your curiosity", description: "From compact brain teasers to escape rooms and puzzle adventures, these lists help you find your next satisfying solution. Prefer company? Explore puzzles built for two.", category: "puzzle", pattern: /\b(puzzles?|escape rooms?|brain teasers?|logic)\b/i },
  { slug: "co-op-games", title: "Co-op games", kicker: "Better together", description: "Find games to tackle together, from two-player puzzles to shared adventures. Browse the lists, then check each game's player and platform details before planning your next session.", category: "co-op", pattern: /\b(co[\s-]?op|cooperative)\b/i },
  { slug: "rpg-story-games", title: "RPGs & story", kicker: "Stay for the story", description: "Discover role-playing adventures and story-led games. Find your next character, world or difficult decision.", category: "rpg", categories: ["action rpg", "story", "adventure"], pattern: /\b(rpg|role[ -]playing|story|narrative)\b/i },
  { slug: "horror-survival-games", title: "Horror & survival", kicker: "Keep the lights on", description: "Explore frightening games and survival challenges. Pick your next tense night, from eerie mysteries to hostile worlds.", category: "horror", categories: ["survival"], pattern: /\b(horror|survival|scary|zombie)\b/i },
  { slug: "strategy-building-games", title: "Strategy & builders", kicker: "Make a plan", description: "Find strategy games, management sims and city builders. Plan your next campaign or build something worth defending.", category: "strategy", categories: ["simulation"], pattern: /\b(strategy|management|city[ -]build|building|builder|tycoon)\b/i },
  { slug: "action-roguelike-games", title: "Action & roguelikes", kicker: "One more run", description: "Browse action games and roguelike recommendations. Find fast fights, fresh runs and challenges worth another attempt.", category: "action", categories: ["action rpg", "roguelike", "soulslike", "shooter", "fighting"], pattern: /\b(action|roguelike|roguelite|soulslike|shooter|fighting)\b/i },
] as const;

export type Topic = { slug: string; title: string; kicker: string; description: string; category: string; categories?: readonly string[]; pattern?: RegExp };
const normalizeCategory = (category: string) => category.trim().toLowerCase();

/** Derived from published lists, so every category gets a hub without a maintained whitelist. */
export function genreTopics(articles: readonly Pick<Article, "category" | "published">[]): Topic[] {
  const categories = new Map<string, string>();
  for (const article of articles) {
    const key = normalizeCategory(article.category);
    if (article.published && key) categories.set(key, categories.get(key) ?? article.category.trim());
  }
  return [...categories].sort(([a], [b]) => a.localeCompare(b)).map(([key, title]) => ({
    slug: `genre-${encodeURIComponent(key)}`, title, kicker: "Browse by genre & category", category: key,
    description: `Discover ${title} game lists and recommendations from gameode. Narrow your choices by platform or player count and find your next game.`,
  }));
}
export const findTopic = (slug: string, articles: readonly Pick<Article, "category" | "published">[] = []): Topic | undefined => topics.find((topic) => topic.slug === slug) ?? genreTopics(articles).find((topic) => topic.slug === slug);

// Editorial neighbours complement shared games; never fill gaps with unrelated categories.
const genreFamilies = [
  ["rpg", "action rpg", "jrpg", "adventure", "story", "open world", "soulslike"],
  ["action", "action rpg", "stealth action", "stealth", "shooter", "fighting", "soulslike", "roguelike", "roguelite"],
  ["horror", "survival", "survival horror", "stealth"],
  ["strategy", "simulation", "management", "city builder", "city building", "tactics", "turn-based"],
  ["cozy", "puzzle", "simulation", "exploration", "adventure"],
  ["co-op", "multiplayer", "party", "mmo", "mmorpg"],
  ["racing", "sports", "simulation"],
  ["platformer", "metroidvania", "action", "adventure"],
] as const;

/** Only published genre hubs, with unique shared games and unfiltered list counts. */
export function relatedGenres(topic: Topic, articles: readonly Article[]) {
  const sourceCategory = normalizeCategory(topic.category);
  const games = new Set(topicLists(topic, articles).flatMap((article) => article.entries.map((entry) => entry.title.trim().toLowerCase())).filter(Boolean));
  const families = genreFamilies.filter((family) => family.some((category) => category === sourceCategory));
  return genreTopics(articles).filter((candidate) => candidate.category !== sourceCategory).map((candidate) => {
    const lists = topicLists(candidate, articles);
    const shared = new Set(lists.flatMap((article) => article.entries.map((entry) => entry.title.trim().toLowerCase())).filter((title) => title && games.has(title))).size;
    const neighbour = families.some((family) => family.some((category) => category === candidate.category));
    return { ...candidate, count: lists.length, score: shared * 10 + (neighbour ? 5 : 0) };
  }).filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug))
    .slice(0, 5);
}

/** Shared by the visible results and submitted-search measurement. */
export function matchesList(article: Article, query = "", genre = ""): boolean {
  return article.published && (!genre || normalizeCategory(article.category) === normalizeCategory(genre))
    && `${article.title} ${article.category} ${article.entries.map((entry) => entry.title).join(" ")}`.toLowerCase().includes(query.trim().toLowerCase());
}

/** Use editorial themes, not incidental game names or blurbs; a list may belong to multiple hubs. */
export function topicLists(topic: Topic, articles: readonly Article[]): Article[] {
  return articles.filter((article) => article.published && (
    normalizeCategory(article.category) === topic.category || topic.categories?.includes(normalizeCategory(article.category)) || topic.pattern?.test(article.title)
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