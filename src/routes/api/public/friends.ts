import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PhoneMember } from "@/lib/api-schemas/friends";
import { splitFriendships } from "@/lib/phone-friends";

export const Route = createFileRoute("/api/public/friends")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listFriends",
        summary: "The member's friend requests, friends, sent requests and blocked gamers.",
        output: z.object({ requests: z.array(PhoneMember), friends: z.array(PhoneMember), sent: z.array(PhoneMember), blocked: z.array(PhoneMember) }),
        handler: async ({ supabase, userId }) => {
          const [rows, blocked] = await Promise.all([
            supabase
              .from("friendships")
              .select("requester_id, addressee_id, status, created_at, requester:community_members!friendships_requester_id_fkey(username), addressee:community_members!friendships_addressee_id_fkey(username)")
              .order("created_at", { ascending: false }).order("requester_id").order("addressee_id").limit(1000),
            supabase.rpc("my_blocked_members"),
          ]);
          if (rows.error) throw rows.error;
          if (blocked.error) throw blocked.error;
          return { ...splitFriendships(rows.data, userId), blocked: blocked.data.filter((b) => b.username).map((b) => ({ userId: b.user_id, username: b.username })) };
        },
      }),
      apiPost({
        name: "requestFriend",
        summary: "Sends a friend request; when that gamer already asked the member, it accepts theirs instead.",
        input: z.object({ userId: z.uuid() }),
        output: z.object({ /** True when the two are friends now, false while the request waits for an answer. */ friends: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.userId === userId) throw apiError(400, "You cannot friend yourself.");
          const { error } = await supabase.from("friendships").insert({ requester_id: userId, addressee_id: input.userId });
          if (!error) return { friends: false };
          // Friendships hang off the member's profile, which exists once a gamer username is saved.
          if (error.code === "23503") throw apiError(409, "Choose a gamer username first.");
          if (error.code !== "23505") throw error;
          // A link between the two exists already: accept a request waiting for the member, otherwise leave it as it is.
          const accepted = await supabase.from("friendships").update({ status: "accepted" }).eq("requester_id", input.userId).eq("addressee_id", userId).eq("status", "pending").select("status");
          if (accepted.error) throw accepted.error;
          if (accepted.data.length) return { friends: true };
          const existing = await supabase.from("friendships").select("status").or(`and(requester_id.eq.${userId},addressee_id.eq.${input.userId}),and(requester_id.eq.${input.userId},addressee_id.eq.${userId})`).maybeSingle();
          if (existing.error) throw existing.error;
          return { friends: existing.data?.status === "accepted" };
        },
      }),
    ),
  },
});
