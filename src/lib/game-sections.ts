import type { RankedGame } from "@/lib/articles";
import { steamAppId } from "@/lib/steam";

type GameRef = { title: string; steam_app_id: number | null };
type ListRef = { slug: string; title: string; article: { entries: RankedGame[] } | null };

const key = (title: string) => title.trim().toLowerCase();

/** Whether a list entry is this catalog game: its Steam page first, then its title, as the catalog itself matches them. */
function isGame(game: GameRef, entry: RankedGame) {
  const app = steamAppId(entry.store_url);
  return (game.steam_app_id !== null && app === game.steam_app_id) || key(entry.title) === key(game.title);
}

export type ListNote = { slug: string; list: string; note: string };

/** What the editors wrote about this game on each best-of list it appears on. Only their own words; lists without a note are left out. */
export function listNotes(game: GameRef, lists: readonly ListRef[], limit = 4): ListNote[] {
  const notes: ListNote[] = [];
  for (const list of lists) {
    const note = list.article?.entries.find((entry) => isGame(game, entry))?.blurb?.trim();
    if (note && !notes.some((n) => n.note === note)) notes.push({ slug: list.slug, list: list.title, note });
  }
  return notes.slice(0, limit);
}

export type SimilarEntry = { title: string; store_url?: string; shared: number; list: string };

/** Games that share best-of lists with this one, the most shared lists first; ties keep the order the lists give them. */
export function similarEntries(game: GameRef, lists: readonly ListRef[], limit = 6): SimilarEntry[] {
  const found = new Map<string, SimilarEntry>();
  for (const list of lists) {
    const seen = new Set<string>();
    for (const entry of list.article?.entries ?? []) {
      const id = key(entry.title);
      if (!id || isGame(game, entry) || seen.has(id)) continue;
      seen.add(id);
      const known = found.get(id);
      if (known) known.shared++;
      else found.set(id, { title: entry.title.trim(), ...(entry.store_url ? { store_url: entry.store_url } : {}), shared: 1, list: list.title });
    }
  }
  return [...found.values()].sort((a, b) => b.shared - a.shared).slice(0, limit);
}
