import { describe, expect, it } from "vitest";
import { readerScoreLabel, starsSchema, starWord } from "@/lib/list-ratings";

describe("rating a list or a game on it", () => {
  it("takes whole stars from 1 to 5 only", () => {
    for (const ok of [1, 2, 3, 4, 5]) expect(starsSchema.safeParse(ok).success).toBe(true);
    for (const bad of [0, 6, 2.5, -1, "4"]) expect(starsSchema.safeParse(bad).success).toBe(false);
  });

  it("shows the average and how many readers rated, or nothing while nobody has", () => {
    expect(readerScoreLabel(4.25, 12)).toBe("4.3 / 5 from 12 readers");
    expect(readerScoreLabel(5, 1)).toBe("5.0 / 5 from 1 reader");
    expect(readerScoreLabel(null, 0)).toBeNull();
  });

  it("names every star rating", () => {
    expect([1, 2, 3, 4, 5].map(starWord)).toEqual(["Skip it", "It's okay", "Good", "Great", "Loved it"]);
    expect(starWord(0)).toBe("");
  });
});
