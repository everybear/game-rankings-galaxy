import { createFileRoute } from "@tanstack/react-router";
import { twitchReturnAddress } from "@/lib/twitch-link.server";

// Twitch sends readers back here. Our signed state and PKCE verifier must check out, then Twitch itself
// confirms the authorization code and account. This public handler saves nothing and returns no private data.
export const Route = createFileRoute("/api/public/twitch/callback")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        let location = "/me#twitch=failed";
        try {
          location = await twitchReturnAddress(new URL(request.url));
        } catch (error) {
          console.error("twitch callback failed", error instanceof Error ? error.message : error);
        }
        return new Response(null, { status: 302, headers: { location, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
      },
    },
  },
});
