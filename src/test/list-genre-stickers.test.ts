import { describe, expect, it } from "vitest";
import { listGenreStickers } from "@/lib/list-genre-stickers";

describe("Best-of genre stickers", () => {
  it("counts every verified genre on each game only once", () => {
    expect(listGenreStickers("Indie", [], [{ title: "A", genre: "RPG", genres: ["RPG", "Open World", "Story Rich"] }])).toEqual(["Indie", "Open World", "RPG", "Story Rich"]);
  });
  it("keeps the main category and includes the genres of all games, not just the first", () => {
    expect(listGenreStickers("Indie", [], [{ title: "A", genre: "RPG" }, { title: "B", genre: "Adventure" }])).toEqual(["Indie", "Adventure", "RPG"]);
  });
  it("caps tags at five and prioritizes genres represented by more games", () => {
    const games = ["Action", "RPG", "RPG", "Horror", "Puzzle", "Strategy", "Adventure"].map((genre, i) => ({ title: String(i), genre }));
    expect(listGenreStickers("Indie", [], games)).toEqual(["Indie", "RPG", "Action", "Adventure", "Horror"]);
  });
  it("deduplicates genre spellings and repeated games", () => {
    expect(listGenreStickers(" RPG ", ["rpg", "Adventure"], [{ title: "A", genre: "rpg" }, { title: " a ", genre: "RPG" }, { title: "B", genre: "Adventure" }, { title: "C", genre: "Adventure" }])).toEqual(["RPG", "Adventure"]);
  });
  it("does not invent genres for Steam imports labeled only PC", () => {
    expect(listGenreStickers("", [], [{ title: "A", genre: "PC" }, { title: "B", genre: "Unknown" }])).toEqual([]);
  });
  it("uses all personal list games and preserves chosen extra genres when game data is missing", () => {
    expect(listGenreStickers("", [], [{ title: "A", genre: "Action" }, { title: "B", genre: "Puzzle" }, { title: "C", genre: "Puzzle" }])).toEqual(["Puzzle", "Action"]);
    expect(listGenreStickers("Cozy", ["Co-op", "Puzzle"], [])).toEqual(["Cozy", "Co-op", "Puzzle"]);
  });
});