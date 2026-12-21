import type { ContactInput, ContactResult } from "./contact";

export async function saveContactMessage(input: ContactInput): Promise<ContactResult> {
  if (input.website) return { ok: true };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("contact_messages").insert({
    username: input.username,
    reply_email: input.replyEmail,
    subject: input.subject,
    message: input.message,
  });
  if (error) return { ok: false };
  return { ok: true };
}