import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { siteUrl } from "@/lib/phone-api";

export const Route = createFileRoute("/api/public/links")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getSiteLinks",
        summary: "Website addresses the app opens in a browser.",
        public: true,
        output: z.object({ siteUrl: z.string(), privacyUrl: z.string(), resetPasswordUrl: z.string(), accountUrl: z.string() }),
        handler: ({ request }) => {
          const site = siteUrl(request);
          return { siteUrl: site, privacyUrl: `${site}/privacy`, resetPasswordUrl: `${site}/reset-password`, accountUrl: `${site}/me` };
        },
      }),
    ),
  },
});
