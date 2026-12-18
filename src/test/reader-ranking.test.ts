import { describe, expect, it } from "vitest";
import { inEditorsOrder, rankByReaders, RATINGS_NEEDED_TO_MOVE } from "@/lib/ranking";
import { DAILY_SUGGESTION_LIMIT, gameSuggestionSchema, sameGame, suggestionMessage } from "@/lib/suggestion-rules";
import { formatTeamActivity } from "@/lib/writer";

const games = ["Alpha", "Bravo", "Charlie", "Delta"].map((title) => ({ title }));
const titles = (list: { game: { title: string } }[]) => list.map((e) => e.game.title);

describe("lists rearranged by reader votes", () => {
  it("keeps the editors' order while nobody has voted", () => {
    expect(titles(rankByReaders(games, []))).toEqual(["Alpha", "Bravo", "Charlie", "Delta"]);
  });

  it("never moves anything on one or two ratings, however high or low", () => {
    for (const votes of [1, 2]) {
      const ranked = rankByReaders(games, [
        { title: "Alpha", average: 1, votes },
        { title: "Delta", average: 5, votes },
      ]);
      expect(titles(ranked)).toEqual(["Alpha", "Bravo", "Charlie", "Delta"]);
      expect(ranked.every((e) => e.rank === e.editorRank && !e.counted)).toBe(true);
    }
    expect(RATINGS_NEEDED_TO_MOVE).toBe(3);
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
    reason: "Tight combat and a huge map that rewards wandering.",
  };

  it("needs only a title and a reason, with no account or email", () => {
    const parsed = gameSuggestionSchema.parse(base);
    expect(parsed).toMatchObject({ platforms: "", storeUrl: "", suggestedBy: "", website: "" });
    expect(Object.keys(parsed)).not.toContain("email");
  });

  it("rejects a missing title, a too-short reason and an insecure store link", () => {
    expect(gameSuggestionSchema.safeParse({ ...base, title: " " }).success).toBe(false);
    expect(gameSuggestionSchema.safeParse({ ...base, reason: "Good." }).success).toBe(false);
    expect(gameSuggestionSchema.safeParse({ ...base, storeUrl: "http://store.example.com/game" }).success).toBe(false);
    expect(gameSuggestionSchema.safeParse({ ...base, storeUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(gameSuggestionSchema.safeParse({ ...base, storeUrl: "https://store.steampowered.com/app/367520/" }).success).toBe(true);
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
  });
});
