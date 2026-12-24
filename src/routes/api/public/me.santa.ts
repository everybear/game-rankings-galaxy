import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost, apiPut } from "@/lib/api-route";
import { achievements, santaLadder } from "@/lib/achievements";

const isSantaKey = (key: unknown): key is (typeof santaLadder)[number] => santaLadder.some((step) => step === key);

export const Route = createFileRoute("/api/public/me/santa")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "startSantaRun",
        summary: "Tells the database Santa started running for the member, and answers how many Santa achievements are still to earn. A hit is saved only against a started run.",
        output: z.object({ remaining: z.number() }),
        handler: async ({ supabase, userId }) => {
          const earned = await supabase.from("achievements").select("key").eq("user_id", userId).in("key", [...santaLadder]);
          if (earned.error) throw earned.error;
          const remaining = santaLadder.filter((key) => !earned.data.some((row) => row.key === key)).length;
          if (remaining > 0) {
            const started = await supabase.rpc("start_santa_run");
            if (started.error) throw started.error;
          }
          return { remaining };
        },
      }),
      apiPut({
        name: "recordSantaHit",
        summary: "Saves one Santa hit for the member. The database picks the next Santa achievement, each once; the answer carries its words, or nothing when no new one was earned.",
        output: z.object({ earned: z.object({ kicker: z.string(), title: z.string(), message: z.string() }).nullable() }),
        handler: async ({ supabase }) => {
          const hit = await supabase.rpc("record_santa_hit");
          if (hit.error) throw hit.error;
          return { earned: isSantaKey(hit.data) ? { ...achievements[hit.data] } : null };
        },
      }),
    ),
  },
});
