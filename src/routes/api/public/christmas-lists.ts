import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneListCard } from "@/lib/api-schemas/phone";
import { christmasPicks } from "@/lib/home-lists";
import { listCardColumns, toListCard } from "@/lib/phone-api";

export const Route = createFileRoute("/api/public/christmas-lists")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listChristmasLists",
        summary: "The weird Christmas lists pinned to their own row in December, newest first. The phone decides by its own calendar whether to show them.",
        public: true,
        output: z.object({ heading: z.string(), lists: z.array(PhoneListCard) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase.from("articles").select(listCardColumns).eq("published", true).in("slug", [...christmasPicks])
            .order("published_at", { ascending: false }).order("id");
          if (error) throw error;
          return { heading: "Christmas, the weird way", lists: data.map(toListCard) };
        },
      }),
    ),
  },
});
