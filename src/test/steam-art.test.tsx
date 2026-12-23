import { describe, expect, it } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { CoverArt } from "@/components/GameArt";
import { STEAM_ASSETS, steamArtwork, steamReleaseYear } from "@/lib/steam-art-rules";

const item = (appid: number, assets: Record<string, string>) => ({ appid, success: 1, assets: { asset_url_format: `steam/apps/${appid}/\${FILENAME}?t=1`, ...assets } });

describe("Steam artwork addresses", () => {
  it("uses the names Steam reports, for newer and older games alike", () => {
    const payload = { response: { store_items: [
      item(3124540, { header: "2d55/header.jpg", library_capsule: "07e9/library_capsule.jpg", library_capsule_2x: "07e9/library_capsule_2x.jpg" }),
      item(224540, { header: "header.jpg", library_capsule: "portrait.png" }),
    ] } };
    expect(steamArtwork(payload, [3124540, 224540])).toEqual([
      { a: 3124540, w: `${STEAM_ASSETS}steam/apps/3124540/2d55/header.jpg?t=1`, t: `${STEAM_ASSETS}steam/apps/3124540/07e9/library_capsule_2x.jpg?t=1` },
      { a: 224540, w: `${STEAM_ASSETS}steam/apps/224540/header.jpg?t=1`, t: `${STEAM_ASSETS}steam/apps/224540/portrait.png?t=1` },
    ]);
  });

  it("marks a game Steam no longer sells as looked up, with no pictures", () => {
    expect(steamArtwork({ response: { store_items: [{ appid: 9870, success: 8 }] } }, [9870])).toEqual([{ a: 9870, w: "", t: "" }]);
  });

  it("never saves an address outside the game's own Steam folder", () => {
    const elsewhere = { appid: 620, success: 1, assets: { asset_url_format: "steam/apps/999/${FILENAME}", header: "header.jpg" } };
    const climbing = item(620, { header: "../../evil.jpg", library_capsule: "https://example.com/x.jpg" });
    expect(steamArtwork({ response: { store_items: [elsewhere] } }, [620])).toEqual([{ a: 620, w: "", t: "" }]);
    expect(steamArtwork({ response: { store_items: [climbing] } }, [620])).toEqual([{ a: 620, w: "", t: "" }]);
  });

  it("saves the year a game first came out, and none for unreleased games", () => {
    const released = { ...item(620, { header: "header.jpg" }), release: { steam_release_date: 1303186800 } };
    expect(steamArtwork({ response: { store_items: [released] } }, [620])?.[0]?.y).toBe(2011);
    expect(steamReleaseYear({ original_release_date: 946684800, steam_release_date: 1303186800 })).toBe(2000);
    expect(steamReleaseYear({ steam_release_date: 1303186800, is_coming_soon: true })).toBeUndefined();
    expect(steamReleaseYear({})).toBeUndefined();
    expect(steamReleaseYear(null)).toBeUndefined();
  });

  it("reports an unusable answer instead of marking games as looked up", () => {
    expect(steamArtwork({ response: {} }, [620])).toBeNull();
    expect(steamArtwork(null, [620])).toBeNull();
  });
});

describe("a game card's picture", () => {
  const sources = (root: HTMLElement) => Array.from(root.querySelectorAll("img"), (img) => img.getAttribute("src"));

  it("shows the game's wide picture, not the illustration, when the tall cover is missing", () => {
    const { container } = render(<CoverArt tall="https://steam.test/tall.jpg" wide="https://steam.test/wide.jpg" fallback="/art/pc.webp" />);
    expect(sources(container)).toEqual(["https://steam.test/tall.jpg"]);
    fireEvent.error(container.querySelector("img")!);
    expect(new Set(sources(container))).toEqual(new Set(["https://steam.test/wide.jpg"]));
  });

  it("falls back to the illustration only when the game has no wide picture either", () => {
    const { container } = render(<CoverArt tall="https://steam.test/tall.jpg" wide={null} fallback="/art/pc.webp" />);
    fireEvent.error(container.querySelector("img")!);
    expect(new Set(sources(container))).toEqual(new Set(["/art/pc.webp"]));
  });
});
