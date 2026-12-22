import { describe, expect, it } from "vitest";
import { gameGenreLabels, steamGenreRows } from "@/lib/game-genres";

describe("verified game genres", () => {
  const tags = new Map([[1, "Action"], [2, "Open World"], [3, "Story Rich"], [4, "Singleplayer"], [5, "Steam Achievements"], [6, "RPG"], [7, "Adventure"], [8, "Exploration"]]);
  it("keeps at least three verified genre and gameplay labels when the store supplies them", () => {
    expect(steamGenreRows({ response: { store_items: [{ appid: 10, success: 1, tagids: [1, 4, 2, 5, 3] }] } }, [10], tags)).toEqual([{ a: 10, genres: ["Action", "Open World", "Story Rich"] }]);
  });
  it("does not invent three genres for unavailable games", () => {
    expect(steamGenreRows({ response: { store_items: [] } }, [10], tags)).toEqual([{ a: 10, genres: [] }]);
  });
  it("ignores a response for a different title and distinguishes failed lookups", () => {
    expect(steamGenreRows({ response: { store_items: [{ appid: 20, success: 1, tagids: [1, 2, 3] }] } }, [10], tags)).toEqual([{ a: 10, genres: [] }]);
    expect(steamGenreRows({}, [10], tags)).toBeNull();
  });
  it("caps verified stickers at five", () => {
    expect(steamGenreRows({ response: { store_items: [{ appid: 10, success: 1, tagids: [1, 2, 3, 6, 7, 8] }] } }, [10], tags)?.[0]?.genres).toHaveLength(5);
  });
  it("removes placeholders and duplicates without changing stored source labels", () => {
    expect(gameGenreLabels({ genre: "PC", genres: ["RPG", "rpg", "Open World", "Story Rich"] })).toEqual(["RPG", "Open World", "Story Rich"]);
  });
});