import { canonicalArticleSlug } from "@/lib/article-urls";
import type { RankedGame } from "@/lib/articles";
import { shortGenreLabel } from "@/lib/genre-label";
import { steamAppId } from "@/lib/steam";
import { affiliateStore, entryImage, gameCover, gameImage, gameStore, officialStore } from "@/lib/stores";
import type { PhoneGameData } from "@/lib/api-schemas/phone";

// Pure helpers behind the phone app's operations: they turn stored rows into what the app shows.

export type GameRow = {
  id: string; slug: string; title: string; genre: string; genres?: string[] | null; release_year: number | null; summary: string;
  steam_app_id: number | null; store_url: string | null; image_url: string | null; cover_url?: string | null; platforms?: string[] | null;
};
export const gameColumns = "id, slug, title, genre, genres, release_year, summary, steam_app_id, store_url, image_url, cover_url, platforms";

/** Button text for a store link, without the web's arrow. */
export function storeButton(url: string | null): { label: string | null; affiliate: boolean } {
  if (!url) return { label: null, affiliate: false };
  const name = officialStore(url);
  if (!name) return { label: "Check the price", affiliate: affiliateStore(url) };
  return { label: name === "Official site" ? "Visit official site" : `Get it on ${name}`, affiliate: false };
}

/** Main genre first, placeholders dropped, familiar acronyms, four at most. */
export function genreLabels(genre: string, genres: readonly string[] | null | undefined): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of [genre, ...(genres ?? [])]) {
    const key = value.trim().toLowerCase();
    if (!key || ["pc", "other", "unknown"].includes(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(shortGenreLabel(value.trim()));
  }
  return out.slice(0, 4);
}

export function toPhoneGame(row: GameRow): PhoneGameData {
  const storeUrl = gameStore(row);
  const store = storeButton(storeUrl);
  return {
    id: row.id, slug: row.slug, title: row.title, genres: genreLabels(row.genre, row.genres), releaseYear: row.release_year, summary: row.summary,
    cover: gameCover(row), wide: gameImage(row), storeUrl, storeLabel: store.label, affiliate: store.affiliate, platforms: row.platforms ?? [],
  };
}

/** Search text made safe for a database pattern and filter list: wildcards, commas and brackets never reach it. */
export function searchTerm(raw: string | undefined): string {
  return (raw ?? "").replace(/[%_\\,()"*:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

/** Write-ups carry light formatting markers for the website; the app shows the words without them. */
export function plainText(text: string): string {
  return text
    .replace(/\[([^\]\n]+)\]\((https:\/\/[^\s()]+)\)/g, "$1")
    .replace(/\{[a-z]+:([^{}\n]+)\}/g, "$1")
    .replace(/\*\*(?=\S)([^\n]+?)(?<=\S)\*\*(?!\*)/g, "$1")
    .replace(/__(?=\S)([^\n]+?)(?<=\S)__(?!_)/g, "$1")
    .replace(/\*(?=[^\s*])([^*\n]+?)(?<=\S)\*/g, "$1")
    .replace(/^(?:## |> )/gm, "")
    .replace(/^- /gm, "• ")
    .trim();
}

export function entriesOf(value: unknown): RankedGame[] {
  return Array.isArray(value) ? (value as RankedGame[]).filter((e) => e && typeof e.title === "string") : [];
}

type ListRow = { id: string; slug: string; title: string; dek: string; category: string; byline: string; entries: unknown };
export const listCardColumns = "id, slug, title, dek, category, byline, entries";

export function toListCard(row: ListRow) {
  const entries = entriesOf(row.entries);
  return {
    id: row.id, slug: canonicalArticleSlug(row.slug), title: row.title, dek: plainText(row.dek), category: row.category, byline: row.byline,
    image: entries.map(entryImage).find((src) => src !== null) ?? null, gameCount: entries.length,
  };
}

type EntryGame = { id: string; slug: string; title: string; steam_app_id: number | null };
/** The directory game behind a list entry, matched the way the directory is built: Steam page first, then title. */
export function matchEntryGame<T extends EntryGame>(games: readonly T[], entry: { title: string; store_url?: string }): T | null {
  const app = steamAppId(entry.store_url);
  const title = entry.title.trim().toLowerCase();
  return (app === null ? undefined : games.find((g) => g.steam_app_id === app)) ?? games.find((g) => g.title.trim().toLowerCase() === title) ?? null;
}

/** Where people open the website from the app. Never the address the app calls, which serves no pages. */
export function siteUrl(request: Request): string {
  return (process.env["LOVABLE_SITE_URL"] ?? new URL(request.url).origin).replace(/\/+$/, "");
}
