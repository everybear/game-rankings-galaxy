import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { communityOpen } from "@/lib/launch";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { allArticlesQuery, formatDate } from "@/lib/articles";
import { canChangeList, myAccessQuery } from "@/lib/writer";
import { TeamAccess } from "@/components/TeamAccess";
import { TeamActivity } from "@/components/TeamActivity";
import { SuggestionQueue } from "@/components/SuggestionQueue";
import { PrivacyRequests } from "@/components/PrivacyRequests";
import { ImageHealth } from "@/components/ImageHealth";

const LISTS_SHOWN = 12;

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
  const access = { isWriter, canPublish: me.data?.canPublish ?? false, canManageTeam: me.data?.canManageTeam ?? false };
  const [filter, setFilter] = useState("");
  const [showAll, setShowAll] = useState(false);
  const term = filter.trim().toLowerCase();
  const all = articles.data ?? [];
  const matching = term ? all.filter((a) => a.title.toLowerCase().includes(term)) : all;
  const shown = term || showAll ? matching : matching.slice(0, LISTS_SHOWN);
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
          You're signed in, but you don't have publishing access yet. Ask whoever manages the team to add your email in their dashboard.
        </p>
      ) : (
        <>
          <SuggestionQueue canReview={access.canPublish} />
          {access.canManageTeam && <PrivacyRequests />}
          <ImageHealth />
          <div className="mt-12 flex items-center justify-between">
            <h2 className="font-display text-2xl uppercase">Your lists</h2>
            <Link to="/write/$id" params={{ id: "new" }} className="rounded-sm bg-primary px-4 py-2 font-bold text-primary-foreground">New list</Link>
          </div>
          <label className="mt-4 block text-sm">
            Find a list
            <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Type part of a title…" className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 outline-hidden focus:border-link" />
          </label>
          <p role="status" className="mt-2 text-xs text-muted-foreground">
            {term ? `${matching.length} of ${all.length} lists match` : `Showing ${shown.length} of ${all.length} lists, most recently edited first`}
          </p>
          <ul className="mt-3 divide-y divide-border rounded-sm border border-border">
            {shown.map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4">
                <div className="min-w-0">
                  <p className="truncate font-bold">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    <span className={a.published ? "text-primary" : "text-secondary"}>{a.published ? "Published" : "Draft"}</span>
                    {" · "}{a.byline}{a.published_at ? ` · ${formatDate(a.published_at)}` : ""}
                  </p>
                </div>
                <Link to="/write/$id" params={{ id: a.id }} className="text-sm underline">{canChangeList(access, a.published) ? "Edit" : "View"}</Link>
              </li>
            ))}
            {articles.data?.length === 0 && <li className="p-4 text-muted-foreground">No lists yet.</li>}
            {articles.data && articles.data.length > 0 && shown.length === 0 && <li className="p-4 text-muted-foreground">No list titles match.</li>}
          </ul>
          {!term && matching.length > LISTS_SHOWN && (
            <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-3 text-sm text-link underline">
              {showAll ? "Show fewer lists" : `Show all ${matching.length} lists`}
            </button>
          )}

          {!access.canPublish && <p className="mt-3 text-sm text-muted-foreground">You can write and edit drafts. Publishing, and changes to published lists, are done by teammates with publishing permission.</p>}
          {access.canManageTeam && (
            <>
              <TeamAccess userId={userId} />
              <TeamActivity />
            </>
          )}
        </>
      )}
    </div>
  );
}
