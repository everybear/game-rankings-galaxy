/** Genres and gameplay styles, excluding store features, price labels and platforms. */
const styles = new Set([
  "action", "adventure", "rpg", "strategy", "simulation", "casual", "indie", "sports", "racing",
  "puzzle", "platformer", "shooter", "fps", "third-person shooter", "roguelike", "roguelite",
  "action roguelike", "action rpg", "jrpg", "crpg", "arpg", "mmorpg", "souls-like", "metroidvania",
  "survival", "survival horror", "horror", "psychological horror", "stealth", "fighting", "beat 'em up",
  "hack and slash", "open world", "open world survival craft", "sandbox", "building", "crafting",
  "city builder", "colony sim", "management", "automation", "base-building", "tower defense",
  "turn-based", "turn-based strategy", "turn-based tactics", "tactical", "tactical rpg", "rts", "real time tactics",
  "grand strategy", "4x", "card game", "card battler", "deckbuilding", "roguelike deckbuilder",
  "board game", "rhythm", "music", "visual novel", "interactive fiction", "story rich", "choices matter",
  "point & click", "walking simulator", "hidden object", "detective", "mystery", "exploration",
  "dungeon crawler", "dungeon clearing", "loot", "looter shooter", "bullet hell", "shoot 'em up",
  "twin stick shooter", "arena shooter", "hero shooter", "battle royale", "moba", "precision platformer",
  "2d platformer", "3d platformer", "puzzle platformer", "physics", "sokoban", "logic", "word game",
  "party game", "party", "social deduction", "life sim", "farming sim", "immersive sim", "dating sim",
  "fishing", "hunting", "golf", "football (soccer)", "basketball", "cycling", "skateboarding",
  "space sim", "flight", "driving", "combat racing", "combat", "vehicular combat", "cinematic",
  "cozy", "relaxing", "arcade", "collectathon", "time management", "resource management",
]);

export function gameGenreLabels(game: { genre: string; genres?: readonly string[] }): string[] {
  const seen = new Set<string>();
  return [...(game.genres ?? []), game.genre].filter((value) => {
    const key = value.trim().toLowerCase();
    if (!key || ["pc", "general", "unknown", "other"].includes(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 5);
}

export function steamGenreRows(payload: unknown, asked: readonly number[], tags: ReadonlyMap<number, string>): { a: number; genres: string[] }[] | null {
  if (!payload || typeof payload !== "object" || !("response" in payload)) return null;
  const response = payload.response;
  if (!response || typeof response !== "object" || !("store_items" in response) || !Array.isArray(response.store_items)) return null;
  const found = new Map<number, string[]>();
  for (const item of response.store_items as { appid?: number; success?: number; tagids?: number[] }[]) {
    if (!item || typeof item !== "object" || item.success !== 1 || !item.appid || !asked.includes(item.appid)) continue;
    const names = (item.tagids ?? []).flatMap((id) => {
      const name = tags.get(id);
      return name && styles.has(name.toLowerCase()) ? [name] : [];
    });
    found.set(item.appid, [...new Set(names)].slice(0, 5));
  }
  return asked.map((a) => ({ a, genres: found.get(a) ?? [] }));
}