import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { communityOpen } from "@/lib/launch";
import { favoritesQuery, gamesByIdsQuery, listsQuery, logsQuery, memberQuery, meta, useViewer } from "@/lib/community";
import { myAccessQuery } from "@/lib/writer";
import { Empty, GameCard, LogCard, buttonClass } from "@/components/Community";
import { AchievementThread } from "@/components/AchievementThread";
import { ListPost } from "@/components/ReaderLists";
import { SteamBadge } from "@/components/SteamConnection";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { ProfilePictureEditor } from "@/components/ProfilePictureEditor";
import { ProfileFavoriteLists } from "@/components/ProfileFavoriteLists";
import { FriendButton } from "@/components/FriendButton";
import { Comments } from "@/components/Comments";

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
        {mine ? <ProfilePictureEditor userId={id} username={username} hasPicture={!!member.avatar_path} compact /> : <ProfileAvatar username={username} />}
        <h1 className="mt-5 break-words font-display text-4xl">@{username}</h1>
        <p className="mt-3 max-w-xl whitespace-pre-wrap text-muted-foreground">{member.bio || "One game at a time."}</p>
        <div><SteamBadge memberId={member.user_id} /></div>
        {mine && <Link to="/me" className={buttonClass + " mt-5"}>Edit my profile</Link>}
        {mine && <Link to="/friends" className="ml-4 inline-flex min-h-11 items-center text-sm text-link underline visited:text-link-visited">My friends</Link>}
        {!mine && !viewer.isPending && <FriendButton memberId={member.user_id} username={username} viewerId={id} />}
      </header>

      <h2 className={h2}>Game lists by @{username}</h2>
      <div className="mt-5 space-y-5">
        {lists.isPending ? <p className="text-sm text-muted-foreground">Loading lists…</p>
          : lists.error ? <p role="alert">Lists could not be loaded.</p>
          : shown.length === 0 ? <Empty title="No game lists posted yet">{mine ? "Make a list and choose to show it on your profile." : "Check back later."}</Empty>
          : shown.map((l) => (
            <div key={l.id}>
            <ListPost list={l} games={listGames.data ?? []}>
              {!mine && access.data?.canManageTeam ? <button disabled={removeList.isPending} onClick={() => { if (confirm(`Remove “${l.title}” from gameode? This cannot be undone.`)) removeList.mutate(l.id); }} className="min-h-11 text-destructive underline">Remove this list (team)</button> : null}
            </ListPost>
            <Comments target={{ listId: l.id }} ownerId={l.user_id} />
            </div>
          ))}
        {removeList.error && <p role="alert" className="text-sm text-destructive">{removeList.error.message}</p>}
      </div>

      <h2 className={h2}>Favorite games</h2>
      {favorites.isPending ? <p className="mt-4 text-sm text-muted-foreground">Loading favorites…</p> : favorites.error ? <p role="alert" className="mt-4">Favorites could not be loaded.</p> : favorites.data.games.length ? (
        <div className="mt-5 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">{favorites.data.games.map((g) => <GameCard key={g.id} game={g} />)}</div>
      ) : <div className="mt-5"><Empty title="No favorite games yet" /></div>}

      <h2 className={h2}>Favorite best-of lists</h2>
      {favorites.data?.lists.length ? (
        <ProfileFavoriteLists lists={favorites.data.lists} />
      ) : !favorites.isPending && !favorites.error ? <div className="mt-5"><Empty title="No favorite lists yet" /></div> : null}

      <AchievementThread userId={member.user_id} />

      {communityOpen && <Diary memberId={member.user_id} />}

      {!mine && <div className="mt-16 border-t border-border pt-6"><Link to="/contact" className="inline-flex min-h-11 items-center text-xs text-muted-foreground underline">Report this profile</Link></div>}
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
