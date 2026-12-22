import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { STEAM_ACHIEVEMENT_GAMES, steamBacks } from "./steam-link-rules";
import { completeSteamLink, importSteamAchievements, steamLinkAddress, syncSteam } from "./steam-link.server";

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

const achievementChoice = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("off") }),
  z.object({ mode: z.literal("recent") }),
  z.object({ mode: z.literal("picked"), apps: z.array(z.number().int().positive().max(2147483646)).min(1).max(STEAM_ACHIEVEMENT_GAMES) }),
]);

export const saveSteamAchievements = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => achievementChoice.parse(d))
  .handler(async ({ data, context }) => importSteamAchievements(context.userId, data));
