import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const count = z.number().int().nonnegative();
export const deleteMemberSchema = z.object({
  memberId: z.string().uuid(),
  confirmationEmail: z.string().trim().email(),
});
export const memberReportSchema = z.object({
  total: count, readers: count, team: count, recent: count, matched: count,
  rows: z.array(z.object({
    id: z.string(), email: z.string().nullable(), username: z.string().nullable(),
    joined: z.string(), lastSignIn: z.string().nullable(), confirmed: z.boolean(), isTeam: z.boolean(),
    favoriteGames: count, favoriteLists: count, lists: count, achievements: count,
  })),
});

export const membersQuery = (userId: string, search: string, page: number) => queryOptions({
  queryKey: ["team", "members", userId, search, page],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("member_report", { _search: search, _page: page });
    if (error) throw new Error("Members could not be loaded. Only team managers can access this report.");
    return memberReportSchema.parse(data);
  },
});