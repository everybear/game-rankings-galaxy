import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const contactSchema = z.object({
  username: z.string().trim().max(80, "Keep your username under 80 characters").default(""),
  replyEmail: z.string().trim().min(1, "Enter your email address").email("Enter a valid email address").max(254),
  subject: z.string().trim().min(3, "Add a subject of at least 3 characters").max(150),
  message: z.string().trim().min(10, "Write a message of at least 10 characters").max(3000),
  website: z.string().max(200).default(""),
});
export type ContactInput = z.infer<typeof contactSchema>;
export type ContactResult = { ok: true } | { ok: false };

export const contactCountQuery = () => queryOptions({
  queryKey: ["team", "contact", "count"],
  queryFn: async () => {
    const { count, error } = await supabase.from("contact_messages").select("id", { head: true, count: "exact" }).eq("status", "new");
    if (error) throw new Error("Contact messages could not be loaded.");
    return count ?? 0;
  },
});

export const contactMessagesQuery = (page: number) => queryOptions({
  queryKey: ["team", "contact", "messages", page],
  queryFn: async () => {
    const rows: { id: string; username: string; reply_email: string; subject: string; message: string; status: string; created_at: string }[] = [];
    let total = 0;
    while (rows.length < 20) {
      const offset = (page - 1) * 20 + rows.length;
      const { data, error, count } = await supabase.from("contact_messages")
        .select("id, username, reply_email, subject, message, status, created_at", { count: "exact" })
        .order("created_at", { ascending: false }).order("id", { ascending: false })
        .range(offset, (page - 1) * 20 + 19);
      if (error) throw new Error("Contact messages could not be loaded. Please try again.");
      total = count ?? 0;
      if (!data?.length) break;
      rows.push(...data);
      if (offset + data.length >= total) break;
    }
    return { rows, total, pages: Math.max(1, Math.ceil(total / 20)) };
  },
});