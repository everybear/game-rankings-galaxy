import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { finishSteamLink, refreshSteam, startSteamLink } from "@/lib/steam-link.functions";
import { steamListGap, steamNote, type SteamBack } from "@/lib/steam-link-rules";
import { importSteamLibrary, steamBadgeQuery, steamLinkQuery, steamListQuery, steamListTitle, steamLogo, steamPicksQuery, steamProfileUrl, useSteamLibrary } from "@/lib/steam-link";
import { formatDate } from "@/lib/articles";
import { buttonClass } from "@/components/Community";
import { SteamAchievementChoice } from "@/components/SteamAchievements";

const textLink = "text-link underline visited:text-link-visited";
const quiet = "min-h-11 text-sm text-link underline disabled:opacity-50";

const problems: Record<string, string> = {
  expired: "That Steam sign-in ran out or was started from another account. Please try again.",
  taken: "That Steam account is already connected to another gameode account. Disconnect it there first.",
  unavailable: "Steam could not be connected right now. Please try again.",
  failed: "Steam did not confirm the sign-in, so nothing was connected. Please try again.",
};
const syncProblems: Record<string, string> = {
  wait: "Your Steam games were refreshed a moment ago. Try again in a couple of minutes.",
  off: "Your Steam account is connected. Reading game libraries is not switched on yet, so your games will appear once it is.",
  steam: "Steam did not answer. Please try again in a few minutes.",
  unavailable: "Your Steam games could not be saved. Please try again.",
  none: "Connect Steam first.",
};

