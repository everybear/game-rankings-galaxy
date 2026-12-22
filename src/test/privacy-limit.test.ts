import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ sender: vi.fn(), marker: vi.fn(), account: vi.fn(), from: vi.fn() }));
vi.mock("@/lib/requester.server", () => ({ requesterHash: mocks.sender, accountMarker: mocks.marker }));
vi.mock("@/lib/achievement-account.server", () => ({ optionalAccountId: mocks.account }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { savePrivacyRequest } from "@/lib/privacy.server";
import { DAILY_PRIVACY_REQUESTS, SIGNED_OUT_DAILY_PRIVACY_REQUESTS, privacyRequestSchema } from "@/lib/privacy-rules";

const request = privacyRequestSchema.parse({ kind: "delete", message: "Please delete the ratings I gave." });

/** `counts` maps a sender marker to how many requests it sent today. */
function database(counts: Record<string, number>) {
  const insert = vi.fn(async (_row: { requester_hash: string | null }) => ({ error: null }));
  mocks.from.mockReturnValue({ insert, select: () => ({ gte: () => ({ eq: async (_c: string, marker: string) => ({ count: counts[marker] ?? 0, error: null }) }) }) });
  return insert;
}

describe("daily privacy request limit", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.sender.mockResolvedValue("shared-network");
    mocks.marker.mockResolvedValue("account-marker");
    mocks.account.mockResolvedValue(null);
  });

  it("still saves a signed-out request after three others came from the same network", async () => {
    const insert = database({ "shared-network": DAILY_PRIVACY_REQUESTS });
    expect(await savePrivacyRequest(request)).toEqual({ ok: true });
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it("answers a signed-out sender over the network allowance like any other, and stores nothing", async () => {
    const insert = database({ "shared-network": SIGNED_OUT_DAILY_PRIVACY_REQUESTS });
    expect(await savePrivacyRequest(request)).toEqual({ ok: true });
    expect(insert).not.toHaveBeenCalled();
  });

  it("saves an account's request even when its network has used up the signed-out allowance", async () => {
    mocks.account.mockResolvedValue("account-1");
    const insert = database({ "shared-network": SIGNED_OUT_DAILY_PRIVACY_REQUESTS });
    expect(await savePrivacyRequest(request)).toEqual({ ok: true });
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert.mock.calls[0]?.[0].requester_hash).toBe("account-marker");
    expect(mocks.sender).not.toHaveBeenCalled();
  });

  it("tells an account when it has reached its own three a day", async () => {
    mocks.account.mockResolvedValue("account-1");
    const insert = database({ "account-marker": DAILY_PRIVACY_REQUESTS });
    expect(await savePrivacyRequest(request)).toEqual({ ok: false, reason: "limit" });
    expect(insert).not.toHaveBeenCalled();
  });
});
