import { describe, expect, it } from "vitest";
import { playModes, playTagLabels, steamPlayTags } from "@/lib/play-tags";
import { gameData, jsonLd, listData } from "@/lib/structured-data";

describe("how-you-play tags", () => {
  it("keeps only what the store page states", () => {
    // It Takes Two's categories: multiplayer, co-op, online co-op, split screen co-op, achievements, controller, remote play.
    expect(steamPlayTags([1, 9, 38, 39, 24, 22, 28, 29, 44])).toEqual(["online-coop", "couch-coop", "coop", "multiplayer", "controller", "remote-play"]);
    expect(steamPlayTags([22, 29, 23])).toEqual([]);
  });
  it("drops plain Co-op when the kind is known", () => {
    expect(playTagLabels(["coop", "online-coop", "solo"])).toEqual(["Solo", "Online co-op"]);
    expect(playTagLabels(["coop"])).toEqual(["Co-op"]);
    expect(playTagLabels(["multiplayer", "coop"])).toEqual(["Co-op"]);
    expect(playTagLabels(["multiplayer", "cross-play"])).toEqual(["Multiplayer", "Cross-play"]);
  });
  it("shows nothing for a game that was never checked", () => {
    expect(playTagLabels(null)).toEqual([]);
    expect(playModes(undefined)).toEqual([]);
  });
});

describe("search-result details", () => {
  it("links a list's games to their game pages only when they have one", () => {
    const data = listData({ slug: "x", title: "X", dek: "d" }, [{ title: "A", slug: "a" }, { title: "B", slug: null }]);
    expect(data.itemListElement[0]).toMatchObject({ position: 1, name: "A", url: "https://gameode.net/games/a" });
    expect(data.itemListElement[1]).not.toHaveProperty("url");
  });
  it("never claims a rating for a game", () => {
    const data = gameData({ slug: "a", title: "A", summary: "", genres: [], platforms: [], play_tags: ["solo"] }, null);
    expect(data).not.toHaveProperty("aggregateRating");
    expect(data.playMode).toEqual(["https://schema.org/SinglePlayer"]);
  });
  it("cannot close its own script tag", () => {
    expect(jsonLd({ name: "</script>" }).children).not.toContain("<");
  });
});
