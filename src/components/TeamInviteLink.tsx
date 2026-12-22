import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/articles";
import { buttonClass, inputClass } from "@/components/Community";

/** `canPublish`: a manager hands out only permissions they hold; the database refuses it too. */
export function TeamInviteLink({ canPublish }: { canPublish: boolean }) {
  const qc = useQueryClient();
  const [publish, setPublish] = useState(false);
  const [copied, setCopied] = useState(false);
  const links = useQuery({ queryKey: ["team", "invite-link"], queryFn: async () => {
    const { data, error } = await supabase.from("team_invite_links").select("token, can_publish, expires_at").order("created_at", { ascending: false }).limit(1);
    if (error) throw new Error("Your invite link could not be loaded.");
    return data?.[0] ?? null;
  } });
  const refresh = () => { setCopied(false); return qc.invalidateQueries({ queryKey: ["team"] }); };
  const create = useMutation({ mutationFn: async () => {
    const { error } = await supabase.rpc("create_team_invite_link", { _can_publish: publish && canPublish });
    if (error) throw new Error("Your invite link could not be created. Please try again.");
  }, onSuccess: refresh });
  const revoke = useMutation({ mutationFn: async () => {
    if (!links.data) return;
    const { error } = await supabase.from("team_invite_links").delete().eq("token", links.data.token);
    if (error) throw new Error("Your invite link could not be turned off. Please try again.");
  }, onSuccess: refresh });
  const link = links.data && new Date(links.data.expires_at).getTime() > Date.now() ? links.data : null;
  const url = link ? `https://gameode.net/join/${link.token}` : "";
  const error = create.error ?? revoke.error ?? links.error;
  return (
    <section aria-labelledby="invite-link-heading" className="mt-6 rounded-sm border border-border bg-card/30 p-5 sm:p-6">
      <h2 id="invite-link-heading" className="font-display text-2xl uppercase">Invite editors with a link</h2>
      <p className="mt-2 text-sm text-muted-foreground">Copy this private link and send it only to the people you want on the writing team. Anyone with it can join. It lasts 7 days; creating a new one turns off the old one. It never gives permission to manage the team.</p>
      <label className="mt-4 flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={publish && canPublish} disabled={!canPublish} onChange={(e) => setPublish(e.target.checked)} className="size-5" />Allow invited editors to publish</label>
      {!canPublish && <p className="text-xs text-muted-foreground">Only a team manager who can publish may give publishing access.</p>}
      <button disabled={create.isPending} onClick={() => { if (!link || confirm("Create a new link? The old one will stop working.")) create.mutate(); }} className={buttonClass}>{create.isPending ? "Creating…" : link ? "Create a new invite link" : "Create invite link"}</button>
      {link && <div className="mt-5">
        <label className="block text-sm">Private writer invite link<input readOnly value={url} onFocus={(e) => e.target.select()} className={inputClass} /></label>
        <p className="mt-2 text-xs text-muted-foreground">Expires {formatDate(link.expires_at)} · {link.can_publish ? "Can write and publish" : "Can write drafts only"}</p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <button onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setCopied(false); } }} className={buttonClass}>Copy invite link</button>
          <button disabled={revoke.isPending} onClick={() => { if (confirm("Turn off this invite link? People who joined already stay on the team.")) revoke.mutate(); }} className="min-h-11 text-sm text-muted-foreground underline">Turn off this link</button>
        </div>
        {copied ? <p role="status" className="mt-2 text-sm text-primary">Invite link copied.</p> : <p className="mt-2 text-xs text-muted-foreground">If copying is not available, select the link above and copy it.</p>}
      </div>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error.message}</p>}
    </section>
  );
}
