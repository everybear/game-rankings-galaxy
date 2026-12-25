import { playModes } from "@/lib/play-tags";

const site = "https://gameode.net";

/** A head() script entry carrying search-result details. "<" is escaped so text can never close the script tag. */
export function jsonLd(data: Record<string, unknown>) {
  return { type: "application/ld+json", children: JSON.stringify(data).replace(/</g, "\\u003c") };
}

/** A best-of list as an ordered list of games, each pointing at its own game page when it has one. */
export function listData(list: { slug: string; title: string; dek: string }, games: readonly { title: string; slug: string | null }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: list.title,
    description: list.dek,
    url: `${site}/articles/${list.slug}`,
    numberOfItems: games.length,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    itemListElement: games.map((game, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: game.title,
      ...(game.slug ? { url: `${site}/games/${game.slug}` } : {}),
    })),
  };
}

/** A game page's details. Only what we hold as fact: no rating is claimed here. */
export function gameData(game: { slug: string; title: string; summary: string; genres: readonly string[]; platforms: readonly string[]; play_tags?: readonly string[] | null; release_year?: number | null }, image: string | null) {
  const modes = playModes(game.play_tags);
  return {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: game.title,
    url: `${site}/games/${game.slug}`,
    ...(game.summary ? { description: game.summary } : {}),
    ...(image ? { image } : {}),
    ...(game.genres.length ? { genre: [...game.genres] } : {}),
    ...(game.platforms.length ? { gamePlatform: [...game.platforms] } : {}),
    ...(modes.length ? { playMode: modes } : {}),
    ...(game.release_year ? { datePublished: String(game.release_year) } : {}),
  };
}
