import { describe, expect, it } from "vitest";
import { searchDescription, searchTitle } from "@/lib/search-titles";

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

  it("drops the site name, then \", Ranked\", to stay within 60 characters", () => {
    expect(searchTitle("Best Relaxing City Building Games Without Combat", 5)).toBe("5 Best Relaxing City Building Games Without Combat, Ranked");
    expect(searchTitle("Best Open World Games Without Combat for Peaceful Exploration", 5)).toBe("5 Best Open World Games Without Combat for Peaceful Exploration");
    expect(searchTitle("Indie Games You Can't Miss This Year and Will Talk About", 5)).toBe("Indie Games You Can't Miss This Year and Will Talk About: 5 Picks");
  });
});

describe("search result descriptions for lists", () => {
  const games = ["Split Fiction", "A Way Out", "Unravel Two", "Portal 2", "Overcooked! 2", "Lovers in a Dangerous Spacetime"];

  it("adds the list's games by name to a short intro, within 155 characters", () => {
    const shown = searchDescription("Two players, one sofa. Co-op games built around doing things together.", games);
    expect(shown).toBe("Two players, one sofa. Co-op games built around doing things together. Featuring Split Fiction, A Way Out, Unravel Two, Portal 2, Overcooked! 2 and more.");
    expect(shown.length).toBeLessThanOrEqual(155);
  });

  it("keeps only whole sentences of a long intro and skips games it already names", () => {
    const intro = "These PC games put clicking, dragging and deliberate decisions ahead of keyboard movement. Choose Slay the Spire for tactics, Gorogoa for visual puzzles or Townscaper for building. This is a gameplay shortlist, not an accessibility certification.";
    expect(searchDescription(intro, ["Slay the Spire", "Balatro", "Gorogoa"])).toBe(
      "These PC games put clicking, dragging and deliberate decisions ahead of keyboard movement. Featuring Slay the Spire, Balatro and Gorogoa.",
    );
    expect(searchDescription("Pick Balatro first.", ["Balatro", "Gorogoa"])).toBe("Pick Balatro first. Featuring Gorogoa.");
  });

  it("cuts a single overlong sentence at a word instead of mid-word", () => {
    const shown = searchDescription(`${"A very long opening line that keeps going ".repeat(6)}and ends.`, games);
    expect(shown.length).toBeLessThanOrEqual(155);
    expect(shown.endsWith("…")).toBe(true);
    expect(shown).not.toMatch(/\s…$/);
  });
});
