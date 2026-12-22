import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { invitesQuery, teamQuery } from "@/lib/writer";

type Role = "publisher" | "team_manager" | "writer";
const check = "size-4 accent-[var(--primary)]";

export function TeamAccess({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const team = useQuery(teamQuery());
  const invites = useQuery(invitesQuery());
  const [email, setEmail] = useState("");
  const [publish, setPublish] = useState(true);
  const [manage, setManage] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // The database refuses it too: a manager hands out only permissions they hold.
  const mayGivePublishing = !!team.data?.find((m) => m.user_id === userId)?.can_publish;
  const refresh = () => Promise.all([
    qc.invalidateQueries({ queryKey: ["team"] }),
    qc.invalidateQueries({ queryKey: ["me"] }),
    qc.invalidateQueries({ queryKey: ["team", "activity"] }),
  ]);

  const setPermission = useMutation({
    mutationFn: async (input: { user: string; role: Role; enabled: boolean }) => {
      const { error } = await supabase.rpc("set_team_permission", { _user: input.user, _role: input.role, _enabled: input.enabled });
      if (error) throw new Error(error.message);
    },
    onSettled: refresh,
  });
  const add = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("add_team_member", { _email: email, _can_publish: publish && mayGivePublishing, _can_manage_team: manage });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (result) => {
      setNotice(result === "added" ? `${email.trim()} already has an account and is on the team now.` : `${email.trim()} will join the team when they sign up with this email.`);
      setEmail(""); setPublish(true); setManage(false);
      return refresh();
    },
  });
  const removeInvite = useMutation({
    mutationFn: async (e: string) => {
      const { error } = await supabase.from("team_invites").delete().eq("email", e);
      if (error) throw new Error(error.message);
    },
    onSettled: refresh,
  });
  const error = setPermission.error ?? add.error ?? removeInvite.error ?? team.error ?? invites.error;

  return (
    <section aria-labelledby="team-heading">
      <h2 id="team-heading" className="mt-12 font-display text-2xl uppercase">Team access</h2>
      <p className="mt-1 text-sm text-muted-foreground">Everyone on the team can write and edit drafts. Choose who can also publish, and who can manage the team.</p>

      <ul className="mt-4 divide-y divide-border rounded-sm border border-border">
        {(team.data ?? []).map((m) => {
          const who = m.display_name || m.email;
          return (
            <li key={m.user_id} data-testid="team-member" className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="truncate font-bold">{who}{m.user_id === userId && <span className="font-normal text-muted-foreground"> (you)</span>}</p>
                <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                {m.user_id === userId && !(m.can_publish && m.can_manage_team) && <p className="text-xs text-muted-foreground">Another team manager has to give you extra permissions.</p>}
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" className={check} checked={m.can_publish} disabled={setPermission.isPending || (!m.can_publish && (m.user_id === userId || !mayGivePublishing))} aria-label={`${who} can publish`}
                    onChange={(e) => setPermission.mutate({ user: m.user_id, role: "publisher", enabled: e.target.checked })} />
                  Can publish
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" className={check} checked={m.can_manage_team} disabled={setPermission.isPending || (m.user_id === userId && !m.can_manage_team)} aria-label={`${who} can manage team`}
                    onChange={(e) => setPermission.mutate({ user: m.user_id, role: "team_manager", enabled: e.target.checked })} />
                  Can manage team
                </label>
                {m.user_id !== userId && (
                  <button type="button" disabled={setPermission.isPending} className="text-muted-foreground underline"
                    onClick={() => { if (confirm(`Remove ${who} from the team? Any invite link you have shared will stop working too.`)) setPermission.mutate({ user: m.user_id, role: "writer", enabled: false }); }}>
                    Remove
                  </button>
                )}
              </div>
            </li>
          );
        })}
        {team.isPending && <li className="p-4 text-muted-foreground">Loading team…</li>}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error.message}</p>}

      <h3 className="mt-8 font-bold">Add a teammate</h3>
      <form onSubmit={(e) => { e.preventDefault(); setNotice(null); if (email) add.mutate(); }} className="mt-3 space-y-3">
        <div className="flex gap-2">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Teammate email" placeholder="teammate@email.com" className="min-w-0 flex-1 rounded-sm border border-input bg-background px-3 py-2" />
          <button disabled={add.isPending} className="rounded-sm bg-secondary px-4 py-2 font-bold text-secondary-foreground disabled:opacity-50">Add</button>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className={check} checked={publish && mayGivePublishing} disabled={!mayGivePublishing} onChange={(e) => setPublish(e.target.checked)} />Can publish</label>
          <label className="flex items-center gap-2"><input type="checkbox" className={check} checked={manage} onChange={(e) => setManage(e.target.checked)} />Can manage team</label>
        </div>
      </form>
      {!mayGivePublishing && !team.isPending && <p className="mt-2 text-xs text-muted-foreground">Only a team manager who can publish may give publishing access.</p>}
      {notice && <p role="status" className="mt-2 text-sm text-secondary">{notice}</p>}

      {!!invites.data?.length && (
        <>
          <h3 className="mt-8 font-bold">Waiting to sign up</h3>
          <ul className="mt-3 space-y-2">
            {invites.data.map((i) => (
              <li key={i.email} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-sm border border-border px-4 py-2 text-sm">
                <span className="min-w-0">
                  <span className="block truncate">{i.email}</span>
                  <span className="text-xs text-muted-foreground">Writes drafts{i.can_publish ? " · can publish" : ""}{i.can_manage_team ? " · can manage team" : ""}</span>
                </span>
                <button type="button" onClick={() => removeInvite.mutate(i.email)} className="text-muted-foreground underline">Remove</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
