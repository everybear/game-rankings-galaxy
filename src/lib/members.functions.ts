import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { deleteMemberSchema } from "./members";

export const deleteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => deleteMemberSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { deleteMemberAccount } = await import("./members.server");
    return deleteMemberAccount(context.supabase, context.userId, data);
  });