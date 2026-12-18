import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { runImageCheck } from "@/lib/image-check.server";

// Called by the hourly schedule. Each call tests the images that have waited longest.
export const Route = createFileRoute("/api/public/image-check")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        try {
          return Response.json(await runImageCheck(null));
        } catch (error) {
          console.error("image check failed", error instanceof Error ? error.message : error);
          return Response.json({ error: "Image check failed" }, { status: 500 });
        }
      },
    },
  },
});
