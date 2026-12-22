import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { communityOpen } from "@/lib/launch";
import { blocksQuery, favoritesQuery, followsQuery, gamesByIdsQuery, listsQuery, logsQuery, memberQuery, meta, ownMemberQuery, useViewer } from "@/lib/community";
import { myAccessQuery } from "@/lib/writer";
import { Empty, GameCard, LogCard, buttonClass } from "@/components/Community";
import { AchievementThread } from "@/components/AchievementThread";
import { ListPost } from "@/components/ReaderLists";
import { SteamBadge } from "@/components/SteamConnection";

export const Route = createFileRoute("/members/$username")({
  staticData: { sitemap: false },
  loader: async ({ context, params }) => {
    const m = await context.queryClient.ensureQueryData(memberQuery(params.username));
    if (!m) throw notFound();
    return m;
  },
  head: ({ loaderData }) => {
    const base = meta(loaderData ? `@${loaderData.username}` : "Gamer profile", "A gamer’s favorite games, favorite lists, achievements and their own game lists on gameode.");
    return { meta: [...base.meta, { name: "robots", content: "noindex" }] };
  },
  component: Profile,
  errorComponent: () => <div className="mx-auto max-w-3xl px-6 py-12"><Empty title="Could not load profile">Please refresh and try again.</Empty></div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-6 py-12"><Empty title="Profile unavailable">This gamer may not exist or may not be visible to you.</Empty></div>,
});

const h2 = "mt-12 font-display text-2xl uppercase";

