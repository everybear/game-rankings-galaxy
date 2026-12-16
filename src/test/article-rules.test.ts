import { describe, expect, it } from "vitest";
import { isStoreLink, quickRatingSchema } from "@/lib/rating-rules";
import { steamAppId } from "@/lib/steam";

const base = {
  articleId: "11111111-1111-4111-8111-111111111111",
  entryTitle: "Hades",
  voter: "22222222-2222-4222-8222-222222222222",
};

describe("reader ratings inside lists", () => {
  it("accepts whole stars from 1 to 5", () => {
    for (const rating of [1, 2, 3, 4, 5]) expect(quickRatingSchema.safeParse({ ...base, rating }).success).toBe(true);
  });
  it("rejects 0, 6 and half stars", () => {
    for (const rating of [0, 6, 2.5]) expect(quickRatingSchema.safeParse({ ...base, rating }).success).toBe(false);
  });
});

describe("store links in lists", () => {
  it("shows only secure web addresses", () => {
    expect(isStoreLink("https://store.example.com/game")).toBe(true);
    expect(isStoreLink("http://store.example.com/game")).toBe(false);
    expect(isStoreLink("javascript:alert(1)")).toBe(false);
    expect(isStoreLink("")).toBe(false);
    expect(isStoreLink(undefined)).toBe(false);
  });
});

describe("Steam links", () => {
  it("reads the game from a Steam store page link only", () => {
    expect(steamAppId("https://store.steampowered.com/app/1145360/Hades/")).toBe(1145360);
    expect(steamAppId("https://store.steampowered.com/app/620")).toBe(620);
    expect(steamAppId("https://www.greenmangaming.com/games/hades-pc/")).toBeNull();
    expect(steamAppId("https://evil.example/store.steampowered.com/app/620")).toBeNull();
    expect(steamAppId(undefined)).toBeNull();
  });
});
