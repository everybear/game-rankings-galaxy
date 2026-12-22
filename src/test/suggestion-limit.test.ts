import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ account: vi.fn(), sender: vi.fn(), from: vi.fn() }));
vi.mock("@/lib/achievement-account.server", () => ({ optionalAccountId: mocks.account }));
vi.mock("@/lib/requester.server", () => ({ requesterHash: mocks.sender }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { saveGameSuggestion } from "@/lib/suggestions.server";
import { DAILY_SUGGESTION_LIMIT, gameSuggestionSchema } from "@/lib/suggestion-rules";

const suggestion = gameSuggestionSchema.parse({
  articleId: "11111111-1111-4111-8111-111111111111",
  device: "22222222-2222-4222-8222-222222222222",
  title: "Bravo",
  reason: "It fits this list better than most of the picks.",
});

/** A published list, and a suggestions table that reports `count` recent rows for whichever column is filtered. */
function database(count: number, saveError: { code: string; message: string } | null = null) {
  const filters: string[] = [];
  const insert = vi.fn(async () => ({ error: saveError }));
  mocks.from.mockImplementation((table: string) => table === "articles"
    ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: suggestion.articleId, published: true, entries: [{ title: "Alpha" }] }, error: null }) }) }) }
    : { insert, select: () => ({ gte: () => ({ eq: async (column: string) => { filters.push(column); return { count, error: null }; } }) }) });
  return { filters, insert };
}

describe("daily suggestion limit", () => {
  beforeEach(() => vi.resetAllMocks());

  it("does not tell a signed-out reader that their network reached the limit, and stores nothing", async () => {
    mocks.account.mockResolvedValue(null);
    mocks.sender.mockResolvedValue("shared-network");
    const db = database(DAILY_SUGGESTION_LIMIT);
    expect(await saveGameSuggestion(suggestion)).toEqual({ ok: true });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("tells a signed-in reader about their own limit, counted by account and not by network", async () => {
    mocks.account.mockResolvedValue("account-1");
    mocks.sender.mockResolvedValue("shared-network");
    const db = database(DAILY_SUGGESTION_LIMIT);
    expect(await saveGameSuggestion(suggestion)).toEqual({ ok: false, reason: "limit" });
    expect(db.filters).toEqual(["user_id"]);
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("does not tell anyone that another reader already suggested the same game", async () => {
    for (const account of [null, "account-1"]) {
      mocks.account.mockResolvedValue(account);
      mocks.sender.mockResolvedValue("shared-network");
      database(0, { code: "23505", message: "duplicate key" });
      expect(await saveGameSuggestion(suggestion)).toEqual({ ok: true });
    }
  });

  it("saves a suggestion below the limit", async () => {
    mocks.account.mockResolvedValue(null);
    mocks.sender.mockResolvedValue("shared-network");
    const db = database(DAILY_SUGGESTION_LIMIT - 1);
    expect(await saveGameSuggestion(suggestion)).toEqual({ ok: true });
    expect(db.insert).toHaveBeenCalledTimes(1);
    expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({ store_url: "" }));
  });
});
