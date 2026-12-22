import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const twitchLinkQuery = (userId: string) => queryOptions({
  queryKey: ["community", "twitch-link", userId],
  queryFn: async () => {
    const { data, error } = await supabase.from("twitch_links").select("user_id, twitch_user_id, login, display_name, show_on_profile, linked_at").eq("user_id", userId).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },
});

export const twitchBadgeQuery = (userId: string) => queryOptions({
  queryKey: ["community", "twitch-badge", userId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("member_twitch_badge", { _user: userId }).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },
});
