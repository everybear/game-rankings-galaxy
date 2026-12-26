import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneStreamItem } from "@/lib/api-schemas/friends";
import { toStreamItems } from "@/lib/phone-friends";

export const Route = createFileRoute("/api/public/friend-stream")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getFriendStream",
        summary: "The newest things the member's accepted friends share: lists, ratings, favorite games and achievements.",
        output: z.object({ items: z.array(PhoneStreamItem) }),
        handler: async ({ supabase }) => {
          // Runs as the caller, so only friends' shared items the caller may read come back.
          const { data, error } = await supabase.rpc("friend_stream", { _limit: 40 });
          if (error) throw error;
          return { items: toStreamItems(data) };
        },
      }),
    ),
  },
});
