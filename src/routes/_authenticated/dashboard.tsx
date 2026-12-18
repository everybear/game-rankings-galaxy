import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { communityOpen } from "@/lib/launch";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { allArticlesQuery, formatDate } from "@/lib/articles";
import { invitesQuery, myAccessQuery } from "@/lib/writer";

export const Route = createFileRoute("/_authenticated/dashboard")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Dashboard — gameode" }, { name: "robots", content: "noindex" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const me = useQuery(myAccessQuery(userId));
  const isWriter = me.data?.isWriter ?? false;
  const articles = useQuery({ ...allArticlesQuery(), enabled: isWriter });
  const invites = useQuery({ ...invitesQuery(), enabled: isWriter });
  const [email, setEmail] = useState("");

  const addInvite = useMutation({
    mutationFn: async (e: string) => {
      const { error } = await supabase.from("team_invites").insert({ email: e.trim().toLowerCase() });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { setEmail(""); qc.invalidateQueries({ queryKey: ["invites"] }); },
  });
  const removeInvite = useMutation({
    mutationFn: async (e: string) => { await supabase.from("team_invites").delete().eq("email", e); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invites"] }),
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (me.isLoading) return <p className="p-12 text-center text-muted-foreground">Loading…</p>;

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h1 className="truncate font-display text-4xl uppercase">Writer dashboard</h1>
        <button onClick={signOut} className="text-sm text-muted-foreground underline">Sign out</button>
      </div>
      <p className="mt-3 text-muted-foreground">Game lists by gamers. Share your picks under your custom username, not your real name.</p>
      {communityOpen && <div className="mt-4 flex gap-5 text-sm"><Link to="/diary" className="text-link visited:text-link-visited">My game diary →</Link>{isWriter && <Link to="/moderation" className="text-link visited:text-link-visited">Community moderation →</Link>}</div>}

      {!isWriter ? (
        <p className="mt-8 rounded-sm border border-border p-6 text-muted-foreground">
          You're signed in, but you don't have publishing access yet. Ask a teammate to add your email in their dashboard, then sign up again with it.
        </p>
      ) : (
        <>
          <div className="mt-8 flex items-center justify-between">
            <h2 className="font-display text-2xl uppercase">Your lists</h2>
            <Link to="/write/$id" params={{ id: "new" }} className="rounded-sm bg-primary px-4 py-2 font-bold text-primary-foreground">New list</Link>
          </div>
          <ul className="mt-4 divide-y divide-border rounded-sm border border-border">
            {(articles.data ?? []).map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4">
                <div className="min-w-0">
                  <p className="truncate font-bold">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    <span className={a.published ? "text-primary" : "text-secondary"}>{a.published ? "Published" : "Draft"}</span>
                    {" · "}{a.byline}{a.published_at ? ` · ${formatDate(a.published_at)}` : ""}
                  </p>
                </div>
                <Link to="/write/$id" params={{ id: a.id }} className="text-sm underline">Edit</Link>
              </li>
            ))}
            {articles.data?.length === 0 && <li className="p-4 text-muted-foreground">No lists yet.</li>}
          </ul>

          <h2 className="mt-12 font-display text-2xl uppercase">Team access</h2>
          <p className="mt-1 text-sm text-muted-foreground">Add a teammate's email. They get publishing access when they sign up with it.</p>
          <form onSubmit={(e) => { e.preventDefault(); if (email) addInvite.mutate(email); }} className="mt-4 flex gap-2">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@email.com" className="min-w-0 flex-1 rounded-sm border border-input bg-background px-3 py-2" />
            <button className="rounded-sm bg-secondary px-4 py-2 font-bold text-secondary-foreground">Add</button>
          </form>
          {addInvite.error && <p className="mt-2 text-sm text-destructive">{addInvite.error.message}</p>}
          <ul className="mt-4 space-y-2">
            {(invites.data ?? []).map((i) => (
              <li key={i.email} className="flex items-center justify-between rounded-sm border border-border px-4 py-2 text-sm">
                <span className="truncate">{i.email}</span>
                <button onClick={() => removeInvite.mutate(i.email)} className="text-muted-foreground underline">Remove</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
