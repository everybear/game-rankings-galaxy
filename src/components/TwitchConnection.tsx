import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Twitch as TwitchIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { finishTwitchLink, startTwitchLink } from "@/lib/twitch-link.functions";
import { twitchBadgeQuery, twitchLinkQuery } from "@/lib/twitch-link";
import { twitchProfileUrl, type TwitchBack } from "@/lib/twitch-link-rules";
import { buttonClass } from "@/components/Community";

const textLink = "text-link underline visited:text-link-visited";
const quiet = "min-h-11 text-sm text-link underline disabled:opacity-50";
const problems: Record<string, string> = {
  expired: "That Twitch sign-in ran out or was started from another account. Please try again.",
  taken: "That Twitch account is already connected to another gameode account. Disconnect it there first.",
  unavailable: "Twitch could not be connected right now. Please try again.",
  failed: "Twitch did not confirm the sign-in, so nothing was connected. Please try again.",
};

/** Direct per-reader Twitch consent, public-badge choice and unlinking. No OAuth tokens are retained. */
export function TwitchConnection({ userId, back, hasProfile }: { userId: string; back: TwitchBack; hasProfile: boolean }) {
  const qc = useQueryClient();
  const link = useQuery(twitchLinkQuery(userId));
  const box = useRef<HTMLDetailsElement>(null);
  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);
  const [twitchTab, setTwitchTab] = useState("");
  const start = useServerFn(startTwitchLink);
  const finish = useServerFn(finishTwitchLink);
  const refresh = () => qc.invalidateQueries({ queryKey: ["community"] });
  const complete = useMutation({
    mutationFn: (code: string) => finish({ data: { code } }),
    onSuccess: (result) => {
      void refresh();
      setNotice(result.ok ? { good: true, text: "Twitch connected." } : { good: false, text: problems[result.reason] ?? problems["unavailable"]! });
    },
    onError: () => setNotice({ good: false, text: problems["unavailable"]! }),
  });
  const finishCode = complete.mutate;
  useEffect(() => {
    const arrived = /^#twitch=(.+)$/.exec(window.location.hash)?.[1];
    if (!arrived) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (box.current) { box.current.open = true; box.current.scrollIntoView(); }
    if (arrived === "failed") setNotice({ good: false, text: problems["failed"]! });
    else finishCode(arrived);
  }, [finishCode]);
  const begin = useMutation({
    mutationFn: async () => {
      const result = await start({ data: { origin: window.location.origin, back } });
      if (!result.ok) throw new Error("Twitch linking is not configured yet, or this address cannot start it.");
      if (window.self !== window.top) setTwitchTab(result.url);
      else window.location.assign(result.url);
    },
    onError: (error) => setNotice({ good: false, text: error instanceof Error ? error.message : problems["unavailable"]! }),
  });
  const show = useMutation({
    mutationFn: async (value: boolean) => {
      const { error } = await supabase.from("twitch_links").update({ show_on_profile: value }).eq("user_id", userId);
      if (error) throw new Error("That could not be saved. Please try again.");
    },
    onSuccess: refresh,
    onError: (error) => setNotice({ good: false, text: error.message }),
  });
  const leave = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("twitch_links").delete().eq("user_id", userId);
      if (error) throw new Error("Twitch could not be disconnected. Please try again.");
    },
    onSuccess: () => { void refresh(); setNotice({ good: true, text: "Twitch disconnected. Your Twitch account details were deleted from gameode." }); },
    onError: (error) => setNotice({ good: false, text: error.message }),
  });
  const linked = link.data;
  return (
    <details ref={box} id="twitch-connection" className="mt-8 scroll-mt-24 rounded-sm border border-border p-5 sm:p-6">
      <summary className="min-h-11 cursor-pointer content-center text-sm font-bold">Twitch connection{linked ? <span className="font-normal text-muted-foreground"> · connected as {linked.display_name || linked.login}</span> : null}</summary>
      <div className="mt-4 space-y-4 text-sm">
        {complete.isPending && <p role="status" className="text-muted-foreground">Connecting your Twitch account…</p>}
        {notice && <p role={notice.good ? "status" : "alert"} className={notice.good ? "text-primary" : "text-destructive"}>{notice.text}</p>}
        {link.isPending ? <p className="text-muted-foreground">Checking your Twitch connection…</p> : link.error ? <p role="alert">Your Twitch connection could not be loaded. Please refresh.</p> : !linked ? (
          <>
            {twitchTab ? <a href={twitchTab} target="_blank" rel="noopener noreferrer" className={buttonClass}>Continue on Twitch in a new tab</a> : <button type="button" disabled={begin.isPending || complete.isPending} onClick={() => begin.mutate()} className="inline-flex min-h-11 items-center gap-3 rounded-sm border border-border bg-muted/30 px-4 py-2.5 text-sm font-bold transition-colors hover:border-primary/60 disabled:opacity-50"><TwitchIcon className="size-5 text-primary" aria-hidden />{begin.isPending ? "Opening Twitch…" : "Connect Twitch"}</button>}
            <details className="max-w-2xl rounded-sm border border-border">
              <summary className="min-h-11 cursor-pointer content-center px-3 text-sm text-muted-foreground">What gameode saves from Twitch</summary>
              <p className="px-3 pb-3 text-muted-foreground">We save your Twitch account ID, username and display name. We do not save your password, email, access token, followers, chat or live status. Your Twitch link stays private unless you tick the badge box, and disconnecting deletes it. More in our <Link to="/privacy" hash="twitch" className={textLink}>privacy policy</Link>.</p>
            </details>
            <p className="text-xs text-muted-foreground">You authorize the connection on Twitch's own site. gameode never sees your Twitch password.</p>
          </>
        ) : (
          <>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
              <span className="flex size-12 items-center justify-center rounded-sm bg-primary/10"><TwitchIcon className="size-6 text-primary" aria-hidden /></span>
              <div className="min-w-0">
                <p className="truncate font-bold">{linked.display_name || linked.login}</p>
                <a href={twitchProfileUrl(linked.login)} target="_blank" rel="noopener noreferrer" className={textLink}>View on Twitch</a>
              </div>
            </div>
            <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={linked.show_on_profile} disabled={show.isPending || !hasProfile} onChange={(event) => show.mutate(event.target.checked)} className="size-5" />Show a Twitch badge on my public profile</label>
            <p className="text-xs text-muted-foreground">{hasProfile ? "Off unless you tick the box. The badge shows your Twitch name and a link to your Twitch channel." : "Choose a gamer username before showing a Twitch badge on a public profile."}</p>
            <button type="button" disabled={leave.isPending} onClick={() => { if (confirm("Disconnect Twitch? Your Twitch account details will be deleted from gameode. Your profile and lists stay.")) leave.mutate(); }} className="min-h-11 text-sm text-destructive underline">Disconnect Twitch and delete my Twitch details</button>
          </>
        )}
      </div>
    </details>
  );
}

/** The Twitch badge a member chose to show on their public profile. */
export function TwitchBadge({ memberId }: { memberId: string }) {
  const badge = useQuery({ ...twitchBadgeQuery(memberId), enabled: !!memberId });
  if (!badge.data) return null;
  return (
    <a href={twitchProfileUrl(badge.data.login)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 max-w-full items-center gap-3 rounded-sm border border-border px-3 text-sm hover:border-primary">
      <TwitchIcon className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 truncate">On Twitch as <strong>{badge.data.display_name || badge.data.login}</strong></span>
    </a>
  );
}
