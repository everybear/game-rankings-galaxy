import { describe, expect, it, vi } from "vitest";
import { contactSchema } from "@/lib/contact";
import { saveContactMessage } from "@/lib/contact.server";

const { insert, from } = vi.hoisted(() => {
  const insert = vi.fn();
  return { insert, from: vi.fn(() => ({ insert })) };
});
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from } }));
const valid = { subject: "A list correction", message: "Please check the platform for this game.", replyEmail: "reader@example.com" };
describe("contact messages", () => {
  it("requires a meaningful subject and message", () => {
    expect(contactSchema.safeParse({ ...valid, subject: "  " }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, message: "short" }).success).toBe(false);
  });
  it("requires an email, including for direct server submissions", () => {
    const { replyEmail: _email, ...withoutEmail } = valid;
    expect(contactSchema.safeParse(withoutEmail).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, replyEmail: "" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, replyEmail: "   " }).success).toBe(false);
  });
  it("keeps the username optional and trims a valid email", () => {
    expect(contactSchema.parse({ ...valid, replyEmail: " reader@example.com " })).toMatchObject({ username: "", replyEmail: "reader@example.com" });
  });
  it("validates required email and field limits", () => {
    expect(contactSchema.safeParse({ ...valid, replyEmail: "invalid" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, replyEmail: "reader@example.com" }).success).toBe(true);
    for (const [field, length] of [["username", 81], ["subject", 151], ["message", 3001]] as const) {
      expect(contactSchema.safeParse({ ...valid, [field]: "x".repeat(length) }).success).toBe(false);
    }
  });
  it("stores dashboard messages only after the insert succeeds", async () => {
    insert.mockResolvedValueOnce({ error: null });
    expect(await saveContactMessage(contactSchema.parse(valid))).toEqual({ ok: true });
    expect(from).toHaveBeenCalledWith("contact_messages");
    expect(insert).toHaveBeenCalledWith({ username: "", reply_email: valid.replyEmail, subject: valid.subject, message: valid.message });
    insert.mockResolvedValueOnce({ error: { message: "failed" } });
    expect(await saveContactMessage(contactSchema.parse(valid))).toEqual({ ok: false });
  });
  it("does not store submissions with the hidden spam field filled", async () => {
    insert.mockClear();
    expect(await saveContactMessage(contactSchema.parse({ ...valid, website: "spam" }))).toEqual({ ok: true });
    expect(insert).not.toHaveBeenCalled();
  });
});