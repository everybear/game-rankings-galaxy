import type { Article } from "@/lib/articles";

/**
 * Lists the owner keeps out of the home page spotlight. They stay published,
 * searchable and on /editorial; they are only skipped in "Latest Lists".
 */
export const quietOnHome: ReadonlySet<string> = new Set([
  "best-christmas-video-games",
  "best-games-to-play-at-christmas",
  "best-christmas-horror-games",
  "best-christmas-games-on-steam",
  "best-games-with-christmas-events",
  "best-indie-games",
  "best-retro-games",
  "best-card-games",
  "best-crossplay-games",
  "best-low-end-pc-games",
  "games-like-hogwarts-legacy",
  "games-like-the-witcher-3",
  "games-like-repo",
  "best-fallout-games",
  "games-like-split-fiction",
  "games-like-roblox",
  "games-like-dispatch",
]);

/** The weird Christmas lists the owner pinned to their own home page row. */
export const christmasPicks: readonly string[] = [
  "best-games-for-people-who-secretly-root-for-the-grinch",
  "best-games-where-santa-is-having-a-terrible-year",
  "best-games-to-hide-in-while-your-relatives-argue-at-christmas-dinner",
  "best-games-for-people-who-wrap-presents-badly",
  "best-games-to-play-when-you-are-too-full-of-christmas-dinner-to-move",
  "best-games-for-people-who-regift-everything",
  "best-games-to-play-while-assembling-a-toy-with-no-instructions",
  "best-games-for-surviving-the-office-christmas-party",
  "best-games-for-people-who-peek-at-their-presents-early",
];

/**
 * The pinned Christmas row: every pinned list that is published, however many newer lists exist.
 * It keeps the order it is given, which is most recently published first.
 */
export const christmasRow = <T extends Pick<Article, "slug">>(articles: readonly T[]): T[] =>
  articles.filter((article) => christmasPicks.includes(article.slug));

/**
 * "Latest Lists". While the Christmas row is showing, its lists are left
 * out here so no list appears twice; the rest of the year they rank by date.
 */
export const homeLists = <T extends Pick<Article, "slug">>(articles: readonly T[], count = 6, pinned = false): T[] =>
  articles
    .filter((article) => !quietOnHome.has(article.slug) && !(pinned && christmasPicks.includes(article.slug)))
    .slice(0, count);
