import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { favoritesQuery, gamesByIdsQuery, listsQuery, ownMemberQuery, suggestUsername, usernameSchema } from "@/lib/community";
import { myAccessQuery } from "@/lib/writer";
import { Empty, GameCard, buttonClass, inputClass } from "@/components/Community";
import { ListPost, ReaderListEditor, type ReaderList } from "@/components/ReaderLists";

export const Route = createFileRoute("/_authenticated/me")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "My gameode — gameode" },
      { name: "description", content: "Your favorite games, favorite lists and the lists you made on gameode." },
      { property: "og:title", content: "My gameode — gameode" },
      { property: "og:description", content: "Your favorite games, favorite lists and the lists you made on gameode." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyGameode,
});

const h2 = "font-display text-2xl uppercase";
const textLink = "text-link underline visited:text-link-visited";

function MyGameode() {
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const me = useQuery(myAccessQuery(userId));
  const member = useQuery(ownMemberQuery(userId));
  const favorites = useQuery(favoritesQuery(userId));
  const lists = useQuery({ ...listsQuery(userId), enabled: !!member.data });
  const listGames = useQuery({ ...gamesByIdsQuery([...new Set((lists.data ?? []).flatMap((l) => l.game_ids))]), enabled: !!lists.data });
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [editing, setEditing] = useState<ReaderList | "new" | null>(null);
  const hasProfile = !!member.data;
  useEffect(() => { if (member.data) { setUsername(member.data.username); setBio(member.data.bio); } }, [member.data]);
  useEffect(() => { if (member.data === null && me.data) setUsername((u) => u || suggestUsername(me.data.displayName)); }, [member.data, me.data]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["community"] });

  const saveProfile = useMutation({
    mutationFn: async () => {
      const parsed = usernameSchema.safeParse(username);
      if (!parsed.success) throw new Error("Use 3–24 letters, numbers or underscores for your username.");
      const { error } = await supabase.from("community_members").upsert({ user_id: userId, username: parsed.data, bio: bio.trim().slice(0, 500) });
      if (error) throw new Error(error.code === "23505" ? "That username is taken. Try another one." : "Your profile could not be saved. Please try again.");
    },
    onSuccess: refresh,
  });
  const removeList = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("community_lists").delete().eq("id", id).eq("user_id", userId);
      if (error) throw new Error("Your list could not be deleted. Please try again.");
    },
    onSuccess: refresh,
  });
  const erase = useMutation({
    mutationFn: async () => {
      const results = await Promise.all([
        supabase.from("community_lists").delete().eq("user_id", userId),
        supabase.from("favorite_games").delete().eq("user_id", userId),
        supabase.from("favorite_lists").delete().eq("user_id", userId),
      ]);
      const gone = results.some((r) => r.error) ? { error: true } : await supabase.from("community_members").delete().eq("user_id", userId);
      if (gone.error) throw new Error("Your profile could not be deleted. Please try again.");
    },
    onSuccess: () => { setUsername(""); setBio(""); setEditing(null); refresh(); },
  });
  async function signOut() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (member.isPending || me.isPending) return <p className="p-12 text-center text-muted-foreground">Opening your page…</p>;
  if (member.error || me.error) return <p role="alert" className="p-12 text-center">Your page could not be loaded. Please refresh.</p>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[.25em] text-primary">My gameode</p>
          <h1 className="mt-3 break-words font-display text-4xl uppercase sm:text-5xl">{member.data ? `@${member.data.username}` : "Welcome, gamer"}</h1>
          <p className="mt-3 text-sm text-muted-foreground">Your favorite games, favorite lists and the lists you make.</p>
          <div className="mt-3 flex flex-wrap gap-5 text-sm">
            {member.data && <Link to="/members/$username" params={{ username: member.data.username }} className={textLink}>See my public profile</Link>}
            {me.data.isWriter && <Link to="/dashboard" className={textLink}>Writer dashboard</Link>}
          </div>
        </div>
        <button onClick={signOut} className="min-h-11 shrink-0 text-xs text-muted-foreground underline">Sign out</button>
      </header>

      <form onSubmit={(e) => { e.preventDefault(); saveProfile.mutate(); }} className="mt-8 space-y-4 rounded-sm border border-border bg-card p-5 sm:p-6">
        <h2 className={h2}>{hasProfile ? "Your public profile" : "Choose your gamer username"}</h2>
        <p className="text-sm text-muted-foreground">{hasProfile ? "Your username, bio, favorites and the lists you choose to show are public." : "A username creates your public profile. It shows your favorites and the lists you choose to show. Pick a custom name, not your real one. Until then, your favorites are visible only to you."}</p>
        <label className="block text-sm">Gamer username<input required minLength={3} maxLength={24} className={inputClass} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. pixelwanderer" /></label>
        <label className="block text-sm">Bio (optional)<textarea rows={2} maxLength={500} className={inputClass} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="What do you play?" /></label>
        <button disabled={saveProfile.isPending} className={buttonClass}>{saveProfile.isPending ? "Saving…" : hasProfile ? "Save profile" : "Create my profile"}</button>
        {saveProfile.isSuccess && <p role="status" className="text-sm text-primary">Profile saved.</p>}
        {saveProfile.error && <p role="alert" className="text-sm text-destructive">{saveProfile.error.message}</p>}
      </form>

      <section aria-labelledby="my-lists" className="mt-12">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <h2 id="my-lists" className={h2}>My lists</h2>
          {hasProfile && editing === null && <button onClick={() => setEditing("new")} className={buttonClass}>New list</button>}
        </div>
        {!hasProfile ? <div className="mt-5"><Empty title="Choose a username first">Lists are posted under your profile, so you need a username to make one.</Empty></div> : (
          <div className="mt-5 space-y-5">
            {editing !== null && <ReaderListEditor key={editing === "new" ? "new" : editing.id} userId={userId} existing={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
            {lists.isPending ? <p className="text-sm text-muted-foreground">Loading your lists…</p>
              : lists.error ? <p role="alert">Your lists could not be loaded. Please refresh.</p>
              : lists.data.length === 0 ? (editing === null ? <Empty title="No lists yet">Rank your comfort games, your backlog or your all-time top ten.</Empty> : null)
              : lists.data.map((l) => (
                <ListPost key={l.id} list={l} games={listGames.data ?? []} own>
                  <button onClick={() => setEditing(l)} className="min-h-11 text-link underline">Edit list</button>
                  <button disabled={removeList.isPending} onClick={() => { if (confirm(`Delete “${l.title}”?`)) removeList.mutate(l.id); }} className="min-h-11 text-muted-foreground underline">Delete list</button>
                </ListPost>
              ))}
            {removeList.error && <p role="alert" className="text-sm text-destructive">{removeList.error.message}</p>}
          </div>
        )}
      </section>

      <section aria-labelledby="fav-games" className="mt-12">
        <h2 id="fav-games" className={h2}>Favorite games</h2>
        {favorites.isPending ? <p className="mt-4 text-sm text-muted-foreground">Loading your favorites…</p> : favorites.error ? <p role="alert" className="mt-4">Your favorites could not be loaded. Please refresh.</p> : favorites.data.games.length ? (
          <div className="mt-5 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">{favorites.data.games.map((g) => <GameCard key={g.id} game={g} />)}</div>
        ) : <div className="mt-5"><Empty title="No favorite games yet">Tap the heart on any game page. <Link to="/games" className={textLink}>Discover games</Link></Empty></div>}
      </section>

      <section aria-labelledby="fav-lists" className="mt-12">
        <h2 id="fav-lists" className={h2}>Favorite best-of lists</h2>
        {favorites.data?.lists.length ? (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">{favorites.data.lists.map((l) => <li key={l.slug}><FavoriteList list={l} /></li>)}</ul>
        ) : !favorites.isPending && !favorites.error ? <div className="mt-5"><Empty title="No favorite lists yet">Tap the heart at the top of any best-of list. <Link to="/editorial" className={textLink}>Browse the lists</Link></Empty></div> : null}
      </section>

      {hasProfile && (
        <section aria-labelledby="leave" className="mt-14 border-t border-border pt-6">
          <h2 id="leave" className="text-sm font-bold">Delete my profile</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Removes your username, bio, lists and favorites right away. To delete the account itself, including your email, send a request from the <Link to="/privacy" hash="request" className={textLink}>privacy page</Link>.</p>
          <button disabled={erase.isPending} onClick={() => { if (confirm("Delete your profile, lists and favorites? This cannot be undone.")) erase.mutate(); }} className="mt-3 min-h-11 text-sm text-destructive underline">Delete my profile, lists and favorites</button>
          {erase.error && <p role="alert" className="mt-2 text-sm text-destructive">{erase.error.message}</p>}
        </section>
      )}
    </div>
  );
}

function FavoriteList({ list }: { list: { slug: string; title: string; dek: string; category: string } }) {
  return (
    <Link to="/articles/$slug" params={{ slug: list.slug }} className="group block h-full rounded-sm neon-frame p-5">
      <p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">{list.category}</p>
      <p className="mt-2 font-display text-xl uppercase leading-tight group-hover:text-primary">{list.title}</p>
      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{list.dek}</p>
    </Link>
  );
}
