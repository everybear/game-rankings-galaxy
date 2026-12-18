import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runImageCheck } from "./image-check.server";

/** A signed-in writer asks for one more batch of images to be tested; the dashboard repeats it until none remain. */
export const checkImagesNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ since: z.string().datetime().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isWriter, error } = await context.supabase.rpc("is_writer", { _user_id: context.userId });
    if (error || !isWriter) throw new Error("Only the writing team can run the image check.");
    return runImageCheck(data.since ? new Date(data.since).toISOString() : null);
  });
