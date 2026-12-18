export type ReaderScore = { title: string; average: number; votes: number };

export type RankedEntry<T> = {
  game: T;
  /** Position in the editors' original order, starting at 1. */
  editorRank: number;
  /** Position after reader votes, starting at 1. */
  rank: number;
  score: ReaderScore | undefined;
};

// A game with no votes counts as a neutral 3 out of 5, and every game starts with two such
// neutral votes, so one early vote nudges a game without letting it leap over well-rated ones.
const NEUTRAL = 3;
const NEUTRAL_VOTES = 2;

export function readerWeight(score: ReaderScore | undefined): number {
  if (!score || score.votes <= 0) return NEUTRAL;
  return (NEUTRAL * NEUTRAL_VOTES + score.average * score.votes) / (NEUTRAL_VOTES + score.votes);
}

/** Reorders a list by reader votes; games that tie keep the editors' order. */
export function rankByReaders<T extends { title: string }>(entries: readonly T[], scores: readonly ReaderScore[]): RankedEntry<T>[] {
  const byTitle = new Map(scores.map((s) => [s.title, s]));
  return entries
    .map((game, index) => ({ game, editorRank: index + 1, score: byTitle.get(game.title) }))
    .sort((a, b) => readerWeight(b.score) - readerWeight(a.score) || a.editorRank - b.editorRank)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

/** Keeps the editors' order, still attaching each game's reader score. */
export function inEditorsOrder<T extends { title: string }>(entries: readonly T[], scores: readonly ReaderScore[]): RankedEntry<T>[] {
  const byTitle = new Map(scores.map((s) => [s.title, s]));
  return entries.map((game, index) => ({ game, editorRank: index + 1, rank: index + 1, score: byTitle.get(game.title) }));
}
