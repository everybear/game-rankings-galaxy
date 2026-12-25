import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ from: vi.fn(), fetch: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { fillPlayTags, storePlayTags } from "@/lib/play-tags.server";

function chain(answer: unknown) {
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "eq", "not", "is", "order", "limit", "update"]) {
    builder[method] = vi.fn(() => builder);
  }
  builder["then"] = (resolve: (value: unknown) => unknown) => Promise.resolve(answer).then(resolve);
  return builder;
}

describe("automatic official play facts", () => {
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", mocks.fetch);
  });
  it("saves verified facts and the check time for a newly added game", async () => {
    const pending = chain({ data: [{ id: "game", steam_app_id: 620 }], error: null });
    const update = chain({ data: [{ id: "game" }], error: null });
    mocks.from.mockReturnValueOnce(pending).mockReturnValueOnce(update);
    mocks.fetch.mockResolvedValue({ ok: true, json: async () => ({ "620": { success: true, data: { categories: [{ id: 2 }, { id: 38 }] } } }) });
    expect(await fillPlayTags()).toBe(1);
    expect(update["update"]).toHaveBeenCalledWith({ play_tags: ["solo", "online-coop"], play_checked_at: expect.any(String) });
    expect(update["is"]).toHaveBeenCalledWith("play_checked_at", null);
  });
  it("leaves unavailable games unchecked without interrupting the caller", async () => {
    mocks.from.mockReturnValue(chain({ data: [{ id: "game", steam_app_id: 620 }], error: null }));
    mocks.fetch.mockRejectedValue(new Error("Steam unavailable"));
    expect(await fillPlayTags()).toBe(0);
    expect(mocks.from).toHaveBeenCalledTimes(1);
  });
  it("does not turn missing categories or failed answers into verified empty facts", () => {
    expect(storePlayTags({ "620": { success: false } }, 620)).toBeNull();
    expect(storePlayTags({ "620": { success: true, data: {} } }, 620)).toBeNull();
    expect(storePlayTags({ "620": { success: true, data: { categories: [{ id: "2" }] } } }, 620)).toBeNull();
    expect(storePlayTags({ "620": { success: true, data: { categories: [] } } }, 620)).toEqual([]);
  });
  it("contains database failures too", async () => {
    mocks.from.mockImplementationOnce(() => { throw new Error("unavailable"); });
    expect(await fillPlayTags()).toBe(0);
  });
});