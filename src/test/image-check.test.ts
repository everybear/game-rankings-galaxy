import { describe, expect, it } from "vitest";
import { addImageUses, classifyImageResponse, isPublicImageAddress, isStoreImageAddress, imageForSource, nextImageState, UNSURE_CHECKS_TO_FLAG, type ImageUse } from "../lib/image-check-rules";

const row = { source: "list", page_slug: "best-spy-games-mxt1u9e8", page_title: "Best Spy Games", game_title: "Hitman", store_url: "https://store.steampowered.com/app/1659040/HITMAN/", image_url: null, steam_app_id: null };
const header = "https://cdn.akamai.steamstatic.com/steam/apps/1659040/header.jpg";

describe("broken image check", () => {
  it("tests the same image address readers load on lists and game pages", () => {
    expect(imageForSource(row)).toBe(header);
    expect(imageForSource({ ...row, source: "game", store_url: null, steam_app_id: 1659040 })).toBe(header);
    expect(imageForSource({ ...row, image_url: "https://www.nintendo.com/a.jpg" })).toBe("https://www.nintendo.com/a.jpg");
    expect(imageForSource({ ...row, store_url: null })).toBeNull();
  });

  it("records every page that shows an image once, under the list's clean address", () => {
    const uses = new Map<string, ImageUse[]>();
    addImageUses(uses, [row, row, { ...row, source: "game", page_slug: "hitman", page_title: "Hitman", store_url: null, steam_app_id: 1659040 }, { ...row, store_url: null }]);
    expect([...uses.keys()]).toEqual([header]);
    expect(uses.get(header)).toEqual([
      { source: "list", slug: "best-spy-games", page: "Best Spy Games", game: "Hitman" },
      { source: "game", slug: "hitman", page: "Hitman", game: "Hitman" },
    ]);
  });

  it("treats a missing image or a web page as broken, and a temporary failure as unsure", () => {
    expect(classifyImageResponse(200, "image/jpeg")).toBe("ok");
    expect(classifyImageResponse(200, "")).toBe("ok");
    expect(classifyImageResponse(200, "text/html; charset=utf-8")).toBe("broken");
    expect(classifyImageResponse(404, "text/html")).toBe("broken");
    expect(classifyImageResponse(410, "")).toBe("broken");
    for (const status of [403, 429, 500, 503]) expect(classifyImageResponse(status, "")).toBe("unsure");
  });

  it("flags a missing image at once", () => {
    expect(nextImageState({ failures: 0, flagged: false, failing_since: null }, "broken", "t1")).toEqual({ result: "broken", failures: 1, flagged: true, failing_since: "t1" });
  });

  it("keeps a missing image flagged through a later timeout", () => {
    const missing = nextImageState({ failures: 0, flagged: false, failing_since: null }, "broken", "t1");
    expect(nextImageState(missing, "unsure", "t2")).toEqual({ result: "unsure", failures: 2, flagged: true, failing_since: "t1" });
  });

  it("flags an unreachable image only after several checks in a row, and one good check clears it", () => {
    let state = { failures: 0, failing_since: null as string | null, flagged: false };
    for (let i = 1; i <= UNSURE_CHECKS_TO_FLAG; i++) {
      state = nextImageState(state, "unsure", `t${i}`);
      expect(state.flagged).toBe(i >= UNSURE_CHECKS_TO_FLAG);
      expect(state.failing_since).toBe("t1");
    }
    expect(nextImageState(state, "ok", "t9")).toEqual({ result: "ok", failures: 0, flagged: false, failing_since: null });
  });

  it("only requests secure public web addresses, never numeric, private or odd-port ones", () => {
    for (const ok of [header, "https://assets.nintendo.com/image/a.jpg", "https://cdn1.epicgames.com/x.png"]) expect(isPublicImageAddress(ok)).toBe(true);
    for (const bad of [
      "http://cdn.akamai.steamstatic.com/a.jpg", "https://127.0.0.1/a.jpg", "https://10.0.0.5/a.jpg", "https://169.254.169.254/latest", "https://2130706433/a.jpg",
      "https://0x7f.1/a.jpg", "https://[::1]/a.jpg", "https://localhost/a.jpg", "https://intranet/a.jpg", "https://db.internal/a.jpg", "https://printer.local/a.jpg",
      "https://example.com:8443/a.jpg", "https://user:pw@example.com/a.jpg", "not a link",
    ]) expect(isPublicImageAddress(bad), bad).toBe(false);
  });

  it("contacts only known store image hosts, so a pasted link cannot choose where the server goes", () => {
    for (const ok of [header, "https://shared.akamai.steamstatic.com/a.jpg", "https://assets.nintendo.com/image/a.jpg", "https://cdn1.epicgames.com/x.png", "https://image.api.playstation.com/a.png", "https://blz-contentstack-images.akamaized.net/a.jpg"])
      expect(isStoreImageAddress(ok), ok).toBe(true);
    for (const bad of ["https://attacker.example.org/a.jpg", "https://steamstatic.com.attacker.org/a.jpg", "https://evilsteamstatic.com/a.jpg", "https://other.akamaized.net/a.jpg", "http://cdn.akamai.steamstatic.com/a.jpg", "https://10.0.0.5/a.jpg"])
      expect(isStoreImageAddress(bad), bad).toBe(false);
    const uses = new Map<string, ImageUse[]>();
    addImageUses(uses, [{ ...row, image_url: "https://attacker.example.org/a.jpg" }]);
    expect(uses.size).toBe(0);
  });
});
