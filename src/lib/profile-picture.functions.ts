import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/);

export const getProfilePicture = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ username }).parse(d))
  .handler(async ({ data }) => {
    const { publicProfilePicture } = await import("./profile-picture.server");
    return publicProfilePicture(data.username);
  });

export const setProfilePicture = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ enabled: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { saveProfilePicture } = await import("./profile-picture.server");
    return saveProfilePicture(context.userId, data.enabled);
  });
