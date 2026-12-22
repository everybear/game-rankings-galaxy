import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { steamBacks } from "./steam-link-rules";
import { completeSteamLink, steamLinkAddress, syncSteam } from "./steam-link.server";

export const startSteamLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ origin: z.string().max(200), back: z.enum(steamBacks) }).parse(d))
  .handler(async ({ data, context }) => steamLinkAddress(context.userId, data.origin, data.back));

export const finishSteamLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: z.string().min(20).max(2000) }).parse(d))
  .handler(async ({ data, context }) => completeSteamLink(context.userId, data.code));

export const refreshSteam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => syncSteam(context.userId));
