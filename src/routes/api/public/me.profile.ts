import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPut } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/me/profile")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "saveMyProfile",
        summary: "Saves the member's gamer username; a taken username answers 409.",
        // Same rule as the website's usernameSchema: 3 to 24 lowercase letters, numbers or underscores.
        input: z.object({ username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/) }),
        output: z.object({ username: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const existing = await supabase.from("community_members").select("user_id").eq("user_id", userId).maybeSingle();
          if (existing.error) throw existing.error;
          const saved = existing.data
            ? await supabase.from("community_members").update({ username: input.username }).eq("user_id", userId)
            : await supabase.from("community_members").insert({ user_id: userId, username: input.username });
          if (saved.error) throw saved.error;
          return { username: input.username };
        },
      }),
    ),
  },
});
