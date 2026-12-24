import type { Article } from "@/lib/articles";

export const topics = [
  { slug: "cozy-games", title: "Cozy games", kicker: "Take it slow", description: "Find a quieter kind of play: cozy favorites, peaceful exploration and relaxing builders. Start with a broad list, then find your own corner of calm.", category: "cozy", pattern: /\b(cozy|cozy|relaxing|peaceful)\b/i },
  { slug: "puzzle-games", title: "Puzzle games", kicker: "Follow your curiosity", description: "From compact brain teasers to escape rooms and puzzle adventures, these lists help you find your next satisfying solution. Prefer company? Explore puzzles built for two.", category: "puzzle", pattern: /\b(puzzles?|escape rooms?|brain teasers?|logic)\b/i },
  { slug: "co-op-games", title: "Co-op games", kicker: "Better together", description: "Find games to tackle together, from two-player puzzles to shared adventures. Browse the lists, then check each game's player and platform details before planning your next session.", category: "co-op", pattern: /\b(co[\s-]?op|cooperative)\b/i },
  { slug: "rpg-story-games", title: "RPGs & story", kicker: "Stay for the story", description: "Discover role-playing adventures and story-led games. Find your next character, world or difficult decision.", category: "rpg", categories: ["action rpg", "story", "adventure"], pattern: /\b(rpg|role[ -]playing|story|narrative)\b/i },
  { slug: "horror-survival-games", title: "Horror & survival", kicker: "Keep the lights on", description: "Explore frightening games and survival challenges. Pick your next tense night, from eerie mysteries to hostile worlds.", category: "horror", categories: ["survival"], pattern: /\b(horror|survival|scary|zombie)\b/i },
  { slug: "strategy-building-games", title: "Strategy & builders", kicker: "Make a plan", description: "Find strategy games, management sims and city builders. Plan your next campaign or build something worth defending.", category: "strategy", categories: ["simulation"], pattern: /\b(strategy|management|city[ -]build|building|builder|tycoon)\b/i },
  { slug: "action-roguelike-games", title: "Action & roguelikes", kicker: "One more run", description: "Browse action games and roguelike recommendations. Find fast fights, fresh runs and challenges worth another attempt.", category: "action", categories: ["action rpg", "roguelike", "soulslike", "shooter", "fighting"], pattern: /\b(action|roguelike|roguelite|soulslike|shooter|fighting)\b/i },
  { slug: "winter-games", title: "Winter games", kicker: "Santa's winter picks", description: "Snowy adventures, holiday chaos and games for long winter nights. Explore our winter and Christmas lists, from cozy escapes to frozen survival challenges.", category: "winter", pattern: /\b(winter|winters|christmas|holidays?|snowy|snow|snowboarding|skiing|frozen|festive)\b/i },
] as const;

export type Topic = { slug: string; title: string; kicker: string; description: string; category: string; categories?: readonly string[]; pattern?: RegExp };
const normalizeCategory = (category: string) => category.trim().toLowerCase();

/** Every genre a list belongs to, lowercased: its main category first, then the extra genres its writers chose. */
export function listGenres(article: Pick<Article, "category" | "genres">): string[] {
  return [...new Set([article.category, ...(article.genres ?? [])].map(normalizeCategory).filter(Boolean))];
}

/** Reads the genre filter from a URL, which holds one genre (older links) or several. */
export function genreList(value: string | readonly string[] | undefined): string[] {
  return [...new Set((typeof value === "string" ? [value] : value ?? []).map(normalizeCategory).filter(Boolean))];
}

/** A genre hub's address: words joined by hyphens, so it never needs percent-encoding for spaces. */
export const genreSlug = (category: string) => `genre-${encodeURIComponent(normalizeCategory(category).replace(/\s+/g, "-"))}`;

/**
 * The one address a hub is served at. Genre hubs used to keep spaces percent-encoded ("genre-action%20rpg"),
 * which search engines saw double-encoded; those older addresses map to the hyphenated one.
 */
export function canonicalTopicSlug(slug: string): string {
  if (!slug.startsWith("genre-")) return slug;
  let name = slug.slice("genre-".length);
  for (let i = 0; i < 2 && /%[0-9a-f]{2}/i.test(name); i++) {
    try { name = decodeURIComponent(name); } catch { break; }
  }
  return genreSlug(name);
}

