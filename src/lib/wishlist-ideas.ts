/** How many games the Christmas wishlist offers to tick. */
export const WISHLIST_IDEAS = 12;

/** Trending games first, in their order; when there are too few, topped up with the games on the most lists. No game appears twice. */
export function fillIdeas<T extends { id: string }>(trending: readonly T[], popular: readonly T[], limit: number = WISHLIST_IDEAS): T[] {
  const out: T[] = [];
  for (const game of [...trending, ...popular]) {
    if (out.length >= limit) break;
    if (!out.some((g) => g.id === game.id)) out.push(game);
  }
  return out;
}
