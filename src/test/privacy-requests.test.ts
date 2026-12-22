import { describe, expect, it } from "vitest";
import { DAILY_PRIVACY_REQUESTS, privacyLimitNote, privacyRequestSchema } from "@/lib/privacy-rules";
import { formatTeamActivity } from "@/lib/writer";

describe("privacy requests from readers", () => {
  it("needs only a kind and a message: no email, no reply address, no browser number", () => {
    const parsed = privacyRequestSchema.parse({ kind: "delete", message: "Please delete the ratings I gave." });
    expect(parsed).toMatchObject({ replyTo: "", device: null, website: "" });
  });

  it("rejects an empty message and an unknown kind", () => {
    expect(privacyRequestSchema.safeParse({ kind: "delete", message: "   " }).success).toBe(false);
    expect(privacyRequestSchema.safeParse({ kind: "refund", message: "Please delete the ratings I gave." }).success).toBe(false);
  });

  it("accepts only a real browser number when one is attached", () => {
    const base = { kind: "delete", message: "Please delete the ratings I gave." };
    expect(privacyRequestSchema.safeParse({ ...base, device: "not-a-number" }).success).toBe(false);
    expect(privacyRequestSchema.safeParse({ ...base, device: "22222222-2222-4222-8222-222222222222" }).success).toBe(true);
  });

  it("tells readers about the daily limit", () => {
    expect(DAILY_PRIVACY_REQUESTS).toBe(3);
    expect(privacyLimitNote).toContain("up to 3 requests a day");
    expect(privacyLimitNote).toContain("sign in and send it again");
  });

  it("logs that a request was handled without the reader's words", () => {
    const entry = (action: string, subject: string) => ({ actor_name: "everybear", action, subject, details: "" });
    expect(formatTeamActivity(entry("privacy_request_resolved", "deletion"))).toBe("everybear marked a privacy request (deletion) as handled");
    expect(formatTeamActivity(entry("privacy_data_erased", "3 ratings, 1 suggestions"))).toBe("everybear deleted a reader's data on request (3 ratings, 1 suggestions)");
  });
});
