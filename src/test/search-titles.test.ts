import { describe, expect, it } from "vitest";
import { searchTitle } from "@/lib/search-titles";

describe("search result titles for lists", () => {
  it("never repeats the main heading word for word", () => {
    for (const title of ["Best Indie Games of All Time", "Games Like Persona 5", "Indie Games You Can't Miss This Year", "The Best RPGs of All Time"]) {
      const shown = searchTitle(title, 6);
      expect(shown).not.toBe(title);
      expect(shown).not.toBe(`${title} — gameode`);
    }
  });

  it("leads with the number of games on best-of and games-like lists", () => {
    expect(searchTitle("Best Indie Games of All Time", 6)).toBe("6 Best Indie Games of All Time, Ranked | gameode");
    expect(searchTitle("The Best RPGs of All Time", 8)).toBe("8 Best RPGs of All Time, Ranked | gameode");
    expect(searchTitle("Games Like Persona 5", 6)).toBe("6 Games Like Persona 5, Ranked | gameode");
  });

  it("adds the number after other titles", () => {
    expect(searchTitle("Indie Games You Can't Miss This Year", 5)).toBe("Indie Games You Can't Miss This Year: 5 Picks, Ranked");
  });

  it("drops the site name when the title is already long", () => {
    const shown = searchTitle("Best Games for People Who Miss Reading the Back of Cereal Boxes", 6);
    expect(shown).toBe("6 Best Games for People Who Miss Reading the Back of Cereal Boxes, Ranked");
  });
});
