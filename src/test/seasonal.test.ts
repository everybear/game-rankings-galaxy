import { describe, expect, it } from "vitest";
import { isChristmasHatSeason, isSnowSeason } from "@/lib/seasonal";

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