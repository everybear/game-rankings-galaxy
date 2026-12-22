import { officialStore, affiliateStore, entryImage, storeLabel } from "@/lib/stores";
import { describe, expect, it } from "vitest";
import { isStoreLink, decideRating, quickRatingSchema } from "@/lib/rating-rules";
import { steamAppId } from "@/lib/steam";
import { mergeAddedGames, splitOpeningSentence } from "@/lib/articles";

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


describe("official store images and links", () => {
  it("names official platforms without treating them as affiliates", () => {
    for (const [host,name] of [["www.nintendo.com","Nintendo"],["store.playstation.com","PlayStation"],["store.epicgames.com","Epic Games"],["www.xbox.com","Xbox"]]) {
      const url = `https://${host}/game`;
      expect(officialStore(url)).toBe(name);
      expect(affiliateStore(url)).toBe(false);
      expect(storeLabel(url)).toBe(`Get it on ${name} ↗`);
    }
  });
  it("does not trust lookalike domains or insecure images", () => {
    expect(officialStore("https://nintendo.com.evil.example/game")).toBeNull();
    expect(affiliateStore("https://nintendo.com.evil.example/game")).toBe(true);
    expect(entryImage({image_url:"javascript:alert(1)"})).toBeNull();
    expect(entryImage({image_url:"https://assets.nintendo.com/game.jpg"})).toBe("https://assets.nintendo.com/game.jpg");
  });
  it("labels a subscription collection rather than promising an individual purchase", () => {
    expect(storeLabel("https://www.nintendo.com/us/store/products/super-nintendo-entertainment-system-nintendo-switch-online-switch/")).toBe("Nintendo Switch Online ↗");
  });
});

describe("collapsed reviews", () => {
  it("leaves exactly the first sentence visible and keeps the rest for the accordion", () => {
    expect(splitOpeningSentence("The first hour is quiet. The second is not.\n\nBring snacks.")).toEqual({
      opening: "The first hour is quiet.",
      remainder: "The second is not.\n\nBring snacks.",
    });
  });

  it("does not invent an accordion for a one-sentence review", () => {
    expect(splitOpeningSentence("Short and sweet.")).toEqual({ opening: "Short and sweet.", remainder: "" });
  });
});

describe("saving a list that changed while it was open", () => {
  const g = (title: string) => ({ title, platforms: "", blurb: "" });

  it("keeps the writer's edits and brings in a game approved meanwhile", () => {
    const loaded = [g("Alpha"), g("Bravo")];
    const mine = [g("Bravo"), { ...g("Alpha"), blurb: "edited" }];
    const latest = [g("Alpha"), g("Bravo"), { ...g("Hollow Knight"), suggested_by: "a reader" }];
    const merged = mergeAddedGames(mine, loaded, latest);
    expect(merged.added).toEqual(["Hollow Knight"]);
    expect(merged.entries.map((e) => e.title)).toEqual(["Bravo", "Alpha", "Hollow Knight"]);
    expect(merged.entries[1]?.blurb).toBe("edited");
  });

  it("does not bring back a game the writer removed on purpose", () => {
    const loaded = [g("Alpha"), g("Bravo")];
    const merged = mergeAddedGames([g("Alpha")], loaded, [g("Alpha"), g("Bravo")]);
    expect(merged.added).toEqual([]);
    expect(merged.entries.map((e) => e.title)).toEqual(["Alpha"]);
  });

  describe("who a rating belongs to", () => {
    const v1 = "11111111-1111-4111-8111-111111111111", v2 = "22222222-2222-4222-8222-222222222222";
    const row = (voter: string, rater_hash: string | null, user_id: string | null = null) => ({ voter, rater_hash, user_id });

    it("counts one sender once per game, however many browser ids it sends", () => {
      expect(decideRating([], { voter: v1, sender: "a", account: null })).toEqual({ action: "insert" });
      expect(decideRating([row(v1, "a")], { voter: v1, sender: "a", account: null })).toEqual({ action: "update", voter: v1 });
    });
    it("does not let another reader on the same network change a signed-out rating", () => {
      expect(decideRating([row(v1, "a")], { voter: v2, sender: "a", account: null })).toEqual({ action: "shared" });
    });
    it("never lets a browser id alone change a rating", () => {
      expect(decideRating([row(v1, "a")], { voter: v1, sender: "b", account: null })).toEqual({ action: "refuse" });
      expect(decideRating([row(v1, null)], { voter: v1, sender: "b", account: null })).toEqual({ action: "refuse" });
      expect(decideRating([row(v1, null)], { voter: v1, sender: "b", account: "u1" })).toEqual({ action: "refuse" });
    });
    it("gives a signed-in account one rating per game and moves its own earlier rating to it", () => {
      expect(decideRating([row(v1, "a", "u1")], { voter: v2, sender: "b", account: "u1" })).toEqual({ action: "update", voter: v1 });
      expect(decideRating([row(v1, "a")], { voter: v1, sender: "a", account: "u1" })).toEqual({ action: "update", voter: v1 });
      expect(decideRating([row(v1, "a")], { voter: v2, sender: "a", account: "u1" })).toEqual({ action: "insert" });
      expect(decideRating([row(v1, "a", "u2")], { voter: v2, sender: "a", account: null })).toEqual({ action: "insert" });
    });
    it("refuses a rating when the server knows neither the sender nor an account", () => {
      expect(decideRating([], { voter: v1, sender: null, account: null })).toEqual({ action: "refuse" });
    });
  });
});