/** Connect, refresh, share or disconnect a Steam account. Shown on the reader's own page and the writers' My profile tab. */
export function SteamConnection({ userId, back, hasProfile }: { userId: string; back: SteamBack; hasProfile: boolean }) {
  const qc = useQueryClient();
  const link = useQuery(steamLinkQuery(userId));
  const picks = useQuery({ ...steamPicksQuery(userId), enabled: !!link.data });
  const list = useQuery({ ...steamListQuery(userId), enabled: !!link.data });
  const [listPublic, setListPublic] = useState(false);
  const start = useServerFn(startSteamLink);
  const finish = useServerFn(finishSteamLink);
  const sync = useServerFn(refreshSteam);
  const box = useRef<HTMLDetailsElement>(null);
  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);
  const [steamTab, setSteamTab] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["community"] });

  const complete = useMutation({
    mutationFn: (code: string) => finish({ data: { code } }),
    onSuccess: (result) => {
      void refresh();
      if (!result.ok) return setNotice({ good: false, text: problems[result.reason] ?? problems["unavailable"]! });
      setNotice(result.sync.ok
        ? { good: true, text: `Steam connected. ${result.sync.kept} of your Steam games are available for your game lists.` }
        : { good: result.sync.reason === "off", text: result.sync.reason === "off" ? syncProblems["off"]! : `Steam connected. ${syncProblems[result.sync.reason] ?? ""}` });
    },
    onError: () => setNotice({ good: false, text: problems["unavailable"]! }),
  });
  const finishCode = complete.mutate;
  // Steam sends the reader back with the result after the # in the address, which is never sent to a server.
  useEffect(() => {
    const arrived = /^#steam=(.+)$/.exec(window.location.hash)?.[1];
    if (!arrived) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (box.current) { box.current.open = true; box.current.scrollIntoView(); }
    if (arrived === "failed") setNotice({ good: false, text: problems["failed"]! });
    else finishCode(arrived);
  }, [finishCode]);

  const begin = useMutation({
    mutationFn: async () => {
      const result = await start({ data: { origin: window.location.origin, back } });
      if (!result.ok) throw new Error("Steam sign-in can only be started from gameode.net.");
      // Steam's sign-in page refuses to open inside another page, so a framed preview opens it in a new tab.
      if (window.self !== window.top) setSteamTab(result.url);
      else window.location.assign(result.url);
    },
    onError: (error) => setNotice({ good: false, text: error instanceof Error ? error.message : problems["unavailable"]! }),
  });
  const again = useMutation({
    mutationFn: () => sync(),
    onSuccess: (result) => {
      void refresh();
      setNotice(result.ok ? { good: true, text: `Refreshed. ${result.kept} of your Steam games are available for your game lists.` } : { good: false, text: syncProblems[result.reason] ?? syncProblems["steam"]! });
    },
    onError: () => setNotice({ good: false, text: syncProblems["steam"]! }),
  });
  const show = useMutation({
    mutationFn: async (value: boolean) => {
      const { error } = await supabase.from("steam_links").update({ show_on_profile: value }).eq("user_id", userId);
      if (error) throw new Error("That could not be saved. Please try again.");
    },
    onSuccess: refresh,
    onError: (error) => setNotice({ good: false, text: error.message }),
  });
  const leave = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("steam_links").delete().eq("user_id", userId);
      if (error) throw new Error("Steam could not be disconnected. Please try again.");
    },
    onSuccess: () => { void refresh(); setNotice({ good: true, text: "Steam disconnected. Your Steam details, saved Steam games and Steam achievements were deleted from gameode." }); },
    onError: (error) => setNotice({ good: false, text: error.message }),
  });
  const makeList = useMutation({
    mutationFn: () => importSteamLibrary(userId, picks.data ?? [], listPublic),
    onSuccess: (result) => {
      void refresh();
      setNotice({ good: true, text: result.added ? `Added ${result.added} ${result.added === 1 ? "game" : "games"} to your ${result.isPublic ? "public" : "private"} list “${steamListTitle}”. You'll find it under My game lists.` : `Your “${steamListTitle}” list already has all of these games.` });
    },
    onError: (error) => setNotice({ good: false, text: error.message }),
  });

  const linked = link.data;
  const owned = picks.data?.length ?? 0;
  const steamList = list.data ?? null;
  const gap = steamListGap(steamList?.game_ids ?? null, (picks.data ?? []).map((p) => p.id));
  const toAdd = gap.missing;
  const canAdd = owned > 0 && hasProfile && !list.isPending && toAdd > 0;
  return (
    <details ref={box} id="steam-connection" className="mt-8 scroll-mt-24 rounded-sm border border-border p-5 sm:p-6">
      <summary className="min-h-11 cursor-pointer content-center text-sm font-bold">Steam connection{linked ? <span className="font-normal text-muted-foreground"> · connected{linked.persona_name ? ` as ${linked.persona_name}` : ""}</span> : null}</summary>
      <div className="mt-4 space-y-4 text-sm">
        {complete.isPending && <p role="status" className="text-muted-foreground">Connecting your Steam account…</p>}
        {notice && <p role={notice.good ? "status" : "alert"} className={notice.good ? "text-primary" : "text-destructive"}>{notice.text}</p>}
        {link.isPending ? <p className="text-muted-foreground">Checking your Steam connection…</p> : link.error ? <p role="alert">Your Steam connection could not be loaded. Please refresh.</p> : !linked ? (
          <>
            {steamTab ? <a href={steamTab} target="_blank" rel="noopener" className={buttonClass}>Continue on Steam in a new tab</a> : (
              <button type="button" disabled={begin.isPending || complete.isPending} onClick={() => begin.mutate()} aria-label="Sign in through Steam" className="inline-flex min-h-11 items-center gap-3 rounded-sm border border-border bg-muted/30 px-4 py-2.5 transition-colors hover:border-primary/60 disabled:opacity-50">
                <img src={steamLogo} alt="" width={76} height={23} className="shrink-0" />
                <span className="text-sm font-bold">Sign in</span>
              </button>
            )}
            <details className="max-w-2xl rounded-sm border border-border">
              <summary className="min-h-11 cursor-pointer content-center px-3 text-sm text-muted-foreground">What gameode saves from Steam</summary>
              <p className="px-3 pb-3 text-muted-foreground">We save your Steam account number, Steam name and picture. We also save which games you own, how long you played them, and which listed games are on your wishlist. If you choose to import Steam achievements, we save the ones you unlocked in the games you chose. Games you own that gameode does not list yet are saved for your lists by title, with nothing that connects them to you. They join the public game directory only after an editor approves them. We read this from Steam only when you connect or press Refresh, and only what your Steam privacy settings make public. Nothing is shown to anyone else unless you switch on the badge, and disconnecting deletes all of it. More in our <Link to="/privacy" hash="steam" className={textLink}>privacy policy</Link>.</p>
            </details>
            <p className="text-xs text-muted-foreground">You sign in on Steam's own site, and gameode never sees your Steam password. Steam is a trademark of Valve Corporation.</p>
          </>
        ) : (
          <>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
              {linked.avatar_url ? <img src={linked.avatar_url} alt="" width={48} height={48} loading="lazy" className="size-12 rounded-sm" /> : <span aria-hidden className="size-12 rounded-sm bg-muted" />}
              <div className="min-w-0">
                <p className="truncate font-bold">{linked.persona_name || "Your Steam account"}</p>
                <a href={steamProfileUrl(linked.steam_id)} target="_blank" rel="noopener" className={textLink}>View on Steam</a>
              </div>
            </div>
            {linked.library_status === "ok" && <p className="text-muted-foreground">{owned} of your {linked.owned_total.toLocaleString("en-US")} Steam games {owned === 1 ? "is" : "are"} available for your game lists. New titles join Discover games after editor approval.{linked.synced_at ? ` Last refreshed ${formatDate(linked.synced_at)}.` : ""}</p>}
            {linked.library_status === "private" && <p role="status" className="max-w-2xl text-muted-foreground">Steam did not share your games because your game details are private there. In Steam, open your profile, choose Edit Profile, then Privacy Settings, set Game details to Public, and press Refresh here.</p>}
            {(linked.library_status === "unavailable" || linked.library_status === "pending") && !notice && <p role="status" className="max-w-2xl text-muted-foreground">{syncProblems["off"]}</p>}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
              {canAdd && <button type="button" disabled={makeList.isPending} onClick={() => makeList.mutate()} className={buttonClass}>{makeList.isPending ? "Saving your list…" : steamList ? `Add ${toAdd} more Steam ${toAdd === 1 ? "game" : "games"} to my list` : `Make a list from my ${owned} Steam ${owned === 1 ? "game" : "games"}`}</button>}
              <button type="button" disabled={again.isPending} onClick={() => again.mutate()} className={quiet}>{again.isPending ? "Asking Steam…" : "Refresh from Steam"}</button>
            </div>
            {canAdd && !steamList?.is_public && <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={listPublic} onChange={(e) => setListPublic(e.target.checked)} className="size-5" />Show this list on my public profile</label>}
            {steamList && !canAdd && hasProfile && owned > 0 && <p data-testid="steam-list-done" className="max-w-2xl text-muted-foreground">Your list “{steamListTitle}” has all of these games. {steamList.is_public ? "It is shown on your public profile." : "It is private. To show it on your public profile, open it under My lists, choose Edit list and tick the box."}</p>}
            {owned > 0 && !hasProfile && <p className="text-muted-foreground">Choose a gamer username to turn your Steam games into a list.</p>}
            <SteamAchievementChoice key={`${linked.achievements_mode}-${linked.achievement_apps.join(",")}`} userId={userId} linked={linked} picks={picks.data ?? []} />
            <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={linked.show_on_profile} disabled={show.isPending} onChange={(e) => show.mutate(e.target.checked)} className="size-5" />Show a Steam badge on my public profile</label>
            <p className="text-xs text-muted-foreground">Off unless you tick the box. The badge shows your Steam name and picture with a link to your Steam profile. Your games and hours are never shown to others.</p>
            <button type="button" disabled={leave.isPending} onClick={() => { if (confirm("Disconnect Steam? Your Steam details, saved Steam games and Steam achievements will be deleted from gameode. Lists you already made stay.")) leave.mutate(); }} className="min-h-11 text-sm text-destructive underline">Disconnect Steam and delete my Steam data</button>
            <p className="text-xs text-muted-foreground">Steam information is provided as is, with no guarantee that it is complete or current. gameode is not associated with Valve Corp. Steam is a trademark of Valve Corporation.</p>
          </>
        )}
      </div>
    </details>
  );
}

/** "In your Steam library" for the signed-in reader's own games; nothing for anyone else. */
export function SteamOwned({ appId, className = "" }: { appId: number | null | undefined; className?: string }) {
  const library = useSteamLibrary();
  const note = appId ? steamNote(library.get(appId)) : null;
  return note ? <p data-testid="steam-owned" className={`text-xs font-bold text-primary ${className}`}>{note}</p> : null;
}

/** The Steam badge a member chose to show on their public profile. */
export function SteamBadge({ memberId }: { memberId: string }) {
  const badge = useQuery({ ...steamBadgeQuery(memberId), enabled: !!memberId });
  if (!badge.data) return null;
  return (
    <a href={steamProfileUrl(badge.data.steam_id)} target="_blank" rel="noopener" className="mt-4 inline-flex min-h-11 max-w-full items-center gap-3 rounded-sm border border-border px-3 text-sm hover:border-primary">
      {badge.data.avatar_url && <img src={badge.data.avatar_url} alt="" width={28} height={28} loading="lazy" className="size-7 shrink-0 rounded-sm" />}
      <span className="min-w-0 truncate">On Steam as <strong>{badge.data.persona_name || "this gamer"}</strong></span>
    </a>
  );
}
