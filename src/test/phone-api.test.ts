import { beforeEach, describe, expect, it, vi } from "vitest";
import { genreLabels, matchEntryGame, plainText, searchTerm, storeButton, toPhoneGame } from "@/lib/phone-api";

const admin = vi.hoisted(() => ({ roles: [] as unknown[], articles: [] as unknown[], removed: [] as string[][], deleted: [] as string[] }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => ({ select: () => ({ eq: () => ({ limit: async () => ({ data: table === "user_roles" ? admin.roles : admin.articles, error: null }) }) }) }),
    storage: { from: () => ({ remove: async (paths: string[]) => { admin.removed.push(paths); return { error: null }; } }) },
    auth: { admin: { deleteUser: async (id: string) => { admin.deleted.push(id); return { error: null }; } } },
  },
}));

describe("phone app data", () => {
  it("labels official stores plainly and marks other shops as commission links", () => {
    expect(storeButton("https://store.steampowered.com/app/1145360/")).toEqual({ label: "Get it on Steam", affiliate: false });
    expect(storeButton("https://shop.example.com/hades")).toEqual({ label: "Check the price", affiliate: true });
    expect(storeButton(null)).toEqual({ label: null, affiliate: false });
  });

  it("takes game pictures and store links from the game's own store", () => {
    const game = toPhoneGame({ id: "00000000-0000-4000-8000-000000000001", slug: "hades", title: "Hades", genre: "Roguelike", genres: ["Action", "roguelike"], release_year: 2020, summary: "", steam_app_id: 1145360, store_url: null, image_url: null });
    expect(game.wide).toBe("https://cdn.akamai.steamstatic.com/steam/apps/1145360/header.jpg");
    expect(game.storeUrl).toBe("https://store.steampowered.com/app/1145360/");
    expect(game.genres).toEqual(["Roguelike", "Action"]);
  });

  it("drops placeholder genres and keeps four at most", () => {
    expect(genreLabels("PC", ["First-Person Shooter", "Other", "Co-op", "Horror", "Survival", "Indie"])).toEqual(["FPS", "Co-op", "Horror", "Survival"]);
  });

  it("keeps wildcards and filter punctuation out of a search", () => {
    expect(searchTerm("  50%_off, (hades)  ")).toBe("50 off hades");
    expect(searchTerm(undefined)).toBe("");
  });

  it("shows write-ups without the website's formatting markers", () => {
    expect(plainText("**Bold** and *soft* {pink:glow} with [a link](https://gameode.net)\n- one")).toBe("Bold and soft glow with a link\n• one");
  });

  it("matches a list entry to its directory game by Steam page before title", () => {
    const games = [{ id: "a", slug: "other", title: "Hades", steam_app_id: 1 }, { id: "b", slug: "hades", title: "Hades (2020)", steam_app_id: 1145360 }];
    expect(matchEntryGame(games, { title: "Hades", store_url: "https://store.steampowered.com/app/1145360/" })?.id).toBe("b");
    expect(matchEntryGame(games, { title: " hades " })?.id).toBe("a");
    expect(matchEntryGame(games, { title: "Celeste" })).toBeNull();
  });
});

describe("deleting an account from the phone app", () => {
  beforeEach(() => { admin.roles = []; admin.articles = []; admin.removed = []; admin.deleted = []; });

  it("deletes a reader's own account and profile picture", async () => {
    const { deleteOwnAccount } = await import("@/lib/phone-account.server");
    await deleteOwnAccount("reader-1");
    expect(admin.removed).toEqual([["reader-1/avatar"]]);
    expect(admin.deleted).toEqual(["reader-1"]);
  });

  it("refuses editorial team accounts and accounts with articles", async () => {
    const { deleteOwnAccount } = await import("@/lib/phone-account.server");
    admin.roles = [{ id: "r" }];
    await expect(deleteOwnAccount("writer-1")).rejects.toMatchObject({ status: 409 });
    admin.roles = [];
    admin.articles = [{ id: "a" }];
    await expect(deleteOwnAccount("writer-2")).rejects.toMatchObject({ status: 409 });
    expect(admin.deleted).toEqual([]);
  });
});
