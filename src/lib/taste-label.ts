/** "Because you like RPG and Co-op": names at most three of the genres behind the picks. */
export function tasteLabel(games: { matched: string[] }[]): string | null {
  const counts = new Map<string, number>();
  for (const game of games) for (const genre of game.matched) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([genre]) => genre);
  if (!top.length) return null;
  const last = top.pop();
  return `Because you like ${top.length ? `${top.join(", ")} and ${last}` : last}`;
}