/** Derived from published lists, so every genre gets a hub without a maintained whitelist. */
export function genreTopics(articles: readonly Pick<Article, "category" | "genres" | "published">[]): Topic[] {
  const categories = new Map<string, string>();
  for (const article of articles) {
    if (!article.published) continue;
    for (const name of [article.category, ...(article.genres ?? [])]) {
      const key = normalizeCategory(name);
      if (key) categories.set(key, categories.get(key) ?? name.trim());
    }
  }
  return [...categories].sort(([a], [b]) => a.localeCompare(b)).map(([key, title]) => ({
    slug: genreSlug(key), title, kicker: "Browse by genre & category", category: key,
    description: `Discover ${title} game lists and recommendations from gameode. Narrow your choices by platform or player count and find your next game.`,
  }));
}
/** Finds a hub by its address, including the older spellings that `canonicalTopicSlug` cleans up. */
export function findTopic(slug: string, articles: readonly Pick<Article, "category" | "genres" | "published">[] = []): Topic | undefined {
  const wanted = canonicalTopicSlug(slug);
  return topics.find((topic) => topic.slug === wanted) ?? genreTopics(articles).find((topic) => topic.slug === wanted);
}

// Editorial neighbors complement shared games; never fill gaps with unrelated categories.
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
    const neighbor = families.some((family) => family.some((category) => category === candidate.category));
    return { ...candidate, count: lists.length, score: shared * 10 + (neighbor ? 5 : 0) };
  }).filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug))
    .slice(0, 5);
}

/**
 * Shared by the visible results and submitted-search measurement. With several genres, `matchAll`
 * keeps only lists that carry every one of them; otherwise any one is enough.
 */
export function matchesList(article: Article, query = "", genre: string | readonly string[] = "", matchAll = true): boolean {
  const wanted = genreList(genre);
  const own = listGenres(article);
  return article.published && (!wanted.length || (matchAll ? wanted.every((item) => own.includes(item)) : wanted.some((item) => own.includes(item))))
    && `${article.title} ${article.category} ${(article.genres ?? []).join(" ")} ${article.entries.map((entry) => entry.title).join(" ")}`.toLowerCase().includes(query.trim().toLowerCase());
}

// Spellings writers use in titles for genres that are stored one way.
const genreSpellings: readonly (readonly [RegExp, string])[] = [
  [/\bco[\s-]?op(erative)?\b/g, "co-op"], [/\bsci[\s-]?fi\b|\bscience fiction\b/g, "sci-fi"], [/\brole[\s-]playing\b/g, "rpg"],
  [/\brogue[\s-]?li[kt]e/g, "roguelike"], [/\bsouls[\s-]?like/g, "soulslike"], [/\bopen[\s-]world\b/g, "open world"],
];

/**
 * Genres named in a list's title that it does not carry yet, for the editor to offer and never apply.
 * The game named in "Games like X" says nothing about genre, so that part of the title is left out.
 */
export function suggestGenres(title: string, known: readonly string[], taken: readonly string[] = []): string[] {
  let text = title.toLowerCase();
  for (const [spelling, genre] of genreSpellings) text = text.replace(spelling, genre);
  text = text.replace(/\bgames? like\b.*$/, "");
  const skip = new Set(["general", ...taken.map(normalizeCategory)]);
  return known.filter((genre) => {
    const key = normalizeCategory(genre);
    if (!key || skip.has(key)) return false;
    skip.add(key);
    return new RegExp(`(^|[^a-z0-9])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?([^a-z0-9]|$)`).test(text);
  }).slice(0, 4);
}

/** Use editorial genres, not incidental game names or blurbs; a list may belong to multiple hubs. */
export function topicLists(topic: Topic, articles: readonly Article[]): Article[] {
  return articles.filter((article) => article.published && (
    listGenres(article).some((genre) => genre === topic.category || topic.categories?.includes(genre)) || topic.pattern?.test(article.title)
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
    && (!filters.genre || listGenres(article).includes(normalizeCategory(filters.genre)))
    && (!filters.players || listPlayers(article).includes(filters.players));
}

/** Options stay based on the whole hub, so changing a filter never hides the current selection. */
export function topicFilterOptions(lists: readonly Article[]) {
  return {
    platforms: platformFilters.filter((item) => lists.some((article) => matchesTopicFilters(article, { platform: item.value }))),
    genres: genreTopics(lists).map((genre) => genre.title).sort((a, b) => a.localeCompare(b)),
    players: playerFilters.filter((item) => lists.some((article) => listPlayers(article).includes(item.value))),
  };
}