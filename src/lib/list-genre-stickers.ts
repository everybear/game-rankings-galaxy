/** Main list category first, then the genres represented by the most games. */
export function listGenreStickers(main: string, extras: readonly string[], games: readonly { title: string; genre: string; genres?: readonly string[] }[]): string[] {
  const labels = new Map<string, string>();
  const counts = new Map<string, number>();
  const keyOf = (value: string) => value.trim().toLowerCase();
  const usable = (key: string) => !!key && !["pc", "other", "unknown"].includes(key);
  for (const value of [main, ...extras]) {
    const key = keyOf(value);
    if (usable(key) && !labels.has(key)) labels.set(key, value.trim());
  }
  const seen = new Set<string>();
  for (const game of games) {
    const title = keyOf(game.title);
    if (seen.has(title)) continue;
    seen.add(title);
    const gameKeys = new Set<string>();
    for (const value of [...(game.genres ?? []), game.genre]) {
      const key = keyOf(value);
      if (!usable(key) || gameKeys.has(key)) continue;
      gameKeys.add(key);
      if (!labels.has(key)) labels.set(key, value.trim());
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const mainKey = keyOf(main);
  return [...labels.keys()].sort((a, b) => {
    if (a === mainKey) return -1;
    if (b === mainKey) return 1;
    return (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b);
  }).slice(0, 5).map((key) => labels.get(key)!);
}