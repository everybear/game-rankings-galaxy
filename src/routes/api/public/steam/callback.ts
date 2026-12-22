import { createFileRoute } from "@tanstack/react-router";
import { steamReturnAddress } from "@/lib/steam-link.server";

// Steam sends readers back here after they sign in on Steam's own site. The handler trusts nothing in the
// address until our own signed `state` checks out and Steam confirms its answer; it saves and returns no data.
export const Route = createFileRoute("/api/public/steam/callback")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        let location = "/me#steam=failed";
        try {
          location = await steamReturnAddress(new URL(request.url));
        } catch (error) {
          console.error("steam callback failed", error instanceof Error ? error.message : error);
        }
        return new Response(null, { status: 302, headers: { location, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
      },
    },
  },
});
