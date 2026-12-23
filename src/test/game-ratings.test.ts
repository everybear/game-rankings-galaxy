import { describe, expect, it } from "vitest";
import { gameRatingSchema, scoreLabel, tasteLabel } from "@/lib/game-ratings";

describe("member game ratings", () => {
  it("only accepts whole ratings from 1 to 5", () => {
    for (const rating of [0, 6, 2.5]) expect(gameRatingSchema.safeParse({ rating }).success).toBe(false);
    for (const rating of [1, 5]) expect(gameRatingSchema.safeParse({ rating }).success).toBe(true);
  });

  it("keeps a rating private unless the member shares it", () => {
    expect(gameRatingSchema.parse({ rating: 4 }).is_public).toBe(false);
    expect(gameRatingSchema.parse({ rating: 4, is_public: true }).is_public).toBe(true);
  });

  it("makes the comment optional and caps it at 500 characters", () => {
    expect(gameRatingSchema.parse({ rating: 3 }).comment).toBe("");
    expect(gameRatingSchema.safeParse({ rating: 3, comment: "a".repeat(500) }).success).toBe(true);
    expect(gameRatingSchema.safeParse({ rating: 3, comment: "a".repeat(501) }).success).toBe(false);
  });

  it("shows no community score until a rating is shared", () => {
    expect(scoreLabel(null, 0)).toBeNull();
    expect(scoreLabel(4, 1)).toBe("4.0 from 1 shared rating");
    expect(scoreLabel(4.3, 12)).toBe("4.3 from 12 shared ratings");
  });
});

describe("game recommendations", () => {
  it("names the genres behind the picks, most common first", () => {
    const picks = [{ matched: ["RPG", "Co-op"] }, { matched: ["RPG"] }, { matched: ["Co-op", "RPG", "Indie"] }];
    expect(tasteLabel(picks)).toBe("Because you like RPG, Co-op and Indie");
    expect(tasteLabel([{ matched: ["Puzzle"] }])).toBe("Because you like Puzzle");
    expect(tasteLabel([])).toBeNull();
  });
});
