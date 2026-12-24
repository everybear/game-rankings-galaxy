import { describe, expect, it } from "vitest";
import { gamePages, gamesPageSize, shownGamePage } from "@/lib/community";

describe("Discover games pages", () => {
  it("counts the pages a total fills", () => {
    expect(gamePages(0)).toBe(1);
    expect(gamePages(gamesPageSize)).toBe(1);
    expect(gamePages(gamesPageSize + 1)).toBe(2);
    expect(gamePages(35843)).toBe(598);
  });

  it("shows the last page for a page number past the end", () => {
    expect(shownGamePage(600, 35843)).toBe(598);
    expect(shownGamePage(598, 35843)).toBe(598);
    expect(shownGamePage(2, 35843)).toBe(2);
    expect(shownGamePage(0, 35843)).toBe(1);
    expect(shownGamePage(Number.NaN, 35843)).toBe(1);
  });
});
