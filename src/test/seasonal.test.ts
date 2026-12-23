import { describe, expect, it } from "vitest";
import { isChristmasHatSeason, isSnowSeason, isSantaSeason, isWishlist, isWishlistSeason } from "@/lib/seasonal";

describe("Christmas wishlist elements run November 25 to December 27 every year", () => {
  it("starts November 25, includes December 27 and is gone on December 28", () => {
    for (const year of [2026, 2027]) {
      expect(isWishlistSeason(new Date(year, 10, 24, 23, 59))).toBe(false);
      for (let day = 25; day <= 30; day++) expect(isWishlistSeason(new Date(year, 10, day))).toBe(true);
      for (let day = 1; day <= 27; day++) expect(isWishlistSeason(new Date(year, 11, day))).toBe(true);
      expect(isWishlistSeason(new Date(year, 11, 27, 23, 59))).toBe(true);
      expect(isWishlistSeason(new Date(year, 11, 28))).toBe(false);
      for (let month = 0; month < 10; month++) expect(isWishlistSeason(new Date(year, month, 26))).toBe(false);
    }
  });
  it("recognizes an existing wishlist by its name, whatever the capitals or spaces", () => {
    expect(isWishlist("  my christmas GAME wishlist ")).toBe(true);
    expect(isWishlist("My backlog")).toBe(false);
  });
});

describe("Santa visits December 20–27 inclusive every year", () => {
  it("includes the whole window and excludes its neighboring dates across years", () => {
    for (const year of [2026, 2027, 2028]) {
      expect(isSantaSeason(new Date(year, 11, 19, 23, 59))).toBe(false);
      for (let day = 20; day <= 27; day++) expect(isSantaSeason(new Date(year, 11, day))).toBe(true);
      expect(isSantaSeason(new Date(year, 11, 27, 23, 59))).toBe(true);
      expect(isSantaSeason(new Date(year, 11, 28))).toBe(false);
      for (let month = 0; month < 11; month++) expect(isSantaSeason(new Date(year, month, 22))).toBe(false);
    }
  });
});

describe("seasonal snow schedule (Dec–Feb every year)", () => {
  it("enables snow in December, January, and February", () => {
    expect(isSnowSeason(new Date(2026, 11, 1))).toBe(true);
    expect(isSnowSeason(new Date(2026, 11, 25))).toBe(true);
    expect(isSnowSeason(new Date(2027, 0, 15))).toBe(true);
    expect(isSnowSeason(new Date(2027, 1, 28))).toBe(true);
  });

  it("turns off snow from March through November", () => {
    for (let month = 2; month <= 10; month++) {
      expect(isSnowSeason(new Date(2026, month, 15))).toBe(false);
    }
  });
});

describe("Christmas hat schedule (all of December every year)", () => {
  it("shows the hat all of December across years", () => {
    expect(isChristmasHatSeason(new Date(2026, 11, 1))).toBe(true);
    expect(isChristmasHatSeason(new Date(2026, 11, 21))).toBe(true);
    expect(isChristmasHatSeason(new Date(2026, 11, 31))).toBe(true);
    expect(isChristmasHatSeason(new Date(2027, 11, 15))).toBe(true);
  });

  it("hides the hat from January through November", () => {
    for (let month = 0; month <= 10; month++) {
      expect(isChristmasHatSeason(new Date(2026, month, 15))).toBe(false);
    }
  });
});