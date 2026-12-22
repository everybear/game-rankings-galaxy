import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ sender: vi.fn(), from: vi.fn() }));
vi.mock("@/lib/requester.server", () => ({ requesterHash: mocks.sender }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { savePrivacyRequest } from "@/lib/privacy.server";
import { DAILY_PRIVACY_REQUESTS, privacyRequestSchema } from "@/lib/privacy-rules";

const request = privacyRequestSchema.parse({ kind: "delete", message: "Please delete the ratings I gave." });

function database(count: number) {
  const insert = vi.fn(async () => ({ error: null }));
  mocks.from.mockReturnValue({ insert, select: () => ({ gte: () => ({ eq: async () => ({ count, error: null }) }) }) });
  return insert;
}

describe("daily privacy request limit", () => {
  beforeEach(() => vi.resetAllMocks());

  it("answers a sender over the limit like any other, and stores nothing", async () => {
    mocks.sender.mockResolvedValue("shared-network");
    const insert = database(DAILY_PRIVACY_REQUESTS);
    expect(await savePrivacyRequest(request)).toEqual({ ok: true });
    expect(insert).not.toHaveBeenCalled();
  });

  it("saves a request below the limit", async () => {
    mocks.sender.mockResolvedValue("shared-network");
    const insert = database(DAILY_PRIVACY_REQUESTS - 1);
    expect(await savePrivacyRequest(request)).toEqual({ ok: true });
    expect(insert).toHaveBeenCalledTimes(1);
  });
});
