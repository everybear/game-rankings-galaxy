import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ account: vi.fn(), from: vi.fn() }));
vi.mock("@/lib/achievement-account.server", () => ({ optionalAccountId: mocks.account }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { saveQuickRating } from "@/lib/ratings.server";

const rating = { articleId: "11111111-1111-4111-8111-111111111111", entryTitle: "Alpha", voter: "22222222-2222-4222-8222-222222222222", rating: 5 };

describe("rating a game needs an account", () => {
  beforeEach(() => vi.resetAllMocks());

  it("refuses a signed-out rating without reading or writing anything", async () => {
    mocks.account.mockResolvedValue(null);
    expect(await saveQuickRating(rating)).toEqual({ ok: false, reason: "signin" });
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("looks up and changes only the signed-in account's own rating", async () => {
    mocks.account.mockResolvedValue("account-1");
    const filters: [string, unknown][] = [];
    const update = { eq: (column: string, value: unknown) => { filters.push([column, value]); return update; }, then: (done: (r: { count: number; error: null }) => unknown) => done({ count: 1, error: null }) };
    mocks.from.mockImplementation((table: string) => table === "articles"
      ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: rating.articleId, published: true, entries: [{ title: "Alpha" }] }, error: null }) }) }) }
      : { update: () => update });
    expect(await saveQuickRating(rating)).toEqual({ ok: true });
    expect(filters).toContainEqual(["user_id", "account-1"]);
    expect(filters.map(([column]) => column)).not.toContain("voter");
    expect(filters.map(([column]) => column)).not.toContain("rater_hash");
  });
});
