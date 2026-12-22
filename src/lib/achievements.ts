import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Every achievement an account can earn. The winter page banner and the profile thread show the same words. */
export const achievements = {
  santa_hit: {
    kicker: "Nice shot",
    title: "Bullseye! You got Santa.",
    message: "Don’t get too proud. He’s already dusting himself off for another lap, so enjoy the winter game lists while he’s still pretending that hurt.",
  },
  santa_again: {
    kicker: "Back for seconds",
    title: "You got Santa again.",
    message: "He barely finished brushing off the snow from last time. Go browse the winter game lists before he takes you off the nice list for good.",
  },
} as const;

export type AchievementKey = keyof typeof achievements;
export type AchievementRow = { id: string; key: string; created_at: string };

const isKey = (key: string): key is AchievementKey => Object.hasOwn(achievements, key);

/** The first Santa hit on an account is the Bullseye; every later one is a repeat. */
export function santaAchievementKey(earned: readonly string[]): AchievementKey {
  return earned.includes("santa_hit") ? "santa_again" : "santa_hit";
}

/** Turns saved rows into thread posts, newest first, numbering repeat hits and skipping anything unknown. */
export function achievementThread(rows: readonly AchievementRow[]) {
  const oldestFirst = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const seen = new Map<string, number>();
  const posts = oldestFirst.flatMap((row) => {
    if (!isKey(row.key)) return [];
    const times = (seen.get(row.key) ?? 0) + 1;
    seen.set(row.key, times);
    return [{ id: row.id, key: row.key, at: row.created_at, times, ...achievements[row.key] }];
  });
  return posts.reverse();
}

export const achievementsQuery = (userId: string) => queryOptions({
  queryKey: ["community", "achievements", userId],
  queryFn: async (): Promise<AchievementRow[]> => {
    const { data, error } = await supabase.from("achievements").select("id,key,created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(200);
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

/** Adds a Santa hit to the signed-in person's thread. Signed-out visitors and failures are ignored: the shot still works. */
export async function saveSantaShot(): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return;
    const earlier = await supabase.from("achievements").select("key").eq("user_id", userId).eq("key", "santa_hit").limit(1);
    if (earlier.error) return;
    await supabase.from("achievements").insert({ user_id: userId, key: santaAchievementKey(earlier.data.map((row) => row.key)) });
  } catch {
    // Achievements are a bonus; never block Santa on them.
  }
}