function Profile() {
  const { username } = Route.useParams();
  const { data: member } = useSuspenseQuery(memberQuery(username));
  const viewer = useViewer();
  const id = viewer.data?.id ?? "";
  const qc = useQueryClient();
  const memberId = member?.user_id ?? "";
  const access = useQuery({ ...myAccessQuery(id), enabled: !!id });
  const lists = useQuery({ ...listsQuery(memberId), enabled: !!memberId });
  const shown = (lists.data ?? []).filter((l) => l.is_public);
  const listGames = useQuery({ ...gamesByIdsQuery([...new Set(shown.flatMap((l) => l.game_ids))]), enabled: !!lists.data });
  const favorites = useQuery({ ...favoritesQuery(memberId), enabled: !!memberId });
  const removeList = useMutation({
    mutationFn: async (listId: string) => {
      const { error } = await supabase.from("community_lists").delete().eq("id", listId);
      if (error) throw new Error("The list could not be removed. Please try again.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["community"] }),
  });
  if (!member) return null;
  const mine = id === member.user_id;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="rounded-sm border border-border bg-linear-to-br from-card to-background p-6 sm:p-8">
        <div className="flex size-16 items-center justify-center rounded-full bg-primary font-display text-3xl text-primary-foreground">{username.charAt(0).toUpperCase()}</div>
        <h1 className="mt-5 break-words font-display text-4xl">@{username}</h1>
        <p className="mt-3 max-w-xl whitespace-pre-wrap text-muted-foreground">{member.bio || "One game at a time."}</p>
        <div><SteamBadge memberId={member.user_id} /></div>
        {mine ? <Link to="/me" className={buttonClass + " mt-5"}>Edit my profile</Link> : <Link to="/contact" className="mt-4 inline-flex min-h-11 items-center text-xs text-muted-foreground underline">Report this profile</Link>}
        {communityOpen && !mine && <Social memberId={member.user_id} viewerId={id} />}
      </header>

      {mine && <section aria-labelledby="create-list" className="mt-8 rounded-sm border border-primary/40 bg-card p-5 sm:p-6">
        <h2 id="create-list" className="font-display text-2xl uppercase">Create a game list</h2>
        <p className="mt-2 text-sm text-muted-foreground">Pick games from the directory and put them in any order. Make as many lists as you like, and share them here or keep them private.</p>
        <Link to="/me" hash="new-list" className={buttonClass + " mt-4"}>New game list</Link>
      </section>}

      <h2 className={h2}>Game lists by @{username}</h2>
      <div className="mt-5 space-y-5">
        {lists.isPending ? <p className="text-sm text-muted-foreground">Loading lists…</p>
          : lists.error ? <p role="alert">Lists could not be loaded.</p>
          : shown.length === 0 ? <Empty title="No game lists posted yet">{mine ? "Make a list and choose to show it on your profile." : "Check back later."}</Empty>
          : shown.map((l) => (
            <ListPost key={l.id} list={l} games={listGames.data ?? []}>
              {!mine && access.data?.canManageTeam ? <button disabled={removeList.isPending} onClick={() => { if (confirm(`Remove “${l.title}” from gameode? This cannot be undone.`)) removeList.mutate(l.id); }} className="min-h-11 text-destructive underline">Remove this list (team)</button> : null}
            </ListPost>
          ))}
        {removeList.error && <p role="alert" className="text-sm text-destructive">{removeList.error.message}</p>}
      </div>

      <h2 className={h2}>Favorite games</h2>
      {favorites.isPending ? <p className="mt-4 text-sm text-muted-foreground">Loading favorites…</p> : favorites.error ? <p role="alert" className="mt-4">Favorites could not be loaded.</p> : favorites.data.games.length ? (
        <div className="mt-5 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">{favorites.data.games.map((g) => <GameCard key={g.id} game={g} />)}</div>
      ) : <div className="mt-5"><Empty title="No favorite games yet" /></div>}

      <h2 className={h2}>Favorite best-of lists</h2>
      {favorites.data?.lists.length ? (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {favorites.data.lists.map((l) => (
            <li key={l.slug}>
              <Link to="/articles/$slug" params={{ slug: l.slug }} className="group block h-full rounded-sm neon-frame p-5">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">{l.category}</p>
                <p className="mt-2 font-display text-xl uppercase leading-tight group-hover:text-primary">{l.title}</p>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{l.dek}</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : !favorites.isPending && !favorites.error ? <div className="mt-5"><Empty title="No favorite lists yet" /></div> : null}

      <AchievementThread userId={member.user_id} />

      {communityOpen && <Diary memberId={member.user_id} />}
    </div>
  );
}

/** Phase 2 only: follow and block. */
function Social({ memberId, viewerId }: { memberId: string; viewerId: string }) {
  const qc = useQueryClient();
  const own = useQuery({ ...ownMemberQuery(viewerId), enabled: !!viewerId });
  const follows = useQuery({ ...followsQuery(viewerId), enabled: !!viewerId });
  const blocks = useQuery({ ...blocksQuery(viewerId), enabled: !!viewerId });
  const following = follows.data?.some((f) => f.followed_id === memberId) ?? false;
  const blocked = blocks.data?.some((b) => b.blocked_id === memberId) ?? false;
  const change = useMutation({
    mutationFn: async (kind: "follow" | "block") => {
      const result = kind === "block"
        ? await supabase.from("member_blocks").insert({ user_id: viewerId, blocked_id: memberId })
        : following
          ? await supabase.from("member_follows").delete().eq("user_id", viewerId).eq("followed_id", memberId)
          : await supabase.from("member_follows").insert({ user_id: viewerId, followed_id: memberId });
      if (result.error) throw new Error(result.error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["community"] }),
  });
  if (!own.data) return <Link to={viewerId ? "/me" : "/auth"} className={buttonClass + " mt-5"}>{viewerId ? "Set up a profile to follow" : "Sign in to follow"}</Link>;
  return (
    <div className="mt-5">
      <div className="flex gap-3">
        <button disabled={change.isPending || blocked} onClick={() => change.mutate("follow")} className={buttonClass}>{following ? "Unfollow" : "Follow gamer"}</button>
        <button disabled={change.isPending || blocked} onClick={() => change.mutate("block")} className="px-4 text-sm text-muted-foreground underline">{blocked ? "Blocked" : "Block gamer"}</button>
      </div>
      {change.error && <p role="alert" className="mt-3 text-destructive">{change.error.message}</p>}
    </div>
  );
}

/** Phase 2 only: shared diary entries. */
function Diary({ memberId }: { memberId: string }) {
  const logs = useQuery(logsQuery({ userId: memberId, publicOnly: true }));
  return (
    <>
      <h2 className={h2}>Public diary</h2>
      <div className="mt-5 space-y-4">
        {logs.isPending ? <p>Loading diary…</p> : logs.error ? <p role="alert">Could not load diary.</p> : logs.data.length ? logs.data.map((l) => <LogCard key={l.id} log={l} />) : <Empty title="No shared entries yet" />}
      </div>
    </>
  );
}
