import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneMember } from "@/lib/api-schemas/friends";
import { usernameTerm } from "@/lib/phone-friends";

export const Route = createFileRoute("/api/public/members")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "findMembers",
        summary: "Gamers whose username contains the typed text; two characters at least.",
        input: z.object({ q: z.string().max(60) }),
        output: z.object({ members: z.array(PhoneMember) }),
        handler: async ({ input, supabase, userId }) => {
          const term = usernameTerm(input.q);
          if (term.replace(/\\/g, "").length < 2) return { members: [] };
          const { data, error } = await supabase.from("community_members").select("user_id, username").neq("username", "").neq("user_id", userId).ilike("username", `%${term}%`).order("username").order("user_id").limit(20);
          if (error) throw error;
          return { members: data.map((m) => ({ userId: m.user_id, username: m.username })) };
        },
      }),
    ),
  },
});
