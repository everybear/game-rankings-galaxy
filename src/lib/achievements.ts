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
  santa_third: {
    kicker: "Hat trick",
    title: "Three hits. Santa has filed a complaint.",
    message: "This stopped being a lucky shot and became a grudge. He is no longer pretending it hurts, he is taking notes, and your name is now on a list that is not one of ours. Go read the winter game lists and give the man some peace.",
  },
  profile_handle: { kicker: "Identity", title: "Identity Crisis Averted", message: "You finally gave yourself a proper tag. Nobody has to call you anonymous reader number 4,812 anymore." },
  profile_bio: { kicker: "On the record", title: "The Manifesto", message: "You filled in your bio. Whether it is your top three RPGs or an unhinged rant about camera controls, it is on the record now." },
  favorite_first: { kicker: "Playing favorites", title: "First Love", message: "You saved your very first favorite. Admitting your taste in public is brave, especially if it is a farming simulator." },
  favorite_five: { kicker: "Growing collection", title: "Hoarder in Training", message: "Five games pinned to your wall. Your backlog is officially judging you, but at least your profile is taking shape." },
  favorite_list: { kicker: "Saved for later", title: "Bookmarks Are for Quitters", message: "You saved an entire list to your profile. Now you can find it later when you want to argue with our placements." },
  list_first: { kicker: "List maker", title: "Armchair Editor", message: "You started a game list of your own. Hand-picked favorites, a backlog, or your whole Steam library, it is officially on the record." },
  list_five: { kicker: "Five games deep", title: "Full Party", message: "One list, at least five games. Whether you chose every game or imported your Steam library, your collection is taking shape." },
  list_public: { kicker: "Out in the open", title: "Going Public", message: "You shared a list on your public profile. Other gamers can now browse it, whether you picked every game or brought your library over from Steam." },
  wishlist_ready: { kicker: "Dear Santa", title: "Nice List Material", message: "Your Christmas game wishlist has a game on it. Send it to whoever is doing the shopping, then practice looking surprised." },
  suggestion_first: { kicker: "Editorial interference", title: "Backseat Curator", message: "You sent the editorial team a game they missed. Your suggestion is in the queue waiting for an editor to either nod or sigh." },
  suggestion_approved: { kicker: "Editors agreed", title: "Front Seat Curator", message: "An editor read your suggestion and actually agreed. The game is on the list now, credited to you. Try not to be unbearable about it." },
  rating_three: { kicker: "A matter of taste", title: "Taste Critic", message: "Three different games rated. Whether the rankings move is another matter, but your opinions are officially taking up space." },
} as const;

/** Santa achievements in the order they are earned, one per hit; hits after the last earn nothing new. */
export const santaLadder = ["santa_hit", "santa_again", "santa_third"] as const;

export type AchievementKey = keyof typeof achievements;
export type AchievementRow = { id: string; key: string; created_at: string };

const isKey = (key: string): key is AchievementKey => Object.hasOwn(achievements, key);

/** Which Santa achievement a new hit earns: the next one on the ladder not yet earned, then nothing more. */
export function santaAchievementKey(earned: readonly string[]): AchievementKey | null {
  return santaLadder.find((key) => !earned.includes(key)) ?? null;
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

/** The achievement keys an account holds right now. */
export async function ownAchievementKeys(userId: string): Promise<string[]> {
  const { data, error } = await supabase.from("achievements").select("key").eq("user_id", userId).limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => row.key);
}

/**
 * The achievements to show in a popup after a list is saved: every one the save earned, and the wishlist
 * achievement every time a Christmas wishlist with games on it is saved (owner's request), wishlist first.
 */
export function achievementsToAnnounce(before: readonly string[], after: readonly string[], savedWishlistWithGames: boolean): AchievementKey[] {
  const fresh = [...new Set(after)].filter(isKey).filter((key) => !before.includes(key));
  const rest = fresh.filter((key) => key !== "wishlist_ready");
  const wishlist = after.includes("wishlist_ready") && (savedWishlistWithGames || fresh.includes("wishlist_ready"));
  return wishlist ? ["wishlist_ready", ...rest] : rest;
}

export const achievementsQuery = (userId: string, own = false) => queryOptions({
  queryKey: ["community", "achievements", userId, own],
  queryFn: async (): Promise<AchievementRow[]> => {
    if (own) {
      const sync = await supabase.rpc("sync_profile_achievements");
      if (sync.error) throw new Error(sync.error.message);
    }
    const { data, error } = await supabase.from("achievements").select("id,key,created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(200);
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

export type SuggestionNotice = { id: string; game_title: string; list_title: string; list_slug: string; approved_at: string };

/** The signed-in reader's approved suggestions they have not closed the notice for yet. */
export const suggestionNoticesQuery = (userId: string) => queryOptions({
  queryKey: ["community", "suggestion-notices", userId],
  staleTime: 5 * 60 * 1000,
  queryFn: async (): Promise<SuggestionNotice[]> => {
    const { data, error } = await supabase.rpc("my_suggestion_notices");
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

export async function dismissSuggestionNotice(id: string): Promise<void> {
  const { error } = await supabase.rpc("dismiss_suggestion_notice", { _id: id });
  if (error) throw new Error(error.message);
}

/** Tells the database that Santa started running for the signed-in person. A hit is saved only against a started run. */
export async function startSantaRun(): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    await supabase.rpc("start_santa_run");
  } catch {
    // Achievements are a bonus; never block Santa on them.
  }
}

/** True once a signed-in visitor has earned all three Santa achievements. */
export async function hasAllSantaAchievements(): Promise<boolean> {
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return false;
    const { data: rows, error } = await supabase
      .from("achievements")
      .select("key")
      .eq("user_id", data.session.user.id)
      .in("key", [...santaLadder]);
    if (error || !rows) return false;
    return santaAchievementKey(rows.map((row) => row.key)) === null;
  } catch {
    return false;
  }
}

/** Adds a Santa hit to the signed-in person's thread. The database picks the next achievement on the ladder, each once; the browser cannot choose one. Signed-out visitors and failures are ignored: the shot still works. */
export async function saveSantaShot(): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    await supabase.rpc("record_santa_hit");
  } catch {
    // Achievements are a bonus; never block Santa on them.
  }
}
