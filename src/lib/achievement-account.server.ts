import { getRequestHeader } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Optional verified identity. Callers decide what a missing account means; ratings and suggestions refuse without one. */
export async function optionalAccountId(): Promise<string | null> {
  try {
    const header = getRequestHeader("authorization");
    const token = header?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!token) return null;
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    return error ? null : data.user?.id ?? null;
  } catch {
    return null;
  }
}