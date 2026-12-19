import type { Article } from "@/lib/articles";

// Limit the new recommendations to the ten long-tail lists requested by the owner.
export const relatedListSlugs = new Set([
  "best-time-loop-games-where-knowledge-changes-the-next-run",
  "best-mouse-only-games-on-pc-for-unhurried-play",
  "best-short-story-games-for-a-weekend-on-pc",
  "best-cozy-games-without-farming-on-pc",
  "best-open-world-games-without-combat-for-peaceful-exploration",
  "best-underwater-exploration-games-on-pc-calm-dives-and-survival",
  "best-short-puzzle-games-on-pc-for-a-focused-weekend",
  "best-turn-based-games-for-low-end-pcs-check-these-specs-first",
  "best-relaxing-city-building-games-without-combat",
  "best-co-op-puzzle-games-for-two-players-on-pc",
]);

const normalize = (value: string) => value.trim().toLowerCase();

/** Prefer shared games, then the same editorial category; never promote drafts or the current list. */
export function relatedLists(article: Article, candidates: readonly Article[]): Article[] {
  const games = new Set(article.entries.map((entry) => normalize(entry.title)));
  return candidates
    .filter((candidate) => candidate.published && candidate.id !== article.id && candidate.slug !== article.slug)
    .map((candidate) => {
      const shared = new Set(candidate.entries.map((entry) => normalize(entry.title)).filter((title) => games.has(title))).size;
      const sameCategory = normalize(candidate.category) === normalize(article.category);
      return { candidate, score: shared * 10 + (sameCategory ? 1 : 0) };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.candidate.slug.localeCompare(b.candidate.slug))
    .slice(0, 3)
    .map(({ candidate }) => candidate);
}