import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { favoritesQuery, gamesByIdsQuery, listsQuery, ownMemberQuery, suggestUsername, usernameSchema } from "@/lib/community";
import { Empty, GameCard, buttonClass, inputClass } from "@/components/Community";
import { AchievementThread } from "@/components/AchievementThread";
import { ListPost, ReaderListEditor, type ReaderList } from "@/components/ReaderLists";
import { Comments } from "@/components/Comments";
import { AchievementPopup } from "@/components/AchievementPopup";
import type { AchievementKey } from "@/lib/achievements";
import { SteamConnection } from "@/components/SteamConnection";
import { ProfilePictureEditor } from "@/components/ProfilePictureEditor";
import { ProfileFavoriteLists } from "@/components/ProfileFavoriteLists";
import { ChristmasWishlistPrompt } from "@/components/ChristmasWishlistPrompt";
import { isWishlist, isWishlistSeason, wishlistTitle } from "@/lib/seasonal";
import { setProfilePicture } from "@/lib/profile-picture.functions";
import type { SteamBack } from "@/lib/steam-link-rules";

const h2 = "scroll-mt-24 font-display text-2xl uppercase";
const textLink = "text-link underline visited:text-link-visited";

/** Copies the address of the member's public profile, where a shared wishlist is shown. */
function CopyLink({ username }: { username: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const link = `${window.location.origin}/members/${username}`;
  return (
    <span className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={() => navigator.clipboard.writeText(link).then(() => setState("copied"), () => setState("failed"))} className="min-h-11 font-bold text-link underline">Copy link to share</button>
      <span role="status" className="text-muted-foreground">{state === "copied" ? "Link copied. Paste it into a message." : state === "failed" ? `Copy this link: ${link}` : ""}</span>
    </span>
  );
}

/** Full private profile controls shared by reader accounts (/me) and the writer dashboard's My profile tab. */
export function ReaderProfile({ userId, displayName, steamBack = "/me" }: { userId: string; displayName: string; steamBack?: SteamBack }) {
  const qc = useQueryClient();
  const savePicture = useServerFn(setProfilePicture);
  const member = useQuery(ownMemberQuery(userId));
  const favorites = useQuery(favoritesQuery(userId));
  const lists = useQuery({ ...listsQuery(userId), enabled: !!member.data });
  const listGames = useQuery({ ...gamesByIdsQuery([...new Set((lists.data ?? []).flatMap((l) => l.game_ids))]), enabled: !!lists.data });
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [editing, setEditing] = useState<ReaderList | "new" | "wishlist" | null>(null);
  // Achievements a list save just earned, shown in a popup until closed.
  const [earned, setEarned] = useState<AchievementKey[]>([]);
  const hasProfile = !!member.data;
  useEffect(() => { if (member.data) { setUsername(member.data.username); setBio(member.data.bio); } }, [member.data]);
  useEffect(() => { if (member.data === null && displayName) setUsername((u) => u || suggestUsername(displayName)); }, [member.data, displayName]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["community"] });
  // Shortcuts open this page at "My game lists" or "Favorite games"; those sections only exist once the profile has loaded.
  const loaded = !member.isPending;
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (loaded && id === "new-list" && member.data) {
      setEditing("new");
      document.getElementById("my-lists")?.scrollIntoView();
    } else if (loaded && (id === "my-lists" || id === "fav-games")) document.getElementById(id)?.scrollIntoView();
  }, [loaded]);

  // The Christmas wishlist is an ordinary game list with a set name: reopen the member's one rather than starting a second.
  const wishlist = lists.data?.find((l) => isWishlist(l.title)) ?? null;
  const wishlistSeason = isWishlistSeason();
  function startWishlist() {
    setEditing(wishlist ?? "wishlist");
    document.getElementById("my-lists")?.scrollIntoView();
  }
  const cameForWishlist = useRef(false);
  useEffect(() => {
    if (cameForWishlist.current || window.location.hash !== "#christmas-wishlist" || !member.data || !lists.data) return;
    cameForWishlist.current = true;
    startWishlist();
  }, [member.data, lists.data]);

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
      if (member.data?.avatar_path) await savePicture({ data: { enabled: false } });
      const results = await Promise.all([
        supabase.from("community_lists").delete().eq("user_id", userId),
        supabase.from("favorite_games").delete().eq("user_id", userId),
        supabase.from("favorite_lists").delete().eq("user_id", userId),
        supabase.from("achievements").delete().eq("user_id", userId),
        supabase.from("steam_links").delete().eq("user_id", userId),
        supabase.from("twitch_links").delete().eq("user_id", userId),
      ]);
      const gone = results.some((r) => r.error) ? { error: true } : await supabase.from("community_members").delete().eq("user_id", userId);
      if (gone.error) throw new Error("Your profile could not be deleted. Please try again.");
    },
    onSuccess: () => { setUsername(""); setBio(""); setEditing(null); refresh(); },
  });

  if (member.isPending) return <p className="mt-8 text-sm text-muted-foreground">Opening your profile…</p>;
  if (member.error) return <p role="alert" className="mt-8 text-sm">Your profile could not be loaded. Please refresh.</p>;

  const profileForm = (
      <details key={hasProfile ? "saved-profile" : "new-profile"} open={hasProfile ? undefined : true} className="mt-8 rounded-sm border border-border p-5 sm:p-6">
        <summary className="min-h-11 cursor-pointer content-center text-sm font-bold">{hasProfile ? "Edit username and bio" : "Choose your gamer username"}</summary>
        <form onSubmit={(e) => { e.preventDefault(); saveProfile.mutate(); }} className="mt-4 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className={h2}>{hasProfile ? "Your public profile" : "Choose your gamer username"}</h2>
        </div>
        <p className="text-sm text-muted-foreground">{hasProfile ? "Your username, bio, favorites, achievements and the lists you choose to show are public." : "A username creates your public profile. It shows your favorites, your achievements and the lists you choose to show. Pick a custom name, not your real one. Until then, your favorites and achievements are visible only to you."}</p>
        <label className="block text-sm">Gamer username<input required minLength={3} maxLength={24} className={inputClass} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. pixelwanderer" /></label>
        <label className="block text-sm">Bio (optional)<textarea rows={2} maxLength={500} className={inputClass} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="What do you play?" /></label>
        <button disabled={saveProfile.isPending} className={buttonClass}>{saveProfile.isPending ? "Saving…" : hasProfile ? "Save profile" : "Create my profile"}</button>
        {saveProfile.isSuccess && <p role="status" className="text-sm text-primary">Profile saved.</p>}
        {saveProfile.error && <p role="alert" className="text-sm text-destructive">{saveProfile.error.message}</p>}
      </form>

      {hasProfile && (
        <section aria-labelledby="leave" className="mt-8 border-t border-border pt-6">
          <h2 id="leave" className="text-sm font-bold">Delete my profile</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Removes your username, bio, profile picture, lists, favorites, achievements and Steam and Twitch connections right away. To delete the account itself, including your email, send a request from the <Link to="/privacy" hash="request" className={textLink}>privacy page</Link>.</p>
          <button disabled={erase.isPending} onClick={() => { if (confirm("Delete your profile, picture, lists, favorites, achievements and Steam and Twitch connections? This cannot be undone.")) erase.mutate(); }} className="mt-3 min-h-11 text-sm text-destructive underline">Delete my profile, lists and favorites</button>
          {erase.error && <p role="alert" className="mt-2 text-sm text-destructive">{erase.error.message}</p>}
        </section>
      )}
      </details>
  );

  return (
    <>
      {member.data && <div className="mt-6"><ProfilePictureEditor userId={userId} username={member.data.username} hasPicture={!!member.data.avatar_path} compact /></div>}
      {member.data && <div className="mt-6"><Link to="/members/$username" params={{ username: member.data.username }} className={buttonClass}>View my public profile</Link></div>}
      {!hasProfile && profileForm}
      <section aria-labelledby="my-lists" className="mt-12">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <h2 id="my-lists" className={h2}>My game lists</h2>
        </div>
        {hasProfile && editing === null && wishlistSeason && <div className="mt-5"><ChristmasWishlistPrompt onStart={startWishlist} hasWishlist={!!wishlist} /></div>}
        {hasProfile && editing === null && <div className="mt-5 rounded-sm border border-primary/40 bg-card p-5 sm:p-6">
          <h3 className="font-display text-xl uppercase">Create a game list</h3>
          <p className="mt-2 text-sm text-muted-foreground">Pick games from the directory and put them in any order. Make as many lists as you like, and choose which ones to share on your profile.</p>
          <button onClick={() => setEditing("new")} className={buttonClass + " mt-4"}>New game list</button>
        </div>}
        {!hasProfile ? <div className="mt-5"><Empty title="Choose a username first">Game lists are posted under your profile, so you need a username to make one.</Empty></div> : (
          <div className="mt-5 space-y-5">
            {editing !== null && <ReaderListEditor key={typeof editing === "string" ? editing : editing.id} userId={userId} existing={typeof editing === "string" ? null : editing} startTitle={editing === "wishlist" ? wishlistTitle : ""} onClose={() => setEditing(null)} onSaved={setEarned} />}
            <AchievementPopup earned={earned} onClose={() => setEarned([])} />
            {lists.isPending ? <p className="text-sm text-muted-foreground">Loading your lists…</p>
              : lists.error ? <p role="alert">Your lists could not be loaded. Please refresh.</p>
              : lists.data.length === 0 ? (editing === null ? <Empty title="No game lists yet">Start with games you’ve played, your backlog or your all-time favorites.</Empty> : null)
              : lists.data.map((l) => (
                <div key={l.id}>
                <ListPost list={l} games={listGames.data ?? []} own>
                  <button onClick={() => setEditing(l)} className="min-h-11 text-link underline">{isWishlist(l.title) ? "Add or change games" : "Edit list"}</button>
                  {isWishlist(l.title) && member.data && (l.is_public
                    ? <CopyLink username={member.data.username} />
                    : <span className="min-h-11 content-center text-muted-foreground">Only you can see this. To share it, open it and tick “Let other people see my wishlist”.</span>)}
                  <button disabled={removeList.isPending} onClick={() => { if (confirm(`Delete “${l.title}”?`)) removeList.mutate(l.id); }} className="min-h-11 text-muted-foreground underline">Delete list</button>
                </ListPost>
                {l.is_public && <Comments target={{ listId: l.id }} ownerId={l.user_id} />}
                </div>
              ))}
            {removeList.error && <p role="alert" className="text-sm text-destructive">{removeList.error.message}</p>}
          </div>
        )}
      </section>


      <section aria-labelledby="fav-games" className="mt-12">
        <h2 id="fav-games" className={h2}>Favorite games</h2>
        {favorites.isPending ? <p className="mt-4 text-sm text-muted-foreground">Loading your favorites…</p> : favorites.error ? <p role="alert" className="mt-4">Your favorites could not be loaded. Please refresh.</p> : favorites.data.games.length ? (
          <div className="mt-5 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">{favorites.data.games.map((g) => <GameCard key={g.id} game={g} />)}</div>
        ) : <div className="mt-5"><Empty title="No favorite games yet">Tap the heart on any game. <Link to="/games" className={textLink}>Discover games</Link></Empty></div>}
      </section>

      <section aria-labelledby="fav-lists" className="mt-12">
        <h2 id="fav-lists" className={h2}>Favorite best-of lists</h2>
        {favorites.data?.lists.length ? (
          <ProfileFavoriteLists lists={favorites.data.lists} />
        ) : !favorites.isPending && !favorites.error ? <div className="mt-5"><Empty title="No favorite lists yet">Tap the heart at the top of any best-of list. <Link to="/editorial" className={textLink}>Browse the lists</Link></Empty></div> : null}
      </section>

      <AchievementThread userId={userId} own publicProfile={hasProfile} />

      <SteamConnection userId={userId} back={steamBack} hasProfile={hasProfile} />

      {hasProfile && profileForm}
      {member.data && <ProfilePictureEditor userId={userId} username={member.data.username} hasPicture={!!member.data.avatar_path} />}
    </>
  );
}
