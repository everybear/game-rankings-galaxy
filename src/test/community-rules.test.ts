import { describe, expect, it } from "vitest";
import { addPicks, entryGame, gameSort, listSchema, logSchema, toggleListGame, usernameSchema } from "@/lib/community";

describe("community rules", () => {
  it("keeps a diary entry private unless the gamer shares it", () => {
    const entry = logSchema.parse({ status: "completed", rating: 4, review: "", played_on: null });
    expect(entry.is_public).toBe(false);
  });

  it("keeps a game list private unless the gamer shares it", () => {
    const list = listSchema.parse({ title: "Cozy picks", description: "", game_ids: [] });
    expect(list.is_public).toBe(false);
  });

  it("accepts a personal Best-of title that matches an editorial list", () => {
    const result = listSchema.safeParse({ title: "Best RPGs of all time", description: "", game_ids: [], is_public: false });
    expect(result.success).toBe(true);
    expect(result.data?.title).toBe("Best RPGs of all time");
  });

  it("supports a personal collection of 2,000 games", () => {
    const game_ids = Array.from({ length: 2000 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    const result = listSchema.safeParse({ title: "Games I played", description: "", game_ids });
    expect(result.success).toBe(true);
    expect(result.data?.game_ids).toHaveLength(2000);
  });

  it("accepts game 2,001 without asking for a larger limit", () => {
    const game_ids = Array.from({ length: 2001 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    const result = listSchema.safeParse({ title: "Games I played", description: "", game_ids });
    expect(result.success).toBe(true);
    expect(result.data?.game_ids).toHaveLength(2001);
  });

  it("only accepts ratings from 1 to 5", () => {
    const base = { status: "completed", review: "", played_on: null };
    expect(logSchema.safeParse({ ...base, rating: 0 }).success).toBe(false);
    expect(logSchema.safeParse({ ...base, rating: 6 }).success).toBe(false);
    expect(logSchema.safeParse({ ...base, rating: 5 }).success).toBe(true);
  });

  it("requires a custom username of 3 to 24 letters, numbers or underscores", () => {
    expect(usernameSchema.safeParse("Pixel_Nomad").data).toBe("pixel_nomad");
    expect(usernameSchema.safeParse("Vita Jaunberzina").success).toBe(false);
    expect(usernameSchema.safeParse("ab").success).toBe(false);
  });

  it("adds a game to a personal list once, and takes it off when chosen again", () => {
    expect(toggleListGame(["a"], "b")).toEqual({ ids: ["a", "b"], added: true });
    expect(toggleListGame(["a", "b"], "a")).toEqual({ ids: ["b"], added: false });
  });

  it("adds a 2,001st game from a game page, and still lets one be removed", () => {
    const ids = Array.from({ length: 2000 }, (_, i) => `g${i}`);
    expect(toggleListGame(ids, "new")).toEqual({ ids: [...ids, "new"], added: true });
    expect(toggleListGame(ids, "g0")).toMatchObject({ added: false });
  });

  it("adds favorites beyond 2,000 games without repeating any", () => {
    const pick = (id: string) => ({ id });
    expect(addPicks([pick("a")], [pick("a"), pick("b")])).toEqual({ picks: [pick("a"), pick("b")], added: 1 });
    const existing = Array.from({ length: 2000 }, (_, i) => pick(`g${i}`));
    const result = addPicks(existing, [pick("g0"), pick("x"), pick("y")]);
    expect(result.picks).toHaveLength(2002);
    expect(result).toMatchObject({ added: 2 });
  });

  it("shows the games on the most lists first unless the address names a known order", () => {
    expect(gameSort(undefined)).toBe("lists");
    expect(gameSort("nonsense")).toBe("lists");
    expect(gameSort("az")).toBe("az");
    expect(gameSort("rated")).toBe("rated");
    expect(gameSort("lists")).toBe("lists");
    expect(gameSort("newest")).toBe("newest");
  });

  it("matches a list entry to its catalog game by Steam page first, then by title", () => {
    const games = [
      { id: "1", title: "Hades", slug: "hades", steam_app_id: 1145360, genre: "Roguelike" },
      { id: "2", title: "Celeste", slug: "celeste", steam_app_id: null, genre: "Platformer" },
    ];
    expect(entryGame(games, { title: "Hades (2020)", store_url: "https://store.steampowered.com/app/1145360/Hades/" })?.id).toBe("1");
    expect(entryGame(games, { title: " celeste " })?.id).toBe("2");
    expect(entryGame(games, { title: "Unknown" })).toBeNull();
  });
});
