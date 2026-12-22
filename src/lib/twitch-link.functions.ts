import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { twitchBacks } from "./twitch-link-rules";

export const startTwitchLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ origin: z.string().max(200), back: z.enum(twitchBacks) }).parse(d))
  .handler(async ({ data, context }) => {
    const { twitchLinkAddress } = await import("./twitch-link.server");
    return twitchLinkAddress(context.userId, data.origin, data.back);
  });

export const finishTwitchLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: z.string().min(20).max(4000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { completeTwitchLink } = await import("./twitch-link.server");
    return completeTwitchLink(context.userId, data.code);
  });
