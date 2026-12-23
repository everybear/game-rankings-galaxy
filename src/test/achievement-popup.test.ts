import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { achievementsToAnnounce } from "@/lib/achievements";

describe("achievements shown after a list is saved", () => {
  it("shows what the save earned and nothing held before", () => {
    expect(achievementsToAnnounce(["profile_handle"], ["profile_handle", "list_first", "list_five"], false)).toEqual(["list_first", "list_five"]);
  });

  it("shows nothing when an ordinary list save earns nothing new", () => {
    expect(achievementsToAnnounce(["list_first"], ["list_first"], false)).toEqual([]);
  });

  it("shows the wishlist achievement every time a wishlist with games is saved, first", () => {
    expect(achievementsToAnnounce(["wishlist_ready"], ["wishlist_ready"], true)).toEqual(["wishlist_ready"]);
    expect(achievementsToAnnounce([], ["list_first", "wishlist_ready"], true)).toEqual(["wishlist_ready", "list_first"]);
  });

  it("stays quiet for an empty wishlist and ignores unknown achievements", () => {
    expect(achievementsToAnnounce([], ["list_first"], false)).toEqual(["list_first"]);
    expect(achievementsToAnnounce(["list_first"], ["list_first", "mystery"], false)).toEqual([]);
  });
});
