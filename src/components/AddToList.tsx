import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, ListPlus, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { listSchema, listsQuery, ownMemberQuery, toggleListGame, useViewer } from "@/lib/community";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { buttonClass, inputClass } from "@/components/Community";

const shape = "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-border px-4 text-sm font-bold text-foreground hover:border-primary";
const textLink = "font-bold text-link underline visited:text-link-visited";

/** Adds a game to one of the reader's own lists from wherever the game is shown. Nothing is saved without an account. */
export function AddToListButton({ gameId, gameTitle, compact = false, className = "" }: { gameId: string; gameTitle: string; compact?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {compact ? (
          <button type="button" aria-label={`Add ${gameTitle} to a list`} className={`grid size-11 place-items-center ${className}`}>
            <span className="grid size-8 place-items-center rounded-full border border-border bg-background/85 text-foreground backdrop-blur-sm transition hover:border-primary hover:text-primary"><Plus aria-hidden="true" className="size-4" /></span>
          </button>
        ) : (
          <button type="button" className={`${shape} ${className}`}><ListPlus aria-hidden="true" className="size-4" />Add to a Best-of list</button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-sm">
        <DialogHeader>
          <DialogTitle className="pr-6 font-display text-2xl uppercase leading-tight">Add to a Best-of list</DialogTitle>
          <DialogDescription className="break-words">{gameTitle}</DialogDescription>
        </DialogHeader>
        {open && <Chooser gameId={gameId} />}
      </DialogContent>
    </Dialog>
  );
}

function Chooser({ gameId }: { gameId: string }) {
  const viewer = useViewer();
  const userId = viewer.data?.id ?? "";
  const qc = useQueryClient();
  const member = useQuery({ ...ownMemberQuery(userId), enabled: !!userId });
  const lists = useQuery({ ...listsQuery(userId), enabled: !!member.data });
  const [title, setTitle] = useState("");
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["community", "lists"] }), qc.invalidateQueries({ queryKey: ["community", "achievements"] })]);

  const toggle = useMutation({
    mutationFn: async (listId: string) => {
      // Read the list again first, so a change made in another tab is not overwritten.
      const fresh = await supabase.from("community_lists").select("game_ids").eq("id", listId).eq("user_id", userId).maybeSingle();
      if (fresh.error || !fresh.data) throw new Error("That list could not be opened. Please try again.");
      const next = toggleListGame(fresh.data.game_ids, gameId);
      const { error } = await supabase.from("community_lists").update({ game_ids: next.ids, updated_at: new Date().toISOString() }).eq("id", listId).eq("user_id", userId);
      if (error) throw new Error("Your list could not be saved. Please try again.");
      return next.added;
    },
    onSuccess: refresh,
  });
  const create = useMutation({
    mutationFn: async () => {
      const values = listSchema.safeParse({ title, description: "", game_ids: [gameId], is_public: false });
      if (!values.success) throw new Error("Give the new list a name of up to 120 characters.");
      const { error } = await supabase.from("community_lists").insert({ ...values.data, user_id: userId });
      if (error) throw new Error("Your list could not be saved. Please try again.");
    },
    onSuccess: () => { setTitle(""); return refresh(); },
  });

  if (viewer.isPending) return <p className="text-sm text-muted-foreground">One moment…</p>;
  if (!userId) return (
    <div className="space-y-4 text-sm">
      <p className="text-muted-foreground">Make your own Best-of game lists, from personal top tens to everything you have played. It is free and takes a minute.</p>
      <Link to="/auth" className={buttonClass}>Join to make Best-of lists</Link>
    </div>
  );
  if (member.isPending) return <p className="text-sm text-muted-foreground">Opening your lists…</p>;
  if (member.error) return <p role="alert" className="text-sm">Your lists could not be loaded. Please try again.</p>;
  if (!member.data) return (
    <div className="space-y-4 text-sm">
      <p className="text-muted-foreground">Best-of lists are kept under your profile, so choose a gamer username first.</p>
      <Link to="/me" className={buttonClass}>Choose a username</Link>
    </div>
  );
  const busy = toggle.isPending || create.isPending;

  return (
    <div className="space-y-5">
      {lists.isPending ? <p className="text-sm text-muted-foreground">Opening your lists…</p>
        : lists.error ? <p role="alert" className="text-sm">Your lists could not be loaded. Please try again.</p>
        : lists.data.length === 0 ? <p className="text-sm text-muted-foreground">You have no Best-of lists yet. Name your first one below.</p>
        : (
          <ul aria-label="Your lists" className="divide-y divide-border rounded-sm border border-border">
            {lists.data.map((list) => {
              const on = list.game_ids.includes(gameId);
              return (
                <li key={list.id}>
                  <button type="button" aria-pressed={on} disabled={busy} onClick={() => toggle.mutate(list.id)} className="grid min-h-12 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 text-left text-sm disabled:opacity-50">
                    <span className={`grid size-5 place-items-center rounded-sm border ${on ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{on && <Check aria-hidden="true" className="size-3.5" />}</span>
                    <span className="min-w-0 truncate font-semibold">{list.title}</span>
                    <span className="text-xs text-muted-foreground">{list.game_ids.length} {list.game_ids.length === 1 ? "game" : "games"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      {toggle.isSuccess && !toggle.isPending && <p role="status" className="text-sm text-primary">{toggle.data ? "Added to your list." : "Removed from your list."}</p>}
      {toggle.error && <p role="alert" className="text-sm text-destructive">{toggle.error.message}</p>}
      <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="border-t border-border pt-4">
        <label className="block text-sm">Or start a new personal Best-of list with this game<input required maxLength={120} className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Best RPGs of all time" /></label>
        <button disabled={busy} className={buttonClass + " mt-3"}>{create.isPending ? "Saving…" : "Create Best-of list"}</button>
        {create.isSuccess && <p role="status" className="mt-3 text-sm text-primary">Best-of list created with this game on it. It is private until you choose to show it.</p>}
        {create.error && <p role="alert" className="mt-3 text-sm text-destructive">{create.error.message}</p>}
      </form>
      <p className="text-xs text-muted-foreground">Reorder or rename your Best-of lists on <Link to="/me" hash="my-lists" className={textLink}>your profile</Link>.</p>
    </div>
  );
}
