import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { findNewReleases } from "./new-releases.server";

/** A signed-in writer asks which recent Steam chart games the directory lacks. */
export const newReleasesToConsider = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isWriter, error } = await context.supabase.rpc("is_writer", { _user_id: context.userId });
    if (error || !isWriter) throw new Error("Only the writing team can see new releases to consider.");
    return findNewReleases(context.supabase);
  });
