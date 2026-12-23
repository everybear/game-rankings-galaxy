import { describe, expect, it } from "vitest";
import { chosenPlatform, platformLine, platformSections, type PlatformRow } from "@/lib/platforms";

const row = (family: string, family_position: number, platform: string | null, platform_position: number, games: number): PlatformRow => ({ family, family_position, platform, platform_position, games });
const rows = [
  row("Nintendo", 4, "Nintendo 64", 6, 449), row("Nintendo", 4, null, 1, 16211), row("Nintendo", 4, "Nintendo Switch", 2, 120),
  row("PC", 1, null, 1, 1704), row("PC", 1, "PC", 1, 1704), row("Sega", 5, "Dreamcast", 1, 0), row("Sega", 5, null, 1, 0),
];

describe("platform sections of the game directory", () => {
  it("gives each platform family its own section, in the set order, with its platforms inside", () => {
    const sections = platformSections(rows);
    expect(sections.map((s) => s.name)).toEqual(["PC", "Nintendo"]);
    expect(sections[1]).toEqual({ name: "Nintendo", games: 16211, platforms: [{ name: "Nintendo Switch", games: 120 }, { name: "Nintendo 64", games: 449 }] });
  });

  it("leaves out sections that hold no games", () => {
    expect(platformSections(rows).some((s) => s.name === "Sega")).toBe(false);
  });

  it("reads the section and platform from the address, falling back to everything when unknown", () => {
    const sections = platformSections(rows);
    expect(chosenPlatform(sections, "nintendo", "nintendo 64")).toMatchObject({ section: { name: "Nintendo" }, platform: "Nintendo 64" });
    expect(chosenPlatform(sections, "Nintendo", "Dreamcast")).toMatchObject({ section: { name: "Nintendo" }, platform: null });
    expect(chosenPlatform(sections, "Commodore", undefined)).toEqual({ section: null, platform: null });
  });

  it("keeps card labels short", () => {
    expect(platformLine(["NES"])).toBe("NES");
    expect(platformLine(["Game Boy", "NES", "Wii", "PSP"])).toBe("Game Boy, NES +2");
    expect(platformLine(undefined)).toBe("");
  });
});
