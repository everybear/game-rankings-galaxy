export type ReaderScore = { title: string; average: number; votes: number };

export type RankedEntry<T> = {
  game: T;
  /** Position in the editors' original order, starting at 1. */
  editorRank: number;
  /** Position after reader votes, starting at 1. */
  rank: number;
  score: ReaderScore | undefined;
  /** True once the game has enough ratings for readers to have moved it. */
  counted: boolean;
};

/** A game stays where the editors put it until this many readers have rated it. */
export const RATINGS_NEEDED_TO_MOVE = 3;

// Every game starts from the editors' placing: the top pick counts as a 4.0, the last as a 3.0,
// each backed by five imaginary ratings. Real ratings then pull a game up or down gradually.
const TOP_START = 4;
const BOTTOM_START = 3;
const START_WEIGHT = 5;

function startingScore(index: number, total: number): number {
  if (total <= 1) return TOP_START;
  return TOP_START - ((TOP_START - BOTTOM_START) * index) / (total - 1);
}

function hasEnoughRatings(score: ReaderScore | undefined): score is ReaderScore {
  return !!score && score.votes >= RATINGS_NEEDED_TO_MOVE;
}

/** Reorders a list by reader votes; games without enough ratings keep the editors' order. */
export function rankByReaders<T extends { title: string }>(entries: readonly T[], scores: readonly ReaderScore[]): RankedEntry<T>[] {
  const byTitle = new Map(scores.map((s) => [s.title, s]));
  return entries
    .map((game, index) => {
      const score = byTitle.get(game.title);
      const start = startingScore(index, entries.length);
      const counted = hasEnoughRatings(score);
      const weight = counted ? (start * START_WEIGHT + score.average * score.votes) / (START_WEIGHT + score.votes) : start;
      return { game, editorRank: index + 1, score, counted, weight };
    })
    .sort((a, b) => b.weight - a.weight || a.editorRank - b.editorRank)
    .map(({ weight: _weight, ...entry }, index) => ({ ...entry, rank: index + 1 }));
}

/** Keeps the editors' order, still attaching each game's reader score. */
export function inEditorsOrder<T extends { title: string }>(entries: readonly T[], scores: readonly ReaderScore[]): RankedEntry<T>[] {
  const byTitle = new Map(scores.map((s) => [s.title, s]));
  return entries.map((game, index) => ({ game, editorRank: index + 1, rank: index + 1, score: byTitle.get(game.title), counted: false }));
}
