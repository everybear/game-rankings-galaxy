import { describe, expect, it } from "vitest";
import { inEditorsOrder, rankByReaders } from "@/lib/ranking";
import { DAILY_SUGGESTION_LIMIT, exactTitlePattern, gameSuggestionSchema, sameGame, suggestionMessage } from "@/lib/suggestion-rules";
import { formatTeamActivity } from "@/lib/writer";

const games = ["Alpha", "Bravo", "Charlie", "Delta"].map((title) => ({ title }));
const titles = (list: { game: { title: string } }[]) => list.map((e) => e.game.title);

describe("lists rearranged by reader votes", () => {
  it("keeps the editors' order while nobody has voted", () => {
    expect(titles(rankByReaders(games, []))).toEqual(["Alpha", "Bravo", "Charlie", "Delta"]);
  });

  it("lets a single rating move a game, but only gradually", () => {
    const ranked = rankByReaders(games, [{ title: "Alpha", average: 1, votes: 1 }]);
    expect(titles(ranked)).toEqual(["Bravo", "Alpha", "Charlie", "Delta"]);
    expect(ranked[1]).toMatchObject({ rank: 2, editorRank: 1, counted: true });
    expect(ranked[0]).toMatchObject({ counted: false });
  });

  it("moves well-rated games up and poorly rated games down once enough readers rate them", () => {
    const ranked = rankByReaders(games, [
      { title: "Delta", average: 4.8, votes: 20 },
      { title: "Alpha", average: 1.5, votes: 10 },
    ]);
    expect(titles(ranked)).toEqual(["Delta", "Bravo", "Charlie", "Alpha"]);
    expect(ranked[0]).toMatchObject({ rank: 1, editorRank: 4, counted: true });
    expect(ranked[1]).toMatchObject({ counted: false });
  });

  it("does not let three five-star votes beat a game many readers rated highly", () => {
    const ranked = rankByReaders(games, [
      { title: "Charlie", average: 5, votes: 3 },
      { title: "Bravo", average: 4.6, votes: 40 },
    ]);
    expect(titles(ranked)).toEqual(["Bravo", "Alpha", "Charlie", "Delta"]);
  });

  it("can still show the editors' order with the scores attached", () => {
    const ranked = inEditorsOrder(games, [{ title: "Delta", average: 5, votes: 9 }]);
    expect(titles(ranked)).toEqual(["Alpha", "Bravo", "Charlie", "Delta"]);
    expect(ranked[3]?.score?.votes).toBe(9);
  });
});

describe("game suggestions from readers", () => {
  const base = {
    articleId: "11111111-1111-4111-8111-111111111111",
    device: "22222222-2222-4222-8222-222222222222",
    title: "Hollow Knight",
  };

  it("needs only the game's name, with no description, platforms, username or email", () => {
    const parsed = gameSuggestionSchema.parse(base);
    expect(Object.keys(parsed).sort()).toEqual(["articleId", "device", "title", "website"]);
    expect(gameSuggestionSchema.safeParse({ ...base, title: " " }).success).toBe(false);
  });

  it("carries the directory game the reader picked, and only as an id", () => {
    const gameId = "33333333-3333-4333-8333-333333333333";
    expect(gameSuggestionSchema.parse({ ...base, gameId }).gameId).toBe(gameId);
    expect(gameSuggestionSchema.safeParse({ ...base, gameId: "hollow-knight" }).success).toBe(false);
  });

  it("drops anything else a handcrafted request adds, such as a store link or a description", () => {
    const parsed = gameSuggestionSchema.parse({ ...base, storeUrl: "https://store.steampowered.com/app/367520/", reason: "Buy it here", imageUrl: "https://example.com/a.png" });
    expect(Object.keys(parsed).sort()).toEqual(["articleId", "device", "title", "website"]);
  });

  it("matches a typed name to the directory exactly, without wildcards", () => {
    expect(exactTitlePattern(" 100% Orange_Juice ")).toBe("100\\% Orange\\_Juice");
  });

  it("treats a game already on the list as the same whatever its capitals or spacing", () => {
    expect(sameGame(" hollow knight ", "Hollow Knight")).toBe(true);
    expect(sameGame("Hollow Knight: Silksong", "Hollow Knight")).toBe(false);
  });

  it("tells readers about the daily limit", () => {
    expect(DAILY_SUGGESTION_LIMIT).toBe(5);
    expect(suggestionMessage("limit")).toContain("5 suggestions today");
  });

  it("records approvals and declines in the team activity log", () => {
    const entry = (action: string) => ({ actor_name: "ziazm", action, subject: "Hollow Knight", details: "Games Like Dark Souls" });
    expect(formatTeamActivity(entry("suggestion_approved"))).toBe("ziazm approved the reader suggestion “Hollow Knight” for “Games Like Dark Souls”");
    expect(formatTeamActivity(entry("suggestion_rejected"))).toBe("ziazm declined the reader suggestion “Hollow Knight” for “Games Like Dark Souls”");
    expect(formatTeamActivity(entry("suggestion_restored"))).toBe("ziazm put the declined reader suggestion “Hollow Knight” back in the queue for “Games Like Dark Souls”");
  });
});
