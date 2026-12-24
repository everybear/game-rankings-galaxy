import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ account: vi.fn(), from: vi.fn(), notify: vi.fn() }));
vi.mock("@lovable.dev/email-js", () => ({ notifyOwner: mocks.notify }));
vi.mock("@/lib/achievement-account.server", () => ({ optionalAccountId: mocks.account }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { saveDirectoryRequest } from "@/lib/directory-requests.server";
import { DAILY_DIRECTORY_REQUESTS, directoryRequestSchema } from "@/lib/directory-request-rules";

const request = directoryRequestSchema.parse({ title: "Chicken Police" });

/** A directory holding `game`, and a requests table reporting `count` rows from the caller in the last day. */
function database(count: number, game: { slug: string; title: string } | null = null) {
  const insert = vi.fn(async (_row: { title: string; user_id: string; requested_by: string }) => ({ error: null }));
  const games = { eq: () => games, not: () => games, ilike: () => games, order: () => games, limit: async () => ({ data: game ? [game] : [], error: null }) };
  mocks.from.mockImplementation((table: string) => table === "games" ? { select: () => games }
    : table === "community_members" ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { username: "pixelfox" }, error: null }) }) }) }
    : { insert, select: () => ({ gte: () => ({ eq: async () => ({ count, error: null }) }) }) });
  return { insert };
}

describe("asking for a game the directory lacks", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.notify.mockResolvedValue({ sent: true }); });

  it("takes only a game name", () => {
    expect(Object.keys(directoryRequestSchema.parse({ title: " Okami ", storeUrl: "https://example.com" })).sort()).toEqual(["title", "website"]);
    expect(directoryRequestSchema.safeParse({ title: " " }).success).toBe(false);
  });

  it("needs a signed-in account and stores nothing without one", async () => {
    mocks.account.mockResolvedValue(null);
    const db = database(0);
    expect(await saveDirectoryRequest(request)).toEqual({ ok: false, reason: "signin" });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("points to the game's page when the directory already has it", async () => {
    mocks.account.mockResolvedValue("account-1");
    const db = database(0, { slug: "chicken-police", title: "Chicken Police" });
    expect(await saveDirectoryRequest(request)).toEqual({ ok: false, reason: "exists", slug: "chicken-police", title: "Chicken Police" });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("limits requests per account per day", async () => {
    mocks.account.mockResolvedValue("account-1");
    const db = database(DAILY_DIRECTORY_REQUESTS);
    expect(DAILY_DIRECTORY_REQUESTS).toBe(5);
    expect(await saveDirectoryRequest(request)).toEqual({ ok: false, reason: "limit" });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("saves the name with the verified account and the reader's own username", async () => {
    mocks.account.mockResolvedValue("account-1");
    const db = database(0);
    expect(await saveDirectoryRequest(request)).toEqual({ ok: true });
    expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({ title: "Chicken Police", user_id: "account-1", requested_by: "pixelfox" }));
    expect(mocks.notify).toHaveBeenCalledTimes(1);
  });
});
