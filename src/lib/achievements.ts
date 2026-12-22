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

/** Which Santa achievement a new hit earns: the Bullseye first, then the repeat once, then nothing more. */
export function santaAchievementKey(earned: readonly string[]): AchievementKey | null {
  if (!earned.includes("santa_hit")) return "santa_hit";
  return earned.includes("santa_again") ? null : "santa_again";
}

/** Turns saved rows into thread posts, newest first, showing each achievement once (the first time it was earned) and skipping anything unknown. */
export function achievementThread(rows: readonly AchievementRow[]) {
  const oldestFirst = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const seen = new Set<string>();
  const posts = oldestFirst.flatMap((row) => {
    if (!isKey(row.key) || seen.has(row.key)) return [];
    seen.add(row.key);
    return [{ id: row.id, key: row.key, at: row.created_at, ...achievements[row.key] }];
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

/** Adds a Santa hit to the signed-in person's thread, each achievement once. Signed-out visitors and failures are ignored: the shot still works. */
export async function saveSantaShot(): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return;
    const earlier = await supabase.from("achievements").select("key").eq("user_id", userId).in("key", ["santa_hit", "santa_again"]);
    if (earlier.error) return;
    const key = santaAchievementKey(earlier.data.map((row) => row.key));
    // The database also refuses a second copy of the same achievement.
    if (key) await supabase.from("achievements").insert({ user_id: userId, key });
  } catch {
    // Achievements are a bonus; never block Santa on them.
  }
}
