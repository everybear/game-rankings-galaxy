import { describe, expect, it } from "vitest";
import { directoryGameSchema, canSelectDirectoryList, confirmedDirectoryLists, type DirectoryCandidate } from "@/lib/directory";
const game = { title: " New game ", genre: "Puzzle", platforms: "PC", summary: "An accurate short description.", store_url: "https://store.steampowered.com/app/123/", image_url: "", keywords: "co-op" };
const list: DirectoryCandidate = { id: "a", title: "Puzzle games", slug: "puzzle", category: "Puzzle", published: false, updated_at: "2026-12-21T10:00:00Z", score: 10, already_added: false };
describe("writer directory additions", () => {
  it("requires three distinct verified labels for non-Steam additions", () => {
    const other = { ...game, store_url: "https://example.com/game" };
    expect(directoryGameSchema.safeParse(other).success).toBe(false);
    expect(directoryGameSchema.safeParse({ ...other, genre: "Puzzle, puzzle, Puzzle" }).success).toBe(false);
    expect(directoryGameSchema.safeParse({ ...other, genre: "Puzzle, Adventure, Exploration" }).success).toBe(true);
  });
  it("requires game details and secure store/artwork links", () => {
    expect(directoryGameSchema.parse(game).title).toBe("New game");
    for (const key of ["title", "genre", "platforms", "summary", "store_url"]) expect(directoryGameSchema.safeParse({ ...game, [key]: "" }).success).toBe(false);
    expect(directoryGameSchema.safeParse({ ...game, image_url: "javascript:alert(1)" }).success).toBe(false);
  });
  it("adds no lists unless explicitly checked", () => { expect(confirmedDirectoryLists([])).toEqual([]); });
  it("sends only checked lists and their loaded versions, never duplicates", () => {
    expect(confirmedDirectoryLists([list, list])).toEqual([{ id: "a", updated_at: list.updated_at }]);
  });
  it("preserves publishing permissions", () => {
    expect(canSelectDirectoryList(list, false)).toBe(true);
    expect(canSelectDirectoryList({ ...list, published: true }, false)).toBe(false);
    expect(canSelectDirectoryList({ ...list, published: true }, true)).toBe(true);
  });
  it("does not offer to duplicate a game already in a list", () => { expect(canSelectDirectoryList({ ...list, already_added: true }, true)).toBe(false); });
});
