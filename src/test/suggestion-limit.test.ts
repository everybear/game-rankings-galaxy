import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ account: vi.fn(), from: vi.fn(), notify: vi.fn() }));
vi.mock("@lovable.dev/email-js", () => ({ notifyOwner: mocks.notify }));
vi.mock("@/lib/achievement-account.server", () => ({ optionalAccountId: mocks.account }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { saveGameSuggestion } from "@/lib/suggestions.server";
import { DAILY_SUGGESTION_LIMIT, gameSuggestionSchema } from "@/lib/suggestion-rules";

const suggestion = gameSuggestionSchema.parse({
  articleId: "11111111-1111-4111-8111-111111111111",
  device: "22222222-2222-4222-8222-222222222222",
  title: "Bravo",

});

/** A published list, a directory holding `game`, and a suggestions table that reports `count` recent rows for whichever column is filtered. */
function database(count: number, saveError: { code: string; message: string } | null = null, game: { id: string; title: string } | null = null) {
  const filters: string[] = [];
  const insert = vi.fn(async (_row: { id: string; store_url: string; title: string; game_id: string | null; reason: string; suggested_by: string }) => ({ error: saveError }));
  const games = { eq: () => games, not: () => games, ilike: () => games, order: () => games, limit: async () => ({ data: game ? [game] : [], error: null }), maybeSingle: async () => ({ data: game, error: null }) };
  mocks.from.mockImplementation((table: string) => table === "articles"
    ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: suggestion.articleId, title: "Best overlooked games", published: true, entries: [{ title: "Alpha" }] }, error: null }) }) }) }
    : table === "games" ? { select: () => games }
    : table === "community_members" ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { username: "pixelfox" }, error: null }) }) }) }
    : { insert, select: () => ({ gte: () => ({ eq: async (column: string) => { filters.push(column); return { count, error: null }; } }) }) });
  return { filters, insert };
}

describe("daily suggestion limit", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.notify.mockResolvedValue({ sent: true });
  });

  it("refuses a suggestion from someone who is not signed in, and stores nothing", async () => {
    mocks.account.mockResolvedValue(null);
    const db = database(0);
    expect(await saveGameSuggestion(suggestion)).toEqual({ ok: false, reason: "signin" });
    expect(mocks.from).not.toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
    expect(mocks.notify).not.toHaveBeenCalled();
  });

  it("tells a signed-in reader about their own limit, counted by account and not by network", async () => {
    mocks.account.mockResolvedValue("account-1");
    const db = database(DAILY_SUGGESTION_LIMIT);
    expect(await saveGameSuggestion(suggestion)).toEqual({ ok: false, reason: "limit" });
    expect(db.filters).toEqual(["user_id"]);
    expect(db.insert).not.toHaveBeenCalled();
    expect(mocks.notify).not.toHaveBeenCalled();
  });

  it("does not tell a reader that someone else already suggested the same game", async () => {
    mocks.account.mockResolvedValue("account-1");
    database(0, { code: "23505", message: "duplicate key" });
    expect(await saveGameSuggestion(suggestion)).toEqual({ ok: true });
    expect(mocks.notify).not.toHaveBeenCalled();
  });

  it("saves a suggestion below the limit", async () => {
    mocks.account.mockResolvedValue("account-1");
    const db = database(DAILY_SUGGESTION_LIMIT - 1);
    expect(await saveGameSuggestion(suggestion)).toEqual({ ok: true });
    expect(db.insert).toHaveBeenCalledTimes(1);
    expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({ store_url: "", user_id: "account-1" }));
    const saved = db.insert.mock.calls[0]?.[0];
    expect(mocks.notify).toHaveBeenCalledTimes(1);
    expect(mocks.notify).toHaveBeenCalledWith(
      { subject: "New gameode game suggestion", text: expect.stringContaining("Game: Bravo") },
      expect.objectContaining({ idempotencyKey: `game-suggestion-${saved?.id}` }),
    );
    expect(mocks.notify.mock.calls[0]?.[0].text).toContain("Best overlooked games");
    expect(mocks.notify.mock.calls[0]?.[0].text).toContain("https://gameode.net/dashboard");
    expect(mocks.notify.mock.calls[0]?.[0].text).not.toContain("account-1");
  });
  it("saves the directory's game and spelling, the reader's own username and no description", async () => {
    mocks.account.mockResolvedValue("account-1");
    const db = database(0, null, { id: "game-1", title: "BRAVO: Director's Cut" });
    expect(await saveGameSuggestion({ ...suggestion, title: "bravo: director's cut" })).toEqual({ ok: true });
    expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({ title: "BRAVO: Director's Cut", game_id: "game-1", reason: "", store_url: "", suggested_by: "pixelfox" }));
    expect(mocks.notify.mock.calls[0]?.[0].text).toContain("Already in the game directory");
  });

  it("saves a game the directory does not have by its typed name, for the editors to add", async () => {
    mocks.account.mockResolvedValue("account-1");
    const db = database(0);
    expect(await saveGameSuggestion(suggestion)).toEqual({ ok: true });
    expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({ title: "Bravo", game_id: null }));
    expect(mocks.notify.mock.calls[0]?.[0].text).toContain("Not in the game directory yet");
  });

  it("refuses a directory game that is already on the list", async () => {
    mocks.account.mockResolvedValue("account-1");
    const db = database(0, null, { id: "game-2", title: "Alpha" });
    expect(await saveGameSuggestion({ ...suggestion, title: "something else", gameId: "44444444-4444-4444-8444-444444444444" })).toEqual({ ok: false, reason: "listed" });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("does not email automated submissions", async () => {
    expect(await saveGameSuggestion({ ...suggestion, website: "bot" })).toEqual({ ok: true });
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.notify).not.toHaveBeenCalled();
  });

  it("keeps a saved suggestion when its email is not sent", async () => {
    mocks.account.mockResolvedValue("account-1");
    database(0);
    mocks.notify.mockResolvedValue({ sent: false, reason: "rate_limited" });
    expect(await saveGameSuggestion(suggestion)).toEqual({ ok: true });
    expect(mocks.notify).toHaveBeenCalledTimes(1);
  });

  it("does not email a failed save", async () => {
    mocks.account.mockResolvedValue("account-1");
    database(0, { code: "500", message: "save failed" });
    expect(await saveGameSuggestion(suggestion)).toEqual({ ok: false, reason: "unavailable" });
    expect(mocks.notify).not.toHaveBeenCalled();
  });
});
