import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { saveSteamAchievements } from "@/lib/steam-link.functions";
import { STEAM_ACHIEVEMENT_GAMES, type AchievementMode } from "@/lib/steam-link-rules";
import type { SteamPick } from "@/lib/steam-link";
import { formatDate } from "@/lib/articles";
import { buttonClass } from "@/components/Community";

type SteamLink = Database["public"]["Tables"]["steam_links"]["Row"];

const privateHelp = "Steam did not share your achievements because your Steam profile is private. In Steam, open your profile, choose Edit Profile, then Privacy Settings, set My profile and Game details to Public, and try again.";
const problems: Record<string, string> = {
  none: "Connect Steam first.",
  wait: "Your Steam achievements were updated a moment ago. Try again in a couple of minutes.",
  off: "Reading from Steam is not switched on yet. Please try again later.",
  steam: "Steam did not answer. Please try again in a few minutes.",
  private: privateHelp,
  empty: "Steam lists no games you played in the last two weeks. Choose Games I pick instead.",
  unavailable: "Your Steam achievements could not be saved. Please try again.",
};

/** Lets a connected reader bring their Steam achievements into their gameode feed: from recently played games or from games they pick. */
export function SteamAchievementChoice({ userId, linked, picks }: { userId: string; linked: SteamLink; picks: readonly SteamPick[] }) {
  const qc = useQueryClient();
  const save = useServerFn(saveSteamAchievements);
  const on = linked.achievements_mode === "recent" || linked.achievements_mode === "picked";
  const [mode, setMode] = useState<AchievementMode>(linked.achievements_mode === "picked" ? "picked" : "recent");
  const [apps, setApps] = useState<number[]>(linked.achievements_mode === "picked" ? linked.achievement_apps : []);
  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["community"] });
  // One entry per Steam game, even when the directory holds it twice.
  const games = picks.filter((p, i) => picks.findIndex((x) => x.app_id === p.app_id) === i);
  const full = apps.length >= STEAM_ACHIEVEMENT_GAMES;

  const run = useMutation({
    mutationFn: () => save({ data: mode === "picked" ? { mode, apps } : { mode } }),
    onSuccess: (result) => {
      void refresh();
      setNotice(result.ok
        ? { good: true, text: result.saved ? `Imported ${result.saved.toLocaleString("en-US")} Steam ${result.saved === 1 ? "achievement" : "achievements"} from ${result.games} ${result.games === 1 ? "game" : "games"}. They are in your Achievements feed.` : "Steam shared no unlocked achievements for those games yet." }
        : { good: false, text: problems[result.reason] ?? problems["steam"]! });
    },
    onError: () => setNotice({ good: false, text: problems["steam"]! }),
  });
  const remove = useMutation({
    mutationFn: () => save({ data: { mode: "off" } }),
    onSuccess: (result) => {
      void refresh();
      setApps([]);
      setNotice(result.ok ? { good: true, text: "Your Steam achievements were deleted from gameode." } : { good: false, text: problems["unavailable"]! });
    },
    onError: () => setNotice({ good: false, text: problems["unavailable"]! }),
  });
  const share = useMutation({
    mutationFn: async (value: boolean) => {
      const { error } = await supabase.from("steam_links").update({ achievements_public: value }).eq("user_id", userId);
      if (error) throw new Error("That could not be saved. Please try again.");
    },
    onSuccess: refresh,
    onError: (error) => setNotice({ good: false, text: error.message }),
  });
  const toggle = (app: number) => setApps((list) => (list.includes(app) ? list.filter((a) => a !== app) : list.length < STEAM_ACHIEVEMENT_GAMES ? [...list, app] : list));
  const busy = run.isPending || remove.isPending;

  return (
    <section aria-labelledby="steam-achievements" className="rounded-sm border border-border p-4">
      <h3 id="steam-achievements" className="font-bold">Steam achievements</h3>
      <p className="mt-1 max-w-2xl text-muted-foreground">Bring achievements you unlocked on Steam into your gameode Achievements feed. Only you see them unless you tick the box to share.</p>
      {notice && <p role={notice.good ? "status" : "alert"} className={`mt-3 ${notice.good ? "text-primary" : "text-destructive"}`}>{notice.text}</p>}
      {!notice && linked.achievements_status === "private" && <p role="status" className="mt-3 max-w-2xl text-muted-foreground">{privateHelp}</p>}
      <fieldset className="mt-3">
        <legend className="text-sm">Which games?</legend>
        <label className="flex min-h-11 items-center gap-3"><input type="radio" name="steam-achievement-mode" checked={mode === "recent"} onChange={() => setMode("recent")} className="size-5" />Recently played games <span className="text-muted-foreground">(last two weeks)</span></label>
        <label className="flex min-h-11 items-center gap-3"><input type="radio" name="steam-achievement-mode" checked={mode === "picked"} onChange={() => setMode("picked")} className="size-5" />Games I pick <span className="text-muted-foreground">(up to {STEAM_ACHIEVEMENT_GAMES})</span></label>
      </fieldset>
      {mode === "picked" && (games.length === 0 ? <p className="mt-2 text-muted-foreground">Your Steam games will appear here once Steam shares your library. Press Refresh from Steam above.</p> : (
        <div className="mt-2">
          <p className="text-xs text-muted-foreground">{apps.length} of {STEAM_ACHIEVEMENT_GAMES} picked · most played first</p>
          <ul aria-label="Pick Steam games" className="mt-2 max-h-64 overflow-y-auto overscroll-contain rounded-sm border border-border">
            {games.map((g) => {
              const chosen = apps.includes(g.app_id);
              return <li key={g.app_id} className="border-b border-border last:border-b-0"><label className="flex min-h-11 items-center gap-3 px-3"><input type="checkbox" checked={chosen} disabled={!chosen && full} onChange={() => toggle(g.app_id)} className="size-5 shrink-0" /><span className="min-w-0 truncate">{g.title}</span></label></li>;
            })}
          </ul>
        </div>
      ))}
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
        <button type="button" disabled={busy || (mode === "picked" && apps.length === 0)} onClick={() => run.mutate()} className={buttonClass}>{run.isPending ? "Asking Steam…" : on ? "Update Steam achievements" : "Import Steam achievements"}</button>
        {on && <button type="button" disabled={busy} onClick={() => { if (confirm("Delete your Steam achievements from gameode? Your Steam account is not changed.")) remove.mutate(); }} className="min-h-11 text-sm text-destructive underline disabled:opacity-50">Remove my Steam achievements</button>}
      </div>
      {on && (
        <>
          {linked.achievements_synced_at && <p className="mt-2 text-xs text-muted-foreground">Last updated {formatDate(linked.achievements_synced_at)}. Steam is asked only when you press the button.</p>}
          <label className="mt-2 flex min-h-11 items-center gap-3"><input type="checkbox" checked={linked.achievements_public} disabled={share.isPending} onChange={(e) => share.mutate(e.target.checked)} className="size-5" />Show my Steam achievements on my public profile</label>
          <p className="text-xs text-muted-foreground">Off unless you tick the box. You can also show them on a single list: open the list under My lists, choose Edit list and tick the Steam achievements box.</p>
        </>
      )}
    </section>
  );
}
