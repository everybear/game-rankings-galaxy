import { describe, expect, it } from "vitest";
import { artFor, heroArt } from "@/lib/artwork";
import { isClassicArt } from "@/lib/stores";

describe("stand-in pictures", () => {
  it("never uses the desk photo as a stand-in", () => {
    for (const theme of ["", "puzzle", "strategy", "rpg", "horror", "cozy", "racing", "Sports", "platformer"]) {
      expect(artFor(theme)).not.toBe(heroArt);
    }
  });
  it("recognizes classic box art by its address", () => {
    expect(isClassicArt("https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64/master/Named_Boxarts/Super%20Mario%2064%20%28USA%29.png")).toBe(true);
    expect(isClassicArt("https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/620/header.jpg")).toBe(false);
    expect(isClassicArt(null)).toBe(false);
  });
});
